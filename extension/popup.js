const api = globalThis.browser ?? globalThis.chrome;

const fillButton = document.getElementById("fill");
const result = document.getElementById("result");
const autoToggle = document.getElementById("auto");

function describe(response) {
  if (!response) return "No form fields found on this page.";
  if (response.noProfile) return "Set up your profile first.";
  const parts = [response.filled ? `Filled ${response.filled}.` : "Nothing new to fill."];
  if (response.check) parts.push(`${response.check} need${response.check === 1 ? "s" : ""} you.`);
  return parts.join(" ");
}

fillButton.addEventListener("click", async () => {
  fillButton.disabled = true;
  result.textContent = "Filling…";
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
  const request = tab?.id == null ? Promise.resolve(null) : api.tabs.sendMessage(tab.id, { type: "ra-fill" }).catch(() => null);
  result.textContent = describe(await Promise.race([request, timeout]));
  fillButton.disabled = false;
});

autoToggle.addEventListener("change", async () => {
  const { settings } = await api.storage.local.get("settings");
  await api.storage.local.set({ settings: { ...settings, autoFill: autoToggle.checked } });
});

document.getElementById("edit").addEventListener("click", () => {
  api.runtime.openOptionsPage();
  window.close();
});

api.storage.local.get("settings").then(({ settings }) => {
  autoToggle.checked = settings?.autoFill !== false;
});
