globalThis.raAuth = (() => {
  const ext = globalThis.browser ?? globalThis.chrome;
  const KEY = "auth";
  let refreshing = null;

  function config() {
    const { supabaseUrl = "", supabaseAnonKey = "" } = globalThis.raConfig ?? {};
    return { url: supabaseUrl.trim().replace(/\/+$/, ""), key: supabaseAnonKey.trim() };
  }

  function configured() {
    const { url, key } = config();
    return /^https:\/\//.test(url) && Boolean(key);
  }

  async function call(path, { method = "POST", body, token, headers = {} } = {}) {
    const { url, key } = config();
    if (!configured()) throw new Error("Cloud sync isn't set up yet. Add your Supabase details to config.js.");
    let response;
    try {
      response = await fetch(`${url}${path}`, {
        method,
        headers: {
          apikey: key,
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error("Couldn't reach the sync server. Check your internet connection.");
    }
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!response.ok) {
      const message = data?.msg ?? data?.error_description ?? data?.message ?? data?.error ?? `Request failed (${response.status})`;
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function friendly(error) {
    const message = String(error?.message ?? error);
    if (/expired|invalid/i.test(message) && /token|otp|code/i.test(message)) return "That code is wrong or expired. Ask for a new one.";
    if (/rate limit|too many|security purposes/i.test(message)) return "Too many codes asked for. Wait a minute, then try again.";
    return message;
  }

  async function save(data) {
    const session = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: data.expires_at ? data.expires_at * 1000 : Date.now() + (data.expires_in ?? 3600) * 1000,
      userId: data.user?.id ?? null,
      email: data.user?.email ?? null,
    };
    await ext.storage.local.set({ [KEY]: session });
    return session;
  }

  async function sendCode(email) {
    try {
      await call("/auth/v1/otp", { body: { email, create_user: true } });
    } catch (error) {
      throw new Error(friendly(error));
    }
  }

  async function verifyCode(email, code) {
    try {
      const data = await call("/auth/v1/verify", { body: { type: "email", email, token: code } });
      return await save(data);
    } catch (error) {
      throw new Error(friendly(error));
    }
  }

  async function stored() {
    const { [KEY]: session } = await ext.storage.local.get(KEY);
    return session?.refreshToken ? session : null;
  }

  async function refresh(session) {
    try {
      const data = await call("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: session.refreshToken } });
      return await save({ ...data, user: data.user ?? { id: session.userId, email: session.email } });
    } catch (error) {
      if (error.status === 400 || error.status === 401 || error.status === 403) {
        await ext.storage.local.remove(KEY);
        return null;
      }
      throw error;
    }
  }

  async function session() {
    if (!configured()) return null;
    const current = await stored();
    if (!current) return null;
    if (current.expiresAt - Date.now() > 60_000) return current;
    refreshing ??= refresh(current).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function signOut() {
    const current = await stored();
    await ext.storage.local.remove(KEY);
    if (current && configured()) await call("/auth/v1/logout", { token: current.accessToken }).catch(() => null);
  }

  async function request(path, options = {}) {
    const current = await session();
    if (!current) throw new Error("Not signed in.");
    return call(path, { ...options, token: current.accessToken });
  }

  return { configured, sendCode, verifyCode, session, signOut, request };
})();
