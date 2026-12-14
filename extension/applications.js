const api = globalThis.browser ?? globalThis.chrome;

const rows = document.getElementById("rows");
const table = document.getElementById("table");
const empty = document.getElementById("empty");

const FALLBACK_COLOR = "#e8e1ea";

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function render({ applications, profiles }) {
  const list = (Array.isArray(applications) ? applications : [])
    .slice()
    .sort((a, b) => String(b.lastFilledAt).localeCompare(String(a.lastFilledAt)));
  const byId = new Map((Array.isArray(profiles) ? profiles : []).map((profile) => [profile.id, profile]));

  empty.hidden = list.length > 0;
  table.hidden = list.length === 0;

  rows.replaceChildren(
    ...list.map((item) => {
      const profile = byId.get(item.profileId);
      const href = safeUrl(item.url);
      const company = item.company || "Unknown company";
      const pill = el("span", { class: "pill", text: profile?.name ?? item.profileName ?? "—" });
      pill.style.background = profile?.color ?? FALLBACK_COLOR;
      return el("tr", {}, [
        el("td", {}, [href ? el("a", { href, target: "_blank", rel: "noopener", text: company }) : company]),
        el("td", { text: item.role || "" }),
        el("td", {}, [pill]),
        el("td", { class: "date", text: formatDate(item.lastFilledAt) }),
      ]);
    }),
  );
}

async function load() {
  render(await api.storage.local.get(["applications", "profiles"]));
}

api.storage.onChanged?.addListener((changes, area) => {
  if (area === "local" && (changes.applications || changes.profiles)) load();
});

load();
