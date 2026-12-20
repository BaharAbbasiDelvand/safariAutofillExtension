const ext = globalThis.browser ?? globalThis.chrome;
let backupTimer;

ext.runtime.onMessage.addListener((request) => {
  if (request?.type !== "ra-native") return undefined;
  if (!ext.runtime.sendNativeMessage) return Promise.resolve({ relayError: "Safari didn't let the extension talk to the Resume Autofill app." });
  return ext.runtime
    .sendNativeMessage("dev.resumeautofill.ResumeAutofill", request.message)
    .catch((error) => ({ relayError: String(error?.message ?? error) }));
});

ext.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.auth?.newValue && !changes.auth.oldValue) globalThis.raSync.syncNow();
  else if (globalThis.raSync.KEYS.some((key) => changes[key])) globalThis.raSync.syncSoon();
});

ext.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || changes.profiles) return;
  if (!changes.applications && !changes.settings && !changes.activeProfileId) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => globalThis.raBackup.backupNow(), 1500);
});

ext.runtime.onStartup?.addListener(async () => {
  await globalThis.raBackup.restoreIfEmpty();
  await globalThis.raSync.syncNow();
});
ext.runtime.onInstalled?.addListener(async () => {
  await globalThis.raBackup.restoreIfEmpty();
  await globalThis.raBackup.backupNow();
  await globalThis.raSync.syncNow();
});
