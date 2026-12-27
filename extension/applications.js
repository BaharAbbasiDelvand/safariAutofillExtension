const api = globalThis.browser ?? globalThis.chrome;

const groupsEl = document.getElementById("groups");
const filtersEl = document.getElementById("filters");
const empty = document.getElementById("empty");
const statsEl = document.getElementById("stats");
const nudgesEl = document.getElementById("nudges");
const followUps = globalThis.raFollowUps;
const NUDGES_SHOWN = 4;

const FALLBACK_COLOR = "#e8e1ea";

const STATUSES = [
  { value: "filled", label: "Filled", color: "#ece7ee" },
  { value: "applied", label: "Applied", color: "#c6e2ff" },
  { value: "interviewing", label: "Interviewing", color: "#dcccff" },
  { value: "offer", label: "Offer", color: "#c8efd4" },
  { value: "rejected", label: "Rejected", color: "#f9c6d3" },
];

let state = { applications: [], profiles: [] };
let restoreChecked = false;
let filter = "all";
let renderPending = false;
let showAllNudges = false;
let rendered = false;
const openNotes = new Set();

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function ago(iso) {
  const days = followUps.daysSince(iso);
  if (days === null) return "";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 61) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30.4)} months ago`;
}

function statusDate(item) {
  const status = statusOf(item).value;
  if (status === "filled") return null;
  if (status === "applied") return followUps.appliedDate(item);
  return item.statusAt ?? null;
}

function statusChanges(item, status) {
  const changes = { status, statusAt: new Date().toISOString() };
  if (status === "filled") changes.appliedAt = null;
  else if (status === "applied" && !item.appliedAt) changes.appliedAt = item.lastFilledAt ?? changes.statusAt;
  return changes;
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function statusOf(item) {
  return STATUSES.find((status) => status.value === item.status) ?? STATUSES[0];
}

function buildGroups() {
  const profiles = Array.isArray(state.profiles) ? state.profiles : [];
  const groups = profiles.map((profile) => ({
    key: profile.id,
    name: profile.name,
    color: profile.color ?? FALLBACK_COLOR,
    items: [],
  }));
  const byKey = new Map(groups.map((group) => [group.key, group]));

  const applications = (Array.isArray(state.applications) ? state.applications : [])
    .slice()
    .sort((a, b) => String(b.lastFilledAt).localeCompare(String(a.lastFilledAt)));

  for (const item of applications) {
    let group = byKey.get(item.profileId);
    if (!group) {
      const key = `old:${item.profileName || "Unknown"}`;
      group = byKey.get(key);
      if (!group) {
        group = { key, name: `${item.profileName || "Unknown"} (deleted profile)`, color: FALLBACK_COLOR, items: [] };
        byKey.set(key, group);
        groups.push(group);
      }
    }
    group.items.push(item);
  }

  return groups.filter((group) => group.items.length > 0);
}

async function updateApplication(id, changes) {
  const { applications } = await api.storage.local.get("applications");
  const list = Array.isArray(applications) ? applications : [];
  const item = list.find((entry) => entry.id === id);
  if (!item) return;
  Object.assign(item, changes);
  await api.storage.local.set({ applications: list });
}

function statusSelect(item) {
  const current = statusOf(item);
  const select = el(
    "select",
    { class: "status", "aria-label": `Status for ${item.company || "application"}` },
    STATUSES.map((status) => el("option", { value: status.value, text: status.label })),
  );
  select.value = current.value;
  select.style.setProperty("--s", current.color);
  select.addEventListener("change", () => {
    const next = STATUSES.find((status) => status.value === select.value) ?? STATUSES[0];
    const changes = statusChanges(item, next.value);
    Object.assign(item, changes);
    updateApplication(item.id, changes);
    render();
  });
  return select;
}

function inlineInput(item, field, placeholder, extraClass = "") {
  const input = el("input", {
    type: "text",
    class: `inline ${extraClass}`.trim(),
    placeholder,
    "aria-label": `${placeholder} for ${item.company || "application"}`,
  });
  input.value = item[field] ?? "";
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") input.blur();
    if (event.key === "Escape") {
      input.value = item[field] ?? "";
      input.blur();
    }
  });
  input.addEventListener("change", () => {
    const value = input.value.trim();
    const changes = { [field]: value, editedAt: new Date().toISOString() };
    Object.assign(item, changes);
    updateApplication(item.id, changes);
    renderNudges(shownItems());
  });
  return input;
}

function grow(area) {
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight + 2}px`;
}

function toggleNote(item, open) {
  if (open) openNotes.add(item.id);
  else openNotes.delete(item.id);
  render();
  const target = [...groupsEl.querySelectorAll(open ? ".note-input" : ".note-preview")].find((node) => node.dataset.id === item.id);
  target?.focus();
  if (open) target?.setSelectionRange(target.value.length, target.value.length);
}

function notesCell(item) {
  const open = openNotes.has(item.id);
  const text = (item.notes ?? "").trim();
  const button = el("button", {
    type: "button",
    class: text && !open ? "note-preview" : "note-preview blank",
    "data-id": item.id,
    "aria-expanded": String(open),
    "aria-label": `${text ? "Edit" : "Add"} note for ${item.company || "application"}`,
  }, [el("span", { text: open ? "Editing below" : text || "Add a note" })]);
  button.addEventListener("click", () => toggleNote(item, !open));
  return el("td", { class: "notes" }, [button]);
}

function noteRow(item) {
  const area = el("textarea", {
    class: "inline note-input",
    rows: "3",
    "data-id": item.id,
    placeholder: "Interview dates, recruiter names, what you talked about…",
    "aria-label": `Note for ${item.company || "application"}`,
  });
  area.value = item.notes ?? "";
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    if (area.value === (item.notes ?? "")) return;
    const changes = { notes: area.value, editedAt: new Date().toISOString() };
    Object.assign(item, changes);
    updateApplication(item.id, changes);
  };
  const close = () => {
    save();
    toggleNote(item, false);
  };
  area.addEventListener("input", () => {
    grow(area);
    clearTimeout(timer);
    timer = setTimeout(save, 500);
  });
  area.addEventListener("change", save);
  area.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" && !(event.key === "Enter" && (event.metaKey || event.ctrlKey))) return;
    event.preventDefault();
    close();
  });
  const done = el("button", { type: "button", class: "note-done", text: "Done" });
  done.addEventListener("mousedown", (event) => event.preventDefault());
  done.addEventListener("click", close);
  return el("tr", { class: "note-row" }, [
    el("td", { colspan: "7" }, [
      el("div", { class: "note-box" }, [
        area,
        el("div", { class: "note-foot" }, [el("span", { text: "Saves as you type" }), done]),
      ]),
    ]),
  ]);
}

async function deleteApplication(item) {
  if (!confirm(`Remove ${item.company || "this application"} from your tracker? This can't be undone.`)) return;
  const { applications } = await api.storage.local.get("applications");
  const list = (Array.isArray(applications) ? applications : []).filter((entry) => entry.id !== item.id);
  await api.storage.local.set({ applications: list });
}

function statusCell(item) {
  const cell = el("td", { class: "status-cell" }, [statusSelect(item)]);
  const date = statusDate(item);
  if (date) cell.append(el("span", { class: "since", text: ago(date), title: formatDate(date) }));
  const contact = followUps.lastContact(item);
  if (item.status === "applied" && contact !== date) {
    cell.append(el("span", { class: "since", text: `Followed up ${ago(contact)}`, title: formatDate(contact) }));
  }
  return cell;
}

function row(item) {
  const href = safeUrl(item.url);
  const companyCell = el("div", { class: "company-cell" }, [inlineInput(item, "company", "Company", "strong")]);
  if (href) {
    companyCell.append(
      el("a", { class: "icon", href, target: "_blank", rel: "noopener", title: "Open application", "aria-label": "Open application", text: "↗" }),
    );
  }
  const remove = el("button", { type: "button", class: "icon", title: "Remove", "aria-label": `Remove ${item.company || "application"}`, text: "×" });
  remove.addEventListener("click", () => deleteApplication(item));
  return el("tr", openNotes.has(item.id) ? { class: "note-open" } : {}, [
    el("td", { class: "company" }, [companyCell]),
    el("td", {}, [inlineInput(item, "role", "Role")]),
    statusCell(item),
    notesCell(item),
    fillCell(item),
    el("td", { class: "date", text: formatDate(item.lastFilledAt) }),
    el("td", { class: "actions" }, [remove]),
  ]);
}

function hasFill(item) {
  return Number.isFinite(item.fill?.answered) && Number.isFinite(item.fill?.needsYou);
}

function hasReview(item) {
  return Number.isFinite(item.fill?.kept) && Number.isFinite(item.fill?.changed);
}

function tally(items) {
  const measured = items.filter(hasFill);
  const reviewed = items.filter(hasReview);
  const answered = measured.reduce((sum, item) => sum + item.fill.answered, 0);
  const needsYou = measured.reduce((sum, item) => sum + item.fill.needsYou, 0);
  const kept = reviewed.reduce((sum, item) => sum + item.fill.kept, 0);
  const changed = reviewed.reduce((sum, item) => sum + item.fill.changed, 0);
  return { measured: measured.length, reviewed: reviewed.length, answered, needsYou, kept, changed };
}

function percent(part, whole) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

function fillCell(item) {
  if (!hasFill(item)) return el("td", { class: "fill muted", text: "—", title: "Filled before stats were recorded" });
  const { answered, needsYou } = item.fill;
  const parts = [`${answered} filled`];
  if (needsYou) parts.push(`${needsYou} for you`);
  const cell = el("td", { class: "fill" }, [el("span", { text: percent(answered, answered + needsYou) })]);
  if (hasReview(item) && item.fill.changed) {
    cell.append(el("span", { class: "edited", text: `${item.fill.changed} edited` }));
    parts.push(`${item.fill.changed} edited before submitting`);
  }
  cell.title = parts.join(" · ");
  return cell;
}

function tile(value, label, detail) {
  return el("div", { class: "tile" }, [
    el("div", { class: "value", text: value }),
    el("div", { class: "label", text: label }),
    el("div", { class: "detail", text: detail }),
  ]);
}

function renderStats(items) {
  const all = tally(items);
  statsEl.hidden = all.measured === 0;
  if (statsEl.hidden) return statsEl.replaceChildren();

  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const tiles = el("div", { class: "tiles" }, [
    tile(
      percent(all.answered, all.answered + all.needsYou),
      "of fields filled for you",
      `${all.answered} of ${all.answered + all.needsYou} fields across ${plural(all.measured, "application")}`,
    ),
    tile(
      percent(all.kept, all.kept + all.changed),
      "kept without edits",
      all.reviewed
        ? `${all.changed} of ${all.kept + all.changed} answers edited across ${plural(all.reviewed, "submitted application")}`
        : "Shows up once you submit an application you filled",
    ),
    tile(
      percent(items.filter((item) => hasFill(item) && item.fill.needsYou === 0).length, all.measured),
      "fully filled",
      "Applications with nothing left for you",
    ),
  ]);

  const sites = new Map();
  for (const item of items.filter(hasFill)) {
    const name = item.site || "Company site";
    if (!sites.has(name)) sites.set(name, []);
    sites.get(name).push(item);
  }
  const siteRows = [...sites]
    .map(([name, siteItems]) => [name, tally(siteItems)])
    .sort((a, b) => b[1].measured - a[1].measured || a[0].localeCompare(b[0]))
    .map(([name, stats]) =>
      el("tr", {}, [
        el("td", { class: "strong", text: name }),
        el("td", { text: String(stats.measured) }),
        el("td", { text: percent(stats.answered, stats.answered + stats.needsYou) }),
        el("td", { text: stats.reviewed ? percent(stats.kept, stats.kept + stats.changed) : "—" }),
      ]),
    );
  const siteTable = el("details", { class: "sites" }, [
    el("summary", { text: `By job site (${sites.size})` }),
    el("div", { class: "table-wrap" }, [
      el("table", {}, [
        el("thead", {}, [
          el("tr", {}, ["Site", "Applications", "Fields filled", "Kept without edits"].map((heading) => el("th", { text: heading }))),
        ]),
        el("tbody", {}, siteRows),
      ]),
    ]),
  ]);
  statsEl.replaceChildren(tiles, siteTable);
}

function nudgeCard(item) {
  const name = item.company || "this application";
  const act = (changes) => {
    Object.assign(item, changes);
    updateApplication(item.id, changes);
    render();
  };
  const done = el("button", { type: "button", class: "nudge-done", "aria-label": `Followed up with ${name}`, text: "Followed up" });
  done.addEventListener("click", () => act(followUps.followedUp()));
  const later = el("button", {
    type: "button",
    class: "nudge-later",
    title: "Hide this for a week",
    "aria-label": `Remind me later about ${name}`,
    text: "Remind me later",
  });
  later.addEventListener("click", () => act(followUps.snoozed()));

  const contact = followUps.lastContact(item);
  const chased = contact !== followUps.appliedDate(item);
  const href = safeUrl(item.url);
  const title = item.company || "Unknown company";
  return el("li", { class: "nudge" }, [
    el("div", { class: "nudge-text" }, [
      href
        ? el("a", { class: "nudge-company", href, target: "_blank", rel: "noopener", text: title })
        : el("span", { class: "nudge-company", text: title }),
      ...(item.role ? [el("span", { class: "nudge-role", text: item.role })] : []),
      el("span", { class: "nudge-when", text: `${chased ? "Followed up" : "Applied"} ${ago(contact)}, no reply`, title: formatDate(contact) }),
    ]),
    el("div", { class: "nudge-actions" }, [done, later]),
  ]);
}

function renderNudges(items) {
  const due = followUps.due(items);
  nudgesEl.hidden = due.length === 0;
  if (nudgesEl.hidden) return nudgesEl.replaceChildren();

  const shown = showAllNudges ? due : due.slice(0, NUDGES_SHOWN);
  nudgesEl.replaceChildren(
    el("h2", {}, ["Time to follow up", el("span", { class: "nudge-count", text: String(due.length) })]),
    el("p", { class: "nudge-hint", text: "Heard back? Change the status below and it leaves this list." }),
    el("ul", {}, shown.map(nudgeCard)),
  );
  if (due.length > NUDGES_SHOWN) {
    const more = el("button", { type: "button", class: "nudge-more", text: showAllNudges ? "Show fewer" : `Show all ${due.length}` });
    more.addEventListener("click", () => {
      showAllNudges = !showAllNudges;
      render();
    });
    nudgesEl.append(more);
  }
}

function summaryText(items) {
  const counts = STATUSES.map((status) => [status, items.filter((item) => statusOf(item) === status).length])
    .filter(([status, count]) => count > 0 && status.value !== "filled")
    .map(([status, count]) => `${count} ${status.label.toLowerCase()}`);
  const total = `${items.length} application${items.length === 1 ? "" : "s"}`;
  return [total, ...counts].join(" · ");
}

function groupSection(group) {
  const dot = el("span", { class: "dot" });
  dot.style.setProperty("--c", group.color);
  return el("section", { class: "group" }, [
    el("h2", {}, [dot, group.name, el("span", { class: "summary", text: summaryText(group.items) })]),
    el("div", { class: "table-wrap" }, [el("table", {}, [
      el("thead", {}, [
        el(
          "tr",
          {},
          [
            ["Company", "company"],
            ["Role", "role"],
            ["Status", "status-cell"],
            ["Notes", "notes"],
            ["Fields", "fill"],
            ["Filled", "date"],
            ["", "actions"],
          ].map(([heading, className]) => el("th", { class: className, text: heading })),
        ),
      ]),
      el("tbody", {}, group.items.flatMap((item) => (openNotes.has(item.id) ? [row(item), noteRow(item)] : [row(item)]))),
    ])]),
  ]);
}

function chip(key, label, count, color) {
  const button = el("button", { type: "button", class: "chip", "aria-pressed": String(filter === key) });
  if (color) {
    button.style.setProperty("--c", color);
    const dot = el("span", { class: "dot" });
    button.append(dot);
  }
  button.append(label, el("span", { class: "n", text: String(count) }));
  button.addEventListener("click", () => {
    filter = key;
    render();
  });
  return button;
}

function shownItems() {
  return buildGroups()
    .filter((group) => filter === "all" || group.key === filter)
    .flatMap((group) => group.items);
}

function render() {
  rendered = true;
  const groups = buildGroups();
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  if (filter !== "all" && !groups.some((group) => group.key === filter)) filter = "all";

  empty.hidden = total > 0;
  filtersEl.hidden = groups.length < 2;
  filtersEl.replaceChildren(
    chip("all", "All", total),
    ...groups.map((group) => chip(group.key, group.name, group.items.length, group.color)),
  );
  const shown = groups.filter((group) => filter === "all" || group.key === filter);
  const items = shown.flatMap((group) => group.items);
  renderNudges(items);
  renderStats(items);
  groupsEl.replaceChildren(...shown.map(groupSection));
  groupsEl.querySelectorAll(".note-input").forEach(grow);
}

function isEditing() {
  return document.activeElement?.classList?.contains("inline") ?? false;
}

const loadStatus = document.getElementById("load-status");

function showProblem(message) {
  loadStatus.hidden = false;
  loadStatus.classList.add("problem");
  loadStatus.textContent = message;
}

async function load() {
  const slow = setTimeout(() => showProblem("Still waiting for Safari to hand over your saved applications…"), 3000);
  try {
    if (!restoreChecked) {
      restoreChecked = true;
      await globalThis.raBackup?.restoreIfEmpty();
      const sync = globalThis.raSync?.syncNow();
      if (sync) await Promise.race([sync, new Promise((resolve) => setTimeout(resolve, 4000))]);
    }
    const saved = await api.storage.local.get(["applications", "profiles"]);
    clearTimeout(slow);
    if (rendered && !renderPending && JSON.stringify(saved) === JSON.stringify(state)) {
      loadStatus.hidden = true;
      return;
    }
    state = saved;
    if (isEditing()) {
      renderPending = true;
      return;
    }
    render();
    loadStatus.hidden = true;
  } catch (error) {
    clearTimeout(slow);
    showProblem(`Couldn't show your applications: ${error?.message ?? error}`);
    console.error(error);
  }
}

window.addEventListener("error", (event) => showProblem(`Something broke on this page: ${event.message}`));
window.addEventListener("unhandledrejection", (event) =>
  showProblem(`Something broke on this page: ${event.reason?.message ?? event.reason}`),
);

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportCsv() {
  const groups = buildGroups().filter((group) => filter === "all" || group.key === filter);
  const header = ["Company", "Role", "Profile", "Status", "Notes", "Site", "Fields filled", "Fields left for you", "Answers kept", "Answers edited", "First filled", "Last filled", "Applied", "Status changed", "Followed up", "Link"];
  const lines = [header.map(csvCell).join(",")];
  for (const group of groups) {
    for (const item of group.items) {
      lines.push(
        [
          item.company,
          item.role,
          group.name,
          statusOf(item).label,
          item.notes,
          item.site ?? "",
          item.fill?.answered ?? "",
          item.fill?.needsYou ?? "",
          item.fill?.kept ?? "",
          item.fill?.changed ?? "",
          formatDate(item.firstFilledAt),
          formatDate(item.lastFilledAt),
          formatDate(item.appliedAt ?? ""),
          formatDate(item.statusAt ?? ""),
          formatDate(item.followedUpAt ?? ""),
          item.url,
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }
  const blob = new Blob([`\ufeff${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
  const link = el("a", { href: URL.createObjectURL(blob), download: "applications.csv" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

document.getElementById("export").addEventListener("click", exportCsv);

groupsEl.addEventListener("focusout", () => {
  setTimeout(() => {
    if (renderPending && !isEditing()) {
      renderPending = false;
      render();
    }
  }, 0);
});

api.storage.onChanged?.addListener((changes, area) => {
  if (area === "local" && (changes.applications || changes.profiles)) load();
});

load();
