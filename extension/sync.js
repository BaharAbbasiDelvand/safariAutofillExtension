globalThis.raSync = (() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const auth = globalThis.raAuth;
  const KEYS = ["profiles", "activeProfileId", "settings", "applications"];
  const STATE = "syncState";
  let running = null;
  let timer = null;

  function stable(value) {
    if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.keys(value)
        .sort()
        .filter((key) => value[key] !== undefined)
        .map((key) => `${JSON.stringify(key)}:${stable(value[key])}`)
        .join(",")}}`;
    }
    return JSON.stringify(value ?? null);
  }

  function fingerprint(snapshot) {
    const text = stable(snapshot);
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }
    return `${(hash >>> 0).toString(16)}:${text.length}`;
  }

  function snapshot(data) {
    return {
      profiles: Array.isArray(data?.profiles) ? data.profiles : [],
      activeProfileId: data?.activeProfileId ?? null,
      settings: data?.settings && typeof data.settings === "object" ? data.settings : {},
      applications: Array.isArray(data?.applications) ? data.applications : [],
    };
  }

  function hasContent(data) {
    return data.applications.length > 0 || Boolean(globalThis.raBackup?.hasContent(data.profiles));
  }

  function fromRow(row) {
    return snapshot({
      profiles: row.profiles,
      activeProfileId: row.active_profile_id,
      settings: row.settings,
      applications: row.applications,
    });
  }

  function newest(a, b) {
    const parse = (value) => Date.parse(value ?? "") || 0;
    const time = (item) => parse(item?.appliedAt) || parse(item?.lastFilledAt);
    const statusTime = (item) => parse(item.statusAt) || parse(item.appliedAt);
    const later = time(b) > time(a) ? b : a;
    const merged = { ...later };

    if (statusTime(a) !== statusTime(b)) {
      const decided = statusTime(b) > statusTime(a) ? b : a;
      const other = decided === a ? b : a;
      merged.status = decided.status;
      merged.statusAt = decided.statusAt;
      merged.appliedAt = decided.status === "filled" ? null : decided.appliedAt ?? other.appliedAt ?? null;
    } else if (later.status === "filled" && [a.status, b.status].includes("applied")) {
      merged.status = "applied";
    }

    if (parse(a.editedAt) !== parse(b.editedAt)) {
      const edited = parse(b.editedAt) > parse(a.editedAt) ? b : a;
      for (const field of ["company", "role", "notes", "editedAt"]) merged[field] = edited[field];
    }
    for (const field of ["followedUpAt", "snoozedUntil"]) {
      const latest = parse(b[field]) > parse(a[field]) ? b[field] : a[field];
      if (latest) merged[field] = latest;
    }
    return merged;
  }

  function unionById(primary, secondary, combine) {
    const merged = primary.map((item) => {
      const other = secondary.find((candidate) => candidate?.id && candidate.id === item?.id);
      return other && combine ? combine(item, other) : item;
    });
    const known = new Set(primary.map((item) => item?.id));
    return [...merged, ...secondary.filter((item) => !item?.id || !known.has(item.id))];
  }

  function merge(primary, secondary) {
    return {
      profiles: unionById(primary.profiles, secondary.profiles),
      activeProfileId: primary.activeProfileId ?? secondary.activeProfileId,
      settings: { ...secondary.settings, ...primary.settings },
      applications: unionById(primary.applications, secondary.applications, newest).sort((a, b) =>
        String(b.lastFilledAt ?? "").localeCompare(String(a.lastFilledAt ?? "")),
      ),
    };
  }

  async function readState() {
    const { [STATE]: state } = await ext.storage.local.get(STATE);
    return state ?? {};
  }

  async function writeState(changes) {
    const state = await readState();
    await ext.storage.local.set({ [STATE]: { ...state, ...changes } });
  }

  async function pull() {
    const rows = await auth.request("/rest/v1/user_data?select=*", { method: "GET" });
    return Array.isArray(rows) ? rows[0] ?? null : null;
  }

  async function push(data, userId) {
    const rows = await auth.request("/rest/v1/user_data?on_conflict=user_id", {
      body: {
        user_id: userId,
        profiles: data.profiles,
        active_profile_id: data.activeProfileId,
        settings: data.settings,
        applications: data.applications,
      },
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    });
    return Array.isArray(rows) ? rows[0] ?? null : null;
  }

  async function run() {
    const session = await auth.session();
    if (!session) return { signedIn: false };
    const state = await readState();
    const sameUser = state.userId === session.userId;
    const mine = snapshot(await ext.storage.local.get(KEYS));
    const row = await pull();
    const theirs = row ? fromRow(row) : null;

    const localChanged = !sameUser || fingerprint(mine) !== state.fingerprint;
    const remoteChanged = Boolean(row) && (!sameUser || row.updated_at !== state.remoteUpdatedAt);
    let result = mine;
    let upload = false;
    if (!theirs) {
      upload = hasContent(mine);
    } else if (!hasContent(mine)) {
      result = theirs;
    } else if (localChanged && remoteChanged) {
      result = sameUser ? merge(mine, theirs) : merge(theirs, mine);
      upload = fingerprint(result) !== fingerprint(theirs);
    } else if (remoteChanged) {
      result = theirs;
    } else if (localChanged) {
      upload = true;
    }

    const applied = fingerprint(result) !== fingerprint(mine);
    if (applied) await ext.storage.local.set(result);
    let remoteUpdatedAt = row?.updated_at ?? null;
    if (upload) remoteUpdatedAt = (await push(result, session.userId))?.updated_at ?? remoteUpdatedAt;
    await writeState({
      userId: session.userId,
      fingerprint: fingerprint(result),
      remoteUpdatedAt,
      lastSyncedAt: Date.now(),
      lastError: null,
    });
    return { signedIn: true, applied, uploaded: upload };
  }

  function syncNow() {
    running ??= run()
      .catch(async (error) => {
        const message = String(error?.message ?? error);
        await writeState({ lastError: message, lastErrorAt: Date.now() }).catch(() => null);
        return { signedIn: true, error: message };
      })
      .finally(() => {
        running = null;
      });
    return running;
  }

  function syncSoon(delay = 2000) {
    clearTimeout(timer);
    timer = setTimeout(syncNow, delay);
  }

  async function status() {
    return readState();
  }

  async function forget() {
    await ext.storage.local.remove(STATE);
  }

  return { KEYS, syncNow, syncSoon, status, forget, merge };
})();
