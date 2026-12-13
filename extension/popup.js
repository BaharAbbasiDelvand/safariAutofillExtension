const api = globalThis.browser ?? globalThis.chrome;

const list = document.getElementById("profiles");
const result = document.getElementById("result");
const autoToggle = document.getElementById("auto");

let profiles = [];
let activeProfileId = null;

function describe(response, name) {
  if (!response) return "No form fields found on this page.";
  if (response.noProfile) return "Set up a profile first.";
  const parts = [response.filled ? `Filled ${response.filled} as ${name}.` : "Nothing new to fill."];
  if (response.check) parts.push(`${response.check} need${response.check === 1 ? "s" : ""} you.`);
  return parts.join(" ");
}

async function fill(profile) {
  activeProfileId = profile.id;
  await api.storage.local.set({ activeProfileId });
  render();
  for (const button of list.querySelectorAll("button")) button.disabled = true;
  result.textContent = "Filling…";
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
  const request =
    tab?.id == null
      ? Promise.resolve(null)
      : api.tabs.sendMessage(tab.id, { type: "ra-fill", profileId: profile.id }).catch(() => null);
  result.textContent = describe(await Promise.race([request, timeout]), profile.name);
  for (const button of list.querySelectorAll("button")) button.disabled = false;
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
    ...profiles.map((profile) => {
      const button = document.createElement("button");
      button.type = "button";
      const isActive = profile.id === activeProfileId;
      button.className = isActive ? "primary" : "primary secondary";
      button.textContent = profiles.length === 1 ? "Fill this page" : `Fill as ${profile.name}`;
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

document.getElementById("edit").addEventListener("click", () => {
  api.runtime.openOptionsPage();
  window.close();
});

api.storage.local.get(["profiles", "activeProfileId", "profile", "settings"]).then((data) => {
  profiles = Array.isArray(data.profiles) ? data.profiles : data.profile ? [{ ...data.profile, id: "legacy", name: "Default" }] : [];
  activeProfileId = profiles.some((profile) => profile.id === data.activeProfileId)
    ? data.activeProfileId
    : profiles[0]?.id ?? null;
  autoToggle.checked = data.settings?.autoFill !== false;
  render();
});
