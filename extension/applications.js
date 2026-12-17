const api = globalThis.browser ?? globalThis.chrome;

const groupsEl = document.getElementById("groups");
const filtersEl = document.getElementById("filters");
const empty = document.getElementById("empty");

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
    select.style.setProperty("--s", next.color);
    item.status = next.value;
    updateApplication(item.id, { status: next.value });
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
    item[field] = value;
    updateApplication(item.id, { [field]: value });
  });
  return input;
}

async function deleteApplication(item) {
  if (!confirm(`Remove ${item.company || "this application"} from your tracker? This can't be undone.`)) return;
  const { applications } = await api.storage.local.get("applications");
  const list = (Array.isArray(applications) ? applications : []).filter((entry) => entry.id !== item.id);
  await api.storage.local.set({ applications: list });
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
  return el("tr", {}, [
    el("td", { class: "company" }, [companyCell]),
    el("td", {}, [inlineInput(item, "role", "Role")]),
    el("td", { class: "status-cell" }, [statusSelect(item)]),
    el("td", { class: "notes" }, [inlineInput(item, "notes", "Add a note")]),
    el("td", { class: "date", text: formatDate(item.lastFilledAt) }),
    el("td", { class: "actions" }, [remove]),
  ]);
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
            ["Filled", "date"],
            ["", "actions"],
          ].map(([heading, className]) => el("th", { class: className, text: heading })),
        ),
      ]),
      el("tbody", {}, group.items.map(row)),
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

function render() {
  const groups = buildGroups();
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  if (filter !== "all" && !groups.some((group) => group.key === filter)) filter = "all";

  empty.hidden = total > 0;
  filtersEl.hidden = groups.length < 2;
  filtersEl.replaceChildren(
    chip("all", "All", total),
    ...groups.map((group) => chip(group.key, group.name, group.items.length, group.color)),
  );
  groupsEl.replaceChildren(...groups.filter((group) => filter === "all" || group.key === filter).map(groupSection));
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
    }
    state = await api.storage.local.get(["applications", "profiles"]);
    clearTimeout(slow);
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
  const header = ["Company", "Role", "Profile", "Status", "Notes", "First filled", "Last filled", "Link"];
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
          formatDate(item.firstFilledAt),
          formatDate(item.lastFilledAt),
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
