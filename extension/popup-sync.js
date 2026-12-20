(() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const auth = globalThis.raAuth;
  const PENDING = "authPending";
  const CODE_LIFETIME = 60 * 60 * 1000;

  const section = document.getElementById("sync");
  const signedOut = document.getElementById("sync-out");
  const signedIn = document.getElementById("sync-in");
  const start = document.getElementById("sync-start");
  const emailForm = document.getElementById("sync-email");
  const emailInput = document.getElementById("sync-email-input");
  const codeForm = document.getElementById("sync-code");
  const codeInput = document.getElementById("sync-code-input");
  const codeEmail = document.getElementById("sync-code-email");
  const who = document.getElementById("sync-who");
  const when = document.getElementById("sync-when");
  const sync = globalThis.raSync;
  const message = document.getElementById("sync-message");

  if (!auth?.configured()) return;
  section.hidden = false;

  function say(text, problem = false) {
    message.textContent = text;
    message.classList.toggle("problem", problem);
  }

  function busy(form, isBusy) {
    for (const control of form.querySelectorAll("input, button")) control.disabled = isBusy;
  }

  function show(view, email = "") {
    signedOut.hidden = view === "in";
    signedIn.hidden = view !== "in";
    start.hidden = view !== "start";
    emailForm.hidden = view !== "email";
    codeForm.hidden = view !== "code";
    if (view === "in") who.textContent = email;
    if (view === "code") {
      codeEmail.textContent = email;
      codeInput.value = "";
      codeInput.focus();
    }
    if (view === "email") emailInput.focus();
  }

  function ago(time) {
    const minutes = Math.round((Date.now() - time) / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    return hours < 24 ? `${hours} h ago` : new Date(time).toLocaleDateString();
  }

  async function syncAndShow() {
    if (!sync) return;
    when.textContent = "Syncing…";
    const result = await sync.syncNow();
    if (result?.applied) {
      location.reload();
      return;
    }
    const state = await sync.status();
    if (result?.error) {
      when.textContent = "Not synced";
      say(`Couldn't sync: ${result.error}`, true);
    } else {
      when.textContent = state.lastSyncedAt ? `Synced ${ago(state.lastSyncedAt)}` : "";
    }
  }

  async function refreshView() {
    try {
      const current = await auth.session();
      if (current) {
        show("in", current.email ?? "");
        syncAndShow();
        return;
      }
    } catch (error) {
      say(error.message, true);
    }
    const { [PENDING]: pending } = await ext.storage.local.get(PENDING);
    if (pending?.email && Date.now() - pending.sentAt < CODE_LIFETIME) return show("code", pending.email);
    show("start");
  }

  start.addEventListener("click", () => {
    say("");
    show("email");
  });

  emailForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    if (!email) return;
    busy(emailForm, true);
    say("Sending…");
    try {
      await auth.sendCode(email);
      await ext.storage.local.set({ [PENDING]: { email, sentAt: Date.now() } });
      say("Check your email for the code. It's fine to close this and come back.");
      show("code", email);
    } catch (error) {
      say(error.message, true);
    } finally {
      busy(emailForm, false);
    }
  });

  codeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = codeInput.value.replace(/\s+/g, "");
    if (!code) return;
    const { [PENDING]: pending } = await ext.storage.local.get(PENDING);
    if (!pending?.email) return show("start");
    busy(codeForm, true);
    say("Checking…");
    try {
      const current = await auth.verifyCode(pending.email, code);
      await ext.storage.local.remove(PENDING);
      say("Signed in.");
      show("in", current.email ?? pending.email);
      syncAndShow();
    } catch (error) {
      say(error.message, true);
    } finally {
      busy(codeForm, false);
    }
  });

  document.getElementById("sync-other").addEventListener("click", async () => {
    await ext.storage.local.remove(PENDING);
    say("");
    show("email");
  });

  document.getElementById("sync-out-button").addEventListener("click", async () => {
    await auth.signOut();
    await sync?.forget();
    say("Signed out. Your profiles stay on this Mac.");
    show("start");
  });

  refreshView();
})();
