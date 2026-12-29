const api = globalThis.browser ?? globalThis.chrome;

const list = document.getElementById("profiles");
const result = document.getElementById("result");
const autoToggle = document.getElementById("auto");

const FALLBACK_COLORS = ["#f9c6d3", "#c6e2ff", "#c8efd4", "#dcccff", "#ffd8b8", "#fff1b0", "#f3c9f0", "#dde8c8"];

let profiles = [];
let activeProfileId = null;
let page = null;
let applications = [];

function describe(response, name) {
  if (!response) return "No form fields found on this page.";
  if (response.noProfile) return "Set up a profile first.";
  const parts = [];
  if (response.filled) parts.push(`Filled ${response.filled} as ${name}.`);
  if (response.corrected) parts.push(`Corrected ${response.corrected}.`);
  if (!response.filled && !response.corrected) parts.push("Nothing new to fill.");
  if (response.check) parts.push(`${response.check} need${response.check === 1 ? "s" : ""} you.`);
  return parts.join(" ");
}

const pause = (ms) => new Promise((resolve) => setTimeout(() => resolve(null), ms));

async function patience(tabId, isDone) {
  await pause(3000);
  for (let waited = 3; tabId != null && waited < 60; waited += 1) {
    const busy = await Promise.race([api.tabs.sendMessage(tabId, { type: "ra-busy" }).catch(() => null), pause(500)]);
    if (busy !== true || isDone()) break;
    result.textContent = "Still filling…";
    await pause(1000);
  }
  return null;
}

async function fill(profile) {
  activeProfileId = profile.id;
  await api.storage.local.set({ activeProfileId });
  render();
  for (const button of list.querySelectorAll("button")) button.disabled = true;
  result.textContent = "Filling…";
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  let done = false;
  const request =
    tab?.id == null
      ? Promise.resolve(null)
      : api.tabs.sendMessage(tab.id, { type: "ra-fill", profileId: profile.id }).catch(() => null);
  const response = await Promise.race([request, patience(tab?.id, () => done)]);
  done = true;
  result.textContent = describe(response, profile.name);
  for (const button of list.querySelectorAll("button")) button.disabled = false;
}

function textColorFor(hex) {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#2f2a33" : "#ffffff";
}

function render() {
  if (profiles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No profiles yet. Add one with Edit profiles.";
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(
    ...profiles.map((profile, index) => {
      const button = document.createElement("button");
      button.type = "button";
      const isActive = profile.id === activeProfileId;
      const color = /^#[0-9a-f]{6}$/i.test(profile.color ?? "") ? profile.color : FALLBACK_COLORS[index % FALLBACK_COLORS.length];
      button.className = isActive && profiles.length > 1 ? "profile-button active" : "profile-button";
      button.style.setProperty("--c", color);
      button.style.setProperty("--fg", textColorFor(color));
      const label = document.createElement("span");
      label.textContent = profiles.length === 1 ? "Fill this page" : profile.name;
      button.append(label);
      if (isActive && profiles.length > 1) {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = "last used";
        button.append(tag);
      }
      button.addEventListener("click", () => fill(profile));
      return button;
    }),
  );
}

autoToggle.addEventListener("change", async () => {
  const { settings } = await api.storage.local.get("settings");
  await api.storage.local.set({ settings: { ...settings, autoFill: autoToggle.checked } });
});

document.getElementById("applications").addEventListener("click", async () => {
  await api.tabs.create({ url: api.runtime.getURL("applications.html") });
  window.close();
});

document.getElementById("edit").addEventListener("click", () => {
  api.runtime.openOptionsPage();
  window.close();
});

function renderCounts(applications) {
  const total = Array.isArray(applications) ? applications.length : 0;
  const due = globalThis.raFollowUps.due(applications).length;
  const button = document.getElementById("applications");
  document.getElementById("app-count").textContent = total && !due ? String(total) : "";
  document.getElementById("due-count").textContent = due ? `${due > 99 ? "99+" : due} due` : "";
  if (due) {
    button.title = `${due} of ${total} to follow up`;
    button.setAttribute("aria-label", `Applications, ${total} total, ${due} to follow up`);
  } else {
    button.removeAttribute("title");
    button.removeAttribute("aria-label");
  }
}

const STATUS_NAMES = { interviewing: "Interviewing", offer: "Offer", rejected: "Rejected" };

function renderDuplicate() {
  const button = document.getElementById("duplicate");
  const match = globalThis.raDuplicates.find(applications, page);
  button.hidden = !match;
  if (!match) return;
  const { kind, item, more } = match;
  const company = item.company || "this company";
  const titles = {
    job: "You already applied to this job",
    company: `You've applied to ${company} before`,
    started: `You started an application for ${company}`,
  };
  const date = globalThis.raFollowUps.ago(globalThis.raDuplicates.when(item));
  const details = [item.role, date && `${kind === "started" ? "Filled" : "Applied"} ${date}`, STATUS_NAMES[item.status], more && `+${more} more`];
  document.getElementById("duplicate-title").textContent = titles[kind];
  document.getElementById("duplicate-detail").textContent = details.filter(Boolean).join(" · ");
  button.dataset.find = item.company || "";
}

async function checkPage() {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) return;
  page = await api.tabs.sendMessage(tab.id, { type: "ra-page" }).catch(() => null);
  renderDuplicate();
}

document.getElementById("duplicate").addEventListener("click", async (event) => {
  const query = new URLSearchParams({ find: event.currentTarget.dataset.find });
  await api.tabs.create({ url: api.runtime.getURL(`applications.html#${query}`) });
  window.close();
});

async function load() {
  const data = await api.storage.local.get(["profiles", "activeProfileId", "profile", "settings", "applications"]);
  applications = data.applications;
  renderCounts(applications);
  renderDuplicate();
  profiles = Array.isArray(data.profiles) ? data.profiles : data.profile ? [{ ...data.profile, id: "legacy", name: "Default" }] : [];
  activeProfileId = profiles.some((profile) => profile.id === data.activeProfileId)
    ? data.activeProfileId
    : profiles[0]?.id ?? null;
  autoToggle.checked = data.settings?.autoFill !== false;
  render();
}

api.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (["profiles", "activeProfileId", "settings", "applications"].some((key) => key in changes)) load();
});

load();
checkPage().catch(() => null);
Promise.race([
  Promise.resolve(globalThis.raBackup?.restoreIfEmpty()).catch(() => false),
  new Promise((resolve) => setTimeout(() => resolve(false), 2500)),
]).then((restored) => {
  if (restored) load();
});
