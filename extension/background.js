const ext = globalThis.browser ?? globalThis.chrome;
let backupTimer;

ext.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || changes.profiles) return;
  if (!changes.applications && !changes.settings && !changes.activeProfileId) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => globalThis.raBackup.backupNow(), 1500);
});

ext.runtime.onStartup?.addListener(() => globalThis.raBackup.restoreIfEmpty());
ext.runtime.onInstalled?.addListener(async () => {
  await globalThis.raBackup.restoreIfEmpty();
  await globalThis.raBackup.backupNow();
});
