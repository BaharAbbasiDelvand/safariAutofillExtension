(() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const auth = globalThis.raAuth;
  const sync = globalThis.raSync;
  const GUEST = "guest";

  const welcome = document.getElementById("welcome");
  const main = document.getElementById("main");
  const tabIn = document.getElementById("tab-in");
  const tabUp = document.getElementById("tab-up");
  const form = document.getElementById("auth-form");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const submit = document.getElementById("auth-submit");
  const message = document.getElementById("auth-message");
  const guest = document.getElementById("guest");
  const account = document.getElementById("account");
  const who = document.getElementById("account-who");
  const when = document.getElementById("account-when");
  const action = document.getElementById("account-action");
  const avatar = document.getElementById("account-avatar");

  let creating = false;
  let signedIn = false;

  function say(text, problem = false) {
    message.textContent = text;
    message.classList.toggle("problem", problem);
  }

  function mode(create) {
    creating = create;
    tabIn.classList.toggle("on", !create);
    tabUp.classList.toggle("on", create);
    tabIn.setAttribute("aria-selected", String(!create));
    tabUp.setAttribute("aria-selected", String(create));
    submit.textContent = create ? "Create account" : "Sign in";
    passwordInput.autocomplete = create ? "new-password" : "current-password";
    say("");
  }

  function showWelcome() {
    main.hidden = true;
    welcome.hidden = false;
    passwordInput.value = "";
    (emailInput.value ? passwordInput : emailInput).focus();
  }

  function showMain(email) {
    welcome.hidden = true;
    main.hidden = false;
    account.hidden = false;
    signedIn = Boolean(email);
    avatar.classList.toggle("guest", !signedIn);
    when.className = "when";
    if (signedIn) {
      avatar.textContent = email.charAt(0).toUpperCase();
      who.textContent = email;
      who.title = email;
      when.textContent = "";
      action.textContent = "Sign out";
    } else {
      avatar.textContent = "G";
      who.textContent = "Guest";
      who.title = "";
      when.textContent = "Saved on this Mac only";
      action.textContent = "Sign in";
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
    const state = await sync.status();
    when.classList.toggle("bad", Boolean(result?.error));
    when.classList.toggle("ok", !result?.error && Boolean(state.lastSyncedAt));
    when.textContent = result?.error
      ? `Not synced: ${result.error}`
      : state.lastSyncedAt ? `Synced ${ago(state.lastSyncedAt)}` : "";
    when.title = when.textContent;
  }

  async function start() {
    if (!auth?.configured()) {
      main.hidden = false;
      return;
    }
    let current = null;
    try {
      current = await auth.session();
    } catch (error) {
      say(error.message, true);
    }
    if (current) {
      showMain(current.email ?? "");
      syncAndShow();
      return;
    }
    const { [GUEST]: isGuest } = await ext.storage.local.get(GUEST);
    if (isGuest) showMain("");
    else showWelcome();
  }

  tabIn.addEventListener("click", () => mode(false));
  tabUp.addEventListener("click", () => mode(true));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const controls = [...form.querySelectorAll("input, button"), guest, tabIn, tabUp];
    for (const control of controls) control.disabled = true;
    say(creating ? "Creating your account…" : "Signing in…");
    try {
      const current = await (creating ? auth.signUp : auth.signIn)(email, passwordInput.value);
      passwordInput.value = "";
      say("");
      await ext.storage.local.remove([GUEST, "authPending"]);
      showMain(current.email ?? email);
      syncAndShow();
    } catch (error) {
      say(error.message, true);
    } finally {
      for (const control of controls) control.disabled = false;
    }
  });

  guest.addEventListener("click", async () => {
    await ext.storage.local.set({ [GUEST]: true });
    showMain("");
  });

  action.addEventListener("click", async () => {
    if (signedIn) {
      await auth.signOut();
      await sync?.forget();
      await ext.storage.local.remove(GUEST);
    }
    mode(false);
    showWelcome();
  });

  start();
})();
