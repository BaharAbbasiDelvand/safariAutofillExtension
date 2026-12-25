const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SOURCES = ["auth.js", "backup.js", "sync.js"].map((name) =>
  fs.readFileSync(path.join(__dirname, "..", "extension", name), "utf8"),
);

function server() {
  const db = { row: null, writes: 0, clock: 0 };
  db.fetch = async (url, options = {}) => {
    const { pathname, search } = new URL(url);
    const json = (status, data) => ({ ok: status < 300, status, text: async () => (data === null ? "" : JSON.stringify(data)) });
    const body = options.body ? JSON.parse(options.body) : null;
    if (pathname === "/auth/v1/token" && url.includes("grant_type=password")) {
      return json(200, { access_token: "token", refresh_token: "refresh", expires_in: 3600, user: { id: "user-1", email: "jane@example.com" } });
    }
    if (pathname === "/rest/v1/user_data" && (options.method ?? "GET") === "GET") return json(200, db.row ? [db.row] : []);
    if (pathname === "/rest/v1/user_data" && search.includes("on_conflict")) {
      db.writes += 1;
      db.clock += 1;
      db.row = { ...body, updated_at: `2026-12-20T00:00:${String(db.clock).padStart(2, "0")}Z` };
      return json(201, [db.row]);
    }
    return json(404, { message: "not found" });
  };
  return db;
}

function device(db, initial = {}) {
  const data = structuredClone(initial);
  const browser = {
    storage: {
      local: {
        get: async (keys) => Object.fromEntries([keys].flat().filter((key) => key in data).map((key) => [key, structuredClone(data[key])])),
        set: async (items) => Object.assign(data, structuredClone(items)),
        remove: async (keys) => [keys].flat().forEach((key) => delete data[key]),
      },
    },
    runtime: {},
  };
  const context = vm.createContext({
    browser,
    fetch: db.fetch,
    console,
    setTimeout,
    clearTimeout,
    Date,
    URL,
    raConfig: { supabaseUrl: "https://demo.supabase.co", supabaseAnonKey: "sb_publishable_demo" },
  });
  context.globalThis = context;
  for (const source of SOURCES) vm.runInContext(source, context);
  return {
    data,
    signIn: () => context.raAuth.signIn("jane@example.com", "test-password"),
    sync: () => context.raSync.syncNow(),
  };
}

const profile = (id, firstName) => ({ id, name: id, fields: { firstName } });
const application = (id, lastFilledAt, status = "filled") => ({ id, company: id, lastFilledAt, status });

const tests = {
  async "first sign-in uploads what this Mac has"() {
    const db = server();
    const mac = device(db, { profiles: [profile("tech", "Jane")], applications: [application("a", "2026-12-01")] });
    await mac.signIn();
    const result = await mac.sync();
    assert.equal(result.uploaded, true);
    assert.equal(db.row.profiles[0].fields.firstName, "Jane");
    assert.equal(db.row.applications.length, 1);
  },

  async "a reset Mac gets everything back after signing in"() {
    const db = server();
    const first = device(db, { profiles: [profile("tech", "Jane")], activeProfileId: "tech", settings: { autoFill: false } });
    await first.signIn();
    await first.sync();
    const reset = device(db, {});
    await reset.signIn();
    const result = await reset.sync();
    assert.equal(result.applied, true);
    assert.equal(reset.data.profiles[0].fields.firstName, "Jane");
    assert.equal(reset.data.activeProfileId, "tech");
    assert.equal(reset.data.settings.autoFill, false);
  },

  async "nothing is uploaded when nothing changed"() {
    const db = server();
    const mac = device(db, { profiles: [profile("tech", "Jane")] });
    await mac.signIn();
    await mac.sync();
    const writes = db.writes;
    const result = await mac.sync();
    assert.equal(result.uploaded, false);
    assert.equal(result.applied, false);
    assert.equal(db.writes, writes);
  },

  async "edits flow from one Mac to the other"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")] });
    await a.signIn();
    await a.sync();
    const b = device(db, {});
    await b.signIn();
    await b.sync();
    a.data.profiles[0].fields.firstName = "Janey";
    await a.sync();
    const result = await b.sync();
    assert.equal(result.applied, true);
    assert.equal(b.data.profiles[0].fields.firstName, "Janey");
  },

  async "changes on both Macs are merged"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")], applications: [application("a", "2026-12-01")] });
    await a.signIn();
    await a.sync();
    const b = device(db, {});
    await b.signIn();
    await b.sync();
    b.data.applications.push(application("b", "2026-12-03"));
    b.data.profiles.push(profile("data", "Jane"));
    await b.sync();
    a.data.applications.push(application("c", "2026-12-02"));
    a.data.applications[0] = application("a", "2026-12-04", "applied");
    await a.sync();
    assert.deepEqual(db.row.applications.map((item) => item.id).sort(), ["a", "b", "c"]);
    assert.equal(db.row.applications.find((item) => item.id === "a").status, "applied");
    assert.deepEqual(db.row.profiles.map((item) => item.id), ["tech", "data"]);
    await b.sync();
    assert.deepEqual(b.data.applications.map((item) => item.id), ["a", "b", "c"]);
  },

  async "a new status and note survive a later refill on another Mac"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")], applications: [application("a", "2026-12-01", "applied")] });
    await a.signIn();
    await a.sync();
    const b = device(db, {});
    await b.signIn();
    await b.sync();
    Object.assign(a.data.applications[0], {
      status: "interviewing",
      statusAt: "2026-12-05T10:00:00.000Z",
      notes: "Call on Monday",
      editedAt: "2026-12-05T10:01:00.000Z",
    });
    Object.assign(b.data.applications[0], { lastFilledAt: "2026-12-08T10:00:00.000Z", appliedAt: "2026-12-04T10:00:00.000Z" });
    await a.sync();
    await b.sync();
    await a.sync();
    for (const item of [a.data.applications[0], b.data.applications[0], db.row.applications[0]]) {
      assert.equal(item.status, "interviewing");
      assert.equal(item.notes, "Call on Monday");
      assert.equal(item.lastFilledAt, "2026-12-08T10:00:00.000Z");
    }
  },

  async "following up on one Mac isn't forgotten by the other"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")], applications: [application("a", "2026-12-01", "applied")] });
    await a.signIn();
    await a.sync();
    const b = device(db, {});
    await b.signIn();
    await b.sync();
    a.data.applications[0].followedUpAt = "2026-12-16T10:00:00.000Z";
    Object.assign(b.data.applications[0], { lastFilledAt: "2026-12-17T10:00:00.000Z", snoozedUntil: "2026-12-24T10:00:00.000Z" });
    await a.sync();
    await b.sync();
    await a.sync();
    for (const item of [a.data.applications[0], b.data.applications[0]]) {
      assert.equal(item.followedUpAt, "2026-12-16T10:00:00.000Z");
      assert.equal(item.snoozedUntil, "2026-12-24T10:00:00.000Z");
    }
  },

  async "moving an application back to Filled sticks"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")], applications: [application("a", "2026-12-01", "applied")] });
    await a.signIn();
    await a.sync();
    const b = device(db, {});
    await b.signIn();
    await b.sync();
    Object.assign(a.data.applications[0], { status: "filled", statusAt: "2026-12-05T10:00:00.000Z", appliedAt: null });
    b.data.applications[0].lastFilledAt = "2026-12-04T10:00:00.000Z";
    await a.sync();
    await b.sync();
    assert.equal(b.data.applications[0].status, "filled");
    assert.equal(b.data.applications[0].appliedAt, null);
  },

  async "an old backup after a reset doesn't overwrite newer cloud data"() {
    const db = server();
    const a = device(db, { profiles: [profile("tech", "Jane")] });
    await a.signIn();
    await a.sync();
    a.data.profiles[0].fields.firstName = "Newer";
    await a.sync();
    const restoredFromOldBackup = device(db, { profiles: [profile("tech", "Older")] });
    await restoredFromOldBackup.signIn();
    await restoredFromOldBackup.sync();
    assert.equal(restoredFromOldBackup.data.profiles[0].fields.firstName, "Newer");
    assert.equal(db.row.profiles[0].fields.firstName, "Newer");
  },

  async "signed out does nothing"() {
    const db = server();
    const mac = device(db, { profiles: [profile("tech", "Jane")] });
    const result = await mac.sync();
    assert.equal(result.signedIn, false);
    assert.equal(db.writes, 0);
  },
};

(async () => {
  let failed = 0;
  for (const [name, test] of Object.entries(tests)) {
    try {
      await test();
      console.log(`ok   ${name}`);
    } catch (error) {
      failed += 1;
      console.log(`FAIL ${name}\n     ${error.message}`);
    }
  }
  process.exitCode = failed ? 1 : 0;
})();
