(() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const auth = globalThis.raAuth;

  const section = document.getElementById("sync");
  const signedOut = document.getElementById("sync-out");
  const signedIn = document.getElementById("sync-in");
  const start = document.getElementById("sync-start");
  const form = document.getElementById("sync-form");
  const emailInput = document.getElementById("sync-email-input");
  const passwordInput = document.getElementById("sync-password-input");
  const create = document.getElementById("sync-create");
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
    form.hidden = view !== "form";
    if (view === "in") who.textContent = email;
    if (view === "form") {
      passwordInput.value = "";
      emailInput.focus();
    }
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
    show("start");
  }

  start.addEventListener("click", () => {
    say("");
    show("form");
  });

  async function enter(action, label) {
    if (!form.reportValidity()) return;
    const email = emailInput.value.trim();
    busy(form, true);
    say(label);
    try {
      await ext.storage.local.remove("authPending");
      const current = await action(email, passwordInput.value);
      passwordInput.value = "";
      say("Signed in.");
      show("in", current.email ?? email);
      syncAndShow();
    } catch (error) {
      say(error.message, true);
    } finally {
      busy(form, false);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    enter(auth.signIn, "Signing in…");
  });

  create.addEventListener("click", () => enter(auth.signUp, "Creating your account…"));

  document.getElementById("sync-out-button").addEventListener("click", async () => {
    await auth.signOut();
    await sync?.forget();
    say("Signed out. Your profiles stay on this Mac.");
    show("start");
  });

  refreshView();
})();
