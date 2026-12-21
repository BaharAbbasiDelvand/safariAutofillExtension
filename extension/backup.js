globalThis.raBackup = (() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const APP_ID = "dev.resumeautofill.ResumeAutofill";
  const KEYS = ["profiles", "activeProfileId", "settings", "applications"];

  function hasContent(profiles) {
    return (
      Array.isArray(profiles) &&
      profiles.some(
        (profile) =>
          Object.values(profile?.fields ?? {}).some((value) => String(value ?? "").trim()) ||
          (profile?.experience ?? []).length > 0 ||
          (profile?.languages ?? []).length > 0 ||
          (profile?.custom ?? []).length > 0 ||
          Boolean(profile?.resume),
      )
    );
  }

  function patience(promise, ms = 4000) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("The Resume Autofill app didn't answer")), ms)),
    ]);
  }

  async function native(message) {
    if (ext?.runtime?.sendNativeMessage) return patience(ext.runtime.sendNativeMessage(APP_ID, message));
    if (!ext?.runtime?.sendMessage) return null;
    const relayed = await patience(ext.runtime.sendMessage({ type: "ra-native", message }));
    if (relayed?.relayError) throw new Error(relayed.relayError);
    return relayed ?? null;
  }

  async function backupNow() {
    const data = await ext.storage.local.get(KEYS);
    if (!hasContent(data.profiles)) return false;
    const payload = JSON.stringify({ version: 1, savedAt: new Date().toISOString(), ...data });
    const reply = await native({ type: "backup-save", data: payload });
    if (reply && reply.ok !== true) throw new Error(reply.error ?? "Backup wasn't saved");
    return reply?.ok === true;
  }

  async function restoreIfEmpty() {
    const current = await ext.storage.local.get(["profiles", "profile", "applications"]);
    if (hasContent(current.profiles) || current.profile) return false;
    const reply = await native({ type: "backup-load" });
    if (!reply?.data) return false;
    const saved = JSON.parse(reply.data);
    if (!hasContent(saved.profiles)) return false;
    const restored = { profiles: saved.profiles };
    if (saved.activeProfileId) restored.activeProfileId = saved.activeProfileId;
    if (saved.settings) restored.settings = saved.settings;
    if (Array.isArray(saved.applications) && !(current.applications ?? []).length) {
      restored.applications = saved.applications;
    }
    await ext.storage.local.set(restored);
    return true;
  }

  async function safely(task) {
    try {
      return await task();
    } catch (error) {
      console.warn("Resume Autofill backup:", error);
      return false;
    }
  }

  return {
    native,
    hasContent,
    backupNow: () => safely(backupNow),
    restoreIfEmpty: () => safely(restoreIfEmpty),
  };
})();
