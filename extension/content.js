const api = globalThis.browser ?? globalThis.chrome;

const JOB_HOSTS = [
  "greenhouse.io",
  "lever.co",
  "myworkdayjobs.com",
  "myworkdaysite.com",
  "workday.com",
  "ashbyhq.com",
  "smartrecruiters.com",
  "workable.com",
  "jobvite.com",
  "icims.com",
  "bamboohr.com",
  "rippling.com",
  "breezy.hr",
  "recruitee.com",
  "teamtailor.com",
  "personio.com",
  "personio.de",
  "applytojob.com",
  "jazzhr.com",
  "successfactors.com",
  "taleo.net",
  "wellfound.com",
];

const FIELD_SELECTOR = [
  "input:not([type=hidden]):not([type=password]):not([type=submit]):not([type=button])",
  ":not([type=reset]):not([type=image]):not([type=checkbox]):not([type=range]):not([type=color])",
].join("") + ", textarea, select";

const MENU_SELECTOR = "button[aria-haspopup=listbox], button[role=combobox]";
const MENU_KEYS = new Set([
  "custom",
  "history",
  "languages",
  "country",
  "state",
  "city",
  "school",
  "degree",
  "major",
  "graduationYear",
  "yearsExperience",
  "salaryExpectation",
  "startDate",
  "pronouns",
  "workAuthorized",
  "needsSponsorship",
  "willingToRelocate",
  "gender",
  "ethnicity",
  "veteranStatus",
  "disabilityStatus",
]);

const AUTOCOMPLETE = {
  "given-name": "firstName",
  "additional-name": "middleName",
  "family-name": "lastName",
  name: "fullName",
  nickname: "preferredName",
  email: "email",
  tel: "phone",
  "tel-national": "phone",
  "street-address": "address",
  "address-line1": "address",
  "address-level2": "city",
  "address-level1": "state",
  "postal-code": "postalCode",
  country: "country",
  "country-name": "country",
  organization: "currentCompany",
  "organization-title": "currentTitle",
  url: "website",
};

const RULES = [
  ["middleName", /\bmiddle ?(name|initial)s?\b|\bmname\b|^middle$/],
  ["firstName", /\b(first|given) ?name\b|\bfname\b|^first$/],
  ["lastName", /\b(last|family) ?name\b|\bsurname\b|\blname\b|^last$/],
  ["preferredName", /\bpreferred (first )?name\b|\bnickname\b/],
  ["fullName", /^(full |legal |your )?name$|\bfull name\b|\blegal name\b/],
  ["email", /\be ?mail\b/],
  ["phone", /\bphone\b|\bmobile\b|\bcell\b|\btelephone\b/, /\b(type|extension|ext|country code|device)\b/],
  ["pronouns", /\bpronouns?\b/],
  ["linkedin", /\blinked ?in\b/],
  ["github", /\bgit ?hub\b/],
  ["portfolio", /\bportfolio\b/],
  ["website", /\bwebsite\b|\bpersonal (site|url)\b|\bblog\b|^url$|\bother (url|link)\b/],
  ["needsSponsorship", /\bsponsor/],
  [
    "workAuthorized",
    /\bauthori[sz](ed|ation)\b.*\bwork\b|\bwork\b.*\bauthori[sz]|\beligible to work\b|\bright to work\b|\blegally (able|permitted|allowed)\b/,
  ],
  ["willingToRelocate", /\breloca/],
  ["disabilityStatus", /\bdisabilit/],
  ["veteranStatus", /\bveteran\b|\bmilitary\b/],
  ["ethnicity", /\brace\b|\bethnic|\bhispanic\b|\blatin[oax]\b/],
  ["gender", /\bgender\b|\bsex\b/],
  ["coverLetter", /\bcover ?letter\b/],
  ["salaryExpectation", /\bsalary\b|\bcompensation\b|\bdesired pay\b|\bpay expectation/],
  [
    "startDate",
    /\bstart date\b|\bnotice period\b|\bwhen can you start\b|\bavailable to start\b|\bearliest start\b/,
    /\b(month|year|mm|yyyy)\b/,
  ],
  ["yearsExperience", /\byears? of (\w+ )?experience\b|\bhow many years\b/],
  ["major", /\bmajor\b|\bfield of study\b|\bdiscipline\b|\bconcentration\b/],
  ["degree", /\bdegree\b/],
  ["graduationYear", /\bgraduat/],
  ["school", /\bschool\b|\buniversity\b|\bcollege\b|\binstitution\b/],
  ["address", /\bstreet\b|\baddress( line)? ?1?\b/, /\be ?mail\b|\bweb\b/],
  ["city", /\bcity\b|\btown\b/],
  ["postalCode", /\bzip\b|\bpostal\b|\bpostcode\b/],
  ["state", /\bstate\b|\bprovince\b/],
  ["country", /\bcountry\b/, /\b(code|phone)\b/],
  ["location", /\blocation\b|\bwhere are you (based|located)\b|\bcurrently (based|located)\b/],
  ["currentCompany", /\bcurrent (company|employer)\b|\bcompany( name)?$|^employer$|\bmost recent (company|employer)\b|\borgani[sz]ation$/],
  ["currentTitle", /\bcurrent (job )?(title|role|position)\b|\bjob title\b|^title$/],
];

const TEXTAREA_KEYS = new Set(["coverLetter", "address", "custom", "languages"]);

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const LEVELS = {
  native: { label: "Native or bilingual", words: ["native", "bilingual", "mother tongue", "first language"] },
  fluent: { label: "Fluent", words: ["fluent", "full professional", "proficient", "expert", "c2", "c1", "advanced"] },
  professional: {
    label: "Professional working",
    words: ["professional working", "upper intermediate", "b2", "professional", "advanced"],
  },
  conversational: { label: "Conversational", words: ["conversational", "limited working", "intermediate", "b1"] },
  basic: { label: "Basic", words: ["basic", "elementary", "beginner", "novice", "a2", "a1"] },
};

const DEGREE_GROUPS = [
  /\bhigh school\b|\bged\b|\bsecondary\b/,
  /\bassociate/,
  /\bbachelor|\bb ?(s|a|sc|eng|tech|com|ba)\b/,
  /\bmaster|\bm ?(s|a|sc|eng|ba)\b/,
  /\bph ?d\b|\bdoctor|\bd ?phil\b/,
];
const PLAIN_DEGREE = /^(high school|associate'?s?|bachelor'?s?|master'?s?|doctorate|doctoral)( (degree|diploma))?$/;

const STRONG_LEVELS = new Set(["native", "fluent", "professional"]);
const HEADING_SELECTOR = "h1, h2, h3, h4, h5, h6, legend, [role=heading]";
const HISTORY_ATTR = /\bwork ?experience\b|\bemployment\b|\bwork ?history\b|\bexperience\b/;
const HISTORY_HEADING =
  /\b(work ?experience|work history|employment( history)?|experience|previous (jobs?|roles?|positions?|employers?))\b/;
const LANGUAGE_ATTR = /\blanguages?\b/;
const LANGUAGE_HEADING = /\blanguages?\b/;
const OTHER_SECTION = /\beducation\b|\bschool\b|\bdegrees?\b|\breferences?\b/;

const processed = new WeakSet();
const ours = new WeakMap();
const answers = new Map();
const menuChoices = new WeakMap();

function answerKey(el, group) {
  return group ? group[0] : el;
}

function answerValue(el, group) {
  return el.type === "checkbox" ? el.checked : currentDisplay(el, group);
}

function rememberAnswer(el, group) {
  if (el.type === "file") return;
  answers.set(answerKey(el, group), { el, group, value: answerValue(el, group), changed: false });
}

function recheckAnswer(entry) {
  if (entry.el.isConnected) entry.changed = answerValue(entry.el, entry.group) !== entry.value;
}

function noticeEdit(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const key =
    target.type === "radio" && target.name
      ? document.querySelector(`input[type=radio][name="${CSS.escape(target.name)}"]`)
      : target;
  const entry = answers.get(key);
  if (entry) recheckAnswer(entry);
}

document.addEventListener("input", noticeEdit, true);
document.addEventListener("change", noticeEdit, true);

function answerReview() {
  if (!answers.size) return null;
  let changed = 0;
  for (const entry of answers.values()) {
    recheckAnswer(entry);
    if (entry.changed) changed += 1;
  }
  return { kept: answers.size - changed, changed, reviewedAt: new Date().toISOString() };
}

function normalize(text) {
  return String(text ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/\brequired\b/g, " ")
    .replace(/[^a-z0-9'?]+/g, " ")
    .trim();
}

function isJobSite() {
  const host = location.hostname;
  return JOB_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isVisible(el) {
  if (el.type === "file" || el.type === "radio") return true;
  if (el.getClientRects().length === 0) return false;
  return getComputedStyle(el).visibility !== "hidden";
}

const TRAP_HINT = /honey ?pot|hp[-_]?(field|input)|bot[-_]?(field|check)|\bgotcha\b|\btrap\b/;
const TRAP_TEXT = /leave (this )?(field |box )?(blank|empty)|do ?n.?t (fill|type|change)|if you are (a )?human|for robots/;

function hiddenFromPeople(el) {
  if (el.closest("[aria-hidden=true], [inert]")) return true;
  if (el.tabIndex < 0) return true;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return true;
  if (rect.right <= 0 || rect.bottom + scrollY <= 0) return true;
  let node = el;
  for (let depth = 0; node && depth < 6; depth += 1, node = node.parentElement) {
    if (Number(getComputedStyle(node).opacity) < 0.05) return true;
  }
  return false;
}

function looksLikeTrap(el, info) {
  if (el.tagName === "SELECT" || el.type === "file" || el.type === "radio") return false;
  const hint = `${el.name} ${el.id} ${el.className}`.toLowerCase();
  if (TRAP_HINT.test(hint) || TRAP_TEXT.test(info.raw.toLowerCase())) return true;
  if (isPicker(el) || isMenu(el)) return Boolean(el.closest("[aria-hidden=true], [inert]"));
  return hiddenFromPeople(el);
}

function textWithoutOptions(node) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll("select, option, datalist, script, style").forEach((child) => child.remove());
  return clone.textContent.replace(/\s+/g, " ").trim();
}

function contextText(el, members) {
  let best = "";
  let node = el.parentElement;
  for (let depth = 0; node && depth < 6; depth += 1, node = node.parentElement) {
    const fields = node.querySelectorAll(FIELD_SELECTOR);
    if (![...fields].every((field) => members.includes(field))) break;
    const text = textWithoutOptions(node);
    if (text) best = text;
  }
  return best.slice(0, 300);
}

function idsText(ids) {
  return (ids ?? "")
    .split(/\s+/)
    .map((id) => id && document.getElementById(id)?.textContent)
    .filter(Boolean)
    .join(" ");
}

function describe(el, group) {
  const human = [];
  if (isMenu(el)) {
    const shown = cleanText(el.textContent, 300);
    const ownLabel = cleanText(el.getAttribute("aria-label") ?? "", 300);
    for (const label of el.labels ?? []) human.push(label.textContent);
    human.push(
      (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter((id) => id && id !== el.id)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" "),
      shown ? ownLabel.replace(shown, " ") : ownLabel,
    );
    if (!human.some((text) => normalize(text))) human.push(menuContext(el));
  } else if (group) {
    human.push(el.closest("fieldset")?.querySelector("legend")?.textContent ?? "");
    const radiogroup = el.closest("[role=radiogroup]");
    human.push(radiogroup?.getAttribute("aria-label") ?? "", idsText(radiogroup?.getAttribute("aria-labelledby")));
    if (!human.some((text) => text.trim())) human.push(contextText(el, group));
  } else {
    for (const label of el.labels ?? []) human.push(label.textContent);
    human.push(
      idsText(el.getAttribute("aria-labelledby")),
      el.getAttribute("aria-label") ?? "",
      el.getAttribute("placeholder") ?? "",
      el.getAttribute("title") ?? "",
    );
    if (!human.some((text) => text.trim())) human.push(contextText(el, [el]));
  }
  const attrs = [el.name, el.id, el.getAttribute("data-automation-id"), el.getAttribute("data-qa")];
  const raw = human.join(" ");
  const segments = [...human, ...attrs].map(normalize).filter(Boolean);
  return { raw, segments, joined: segments.join(" | ") };
}

function ruleKey(segments) {
  for (const segment of segments) {
    for (const [key, include, exclude] of RULES) {
      if (include.test(segment) && !exclude?.test(segment)) return key;
    }
  }
  return null;
}

function nearestHeading(el, headings) {
  let text = "";
  for (const heading of headings) {
    const position = heading.compareDocumentPosition(el);
    if (position & Node.DOCUMENT_POSITION_CONTAINED_BY) continue;
    if (!(position & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    text = heading.textContent;
  }
  return normalize(text).slice(0, 80);
}

function sectionOf(el, headings) {
  const attrs = normalize([el.id, el.name, el.getAttribute("data-automation-id")].join(" "));
  if (LANGUAGE_ATTR.test(attrs)) return "languages";
  if (HISTORY_ATTR.test(attrs)) return "history";
  const heading = nearestHeading(el, headings);
  if (OTHER_SECTION.test(heading)) return null;
  if (LANGUAGE_HEADING.test(heading)) return "languages";
  if (HISTORY_HEADING.test(heading)) return "history";
  return null;
}

function datePart(el, text) {
  if (el.type === "month") return "ym";
  if (el.type === "date") return "ymd";
  if (el.tagName === "SELECT") {
    const texts = [...el.options].map((option) => normalize(option.text));
    if (texts.some((option) => option.startsWith("jan")) && texts.some((option) => option.startsWith("dec"))) return "month";
    if (texts.some((option) => /^(19|20)\d\d$/.test(option))) return "year";
  }
  if (/\bmonth\b|\bmm\b/.test(text)) return "month";
  if (/\byear\b|\byyyy\b|\byy\b/.test(text)) return "year";
  return "full";
}

function historyRole(el, info) {
  const text = info.joined;
  if (el.type === "checkbox") {
    return /\bcurrent(ly)?\b|\bpresent\b|\bstill\b/.test(text) ? { role: "current", part: "" } : null;
  }
  if (/\bcurrent (company|employer|title|job title|role|position)\b/.test(text)) return null;
  if (/\bdescription\b|\bresponsibilit|\bduties\b|\bsummary\b|\baccomplishments?\b|\bachievements?\b/.test(text)) {
    return { role: "description", part: "" };
  }
  if (el.tagName === "TEXTAREA" || info.raw.length > 60) return null;
  const date = /\b(start|from|begin)/.test(text) ? "start" : /\b(end|to|until|finish)\b/.test(text) ? "end" : null;
  if (date) return { role: date, part: datePart(el, text) };
  if (/\bcompany\b|\bemployer\b|\borgani[sz]ation\b/.test(text)) return { role: "company", part: "" };
  if (/\btitle\b|\bposition\b|\brole\b/.test(text)) return { role: "title", part: "" };
  if (/\blocation\b|\bcity\b/.test(text)) return { role: "location", part: "" };
  return null;
}

function languageRole(el, info) {
  const text = info.joined;
  if (/\bprogramming\b|\bcoding\b/.test(text)) return null;
  if (el.type === "checkbox") {
    if (/\bnative\b/.test(text)) return { role: "native", part: "" };
    return /\bfluent\b/.test(text) ? { role: "fluent", part: "" } : null;
  }
  const skill = text.match(/\b(reading|writing|speaking|spoken|written|comprehension|listening|overall)\b/)?.[1];
  if (skill || /\bproficien|\bfluen|\blevel\b/.test(text)) return { role: "level", part: skill ?? "" };
  if (/\blanguages?\b/.test(text)) return { role: "language", part: "" };
  return null;
}

function assignBlocks(entries) {
  for (const entry of entries) {
    let node = entry.el;
    while (node.parentElement && node.parentElement !== document.body) {
      const parent = node.parentElement;
      const clash = entries.some(
        (other) => other !== entry && other.role === entry.role && other.part === entry.part && parent.contains(other.el),
      );
      if (clash) break;
      node = parent;
    }
    entry.block = node;
  }
  const nodes = [...new Set(entries.map((entry) => entry.block))];
  const smallest = nodes
    .filter((node) => !nodes.some((other) => other !== node && node.contains(other)))
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  for (const entry of entries) {
    let block = smallest.find((node) => node.contains(entry.el));
    if (!block) {
      const before = smallest.filter((node) => node.compareDocumentPosition(entry.el) & Node.DOCUMENT_POSITION_FOLLOWING);
      block = before.at(-1) ?? smallest[0];
    }
    entry.index = smallest.indexOf(block);
  }
  return entries;
}

function buildPlan(profile) {
  const plan = new Map();
  const wanted = {
    history: (profile.experience ?? []).length > 0,
    languages: (profile.languages ?? []).length > 0,
  };
  if (!wanted.history && !wanted.languages) return plan;
  const headings = [...document.querySelectorAll(HEADING_SELECTOR)];
  const entries = { history: [], languages: [] };
  for (const el of document.querySelectorAll(`${FIELD_SELECTOR}, ${MENU_SELECTOR}, input[type=checkbox]`)) {
    if (el.type === "radio" || el.type === "file" || el.disabled || !isVisible(el) || isMenuShadow(el)) continue;
    const section = sectionOf(el, headings);
    if (!section || !wanted[section]) continue;
    const info = describe(el, null);
    const role = section === "history" ? historyRole(el, info) : languageRole(el, info);
    if (role) entries[section].push({ el, section, info, ...role });
  }
  for (const list of Object.values(entries)) {
    for (const entry of assignBlocks(list)) plan.set(entry.el, entry);
  }
  return plan;
}

function choicesOf(el, group) {
  if (group) return group.map((radio) => ({ text: radioLabel(radio), value: radio.value }));
  if (el.tagName === "SELECT") return [...el.options].map((option) => ({ text: option.text, value: option.value }));
  return menuChoices.get(el) ?? null;
}

function pickLevel(choices, level) {
  const usable = choices.filter((choice) => !/\bnon\b|\bnot\b|^no\b/.test(normalize(choice.text)));
  for (const word of LEVELS[level]?.words ?? []) {
    const pattern = new RegExp(`\\b${word}\\b`);
    const hit = usable.find((choice) => pattern.test(normalize(choice.text)));
    if (hit) return hit;
  }
  return null;
}

function levelValue(el, group, level) {
  if (!level) return null;
  const choices = choicesOf(el, group);
  if (choices) return pickLevel(choices, level)?.text ?? null;
  return LEVELS[level].label;
}

function monthChoice(el, month) {
  const number = Number(month);
  if (!number) return "";
  const choices = choicesOf(el, null);
  if (!choices) return month;
  const hit =
    pickOption(choices, MONTH_NAMES[number - 1]) ??
    choices.find((choice) => Number(normalize(choice.text)) === number || Number(choice.value) === number);
  return hit?.text ?? "";
}

function languageList(languages) {
  return languages
    .filter((item) => item.language)
    .map((item) => (item.level ? `${item.language} (${LEVELS[item.level].label})` : item.language))
    .join(", ");
}

function plannedValue(el, entry, profile) {
  if (entry.section === "languages") {
    const languages = profile.languages ?? [];
    const item = languages[entry.index];
    if (entry.role === "language") {
      const plural = /\blanguages\b|\bwhat language|\bwhich language/.test(entry.info.joined);
      if (el.tagName !== "SELECT" && !isMenu(el) && (plural || el.tagName === "TEXTAREA")) return languageList(languages);
      return item?.language ?? null;
    }
    if (entry.role === "level") return item ? levelValue(el, null, item.level) : null;
    return null;
  }
  const job = (profile.experience ?? [])[entry.index];
  if (!job) return null;
  if (entry.role === "title") return job.title;
  if (entry.role === "company") return job.company;
  if (entry.role === "location") return job.location;
  if (entry.role === "description") return job.description;
  if (entry.role === "end" && job.current) return "";
  const month = job[`${entry.role}Month`] ?? "";
  const year = job[`${entry.role}Year`] ?? "";
  if (entry.part === "month") return monthChoice(el, month);
  if (entry.part === "year") return year;
  if (!year) return "";
  if (entry.part === "ym") return `${year}-${month || "01"}`;
  if (entry.part === "ymd") return `${year}-${month || "01"}-01`;
  return month ? `${month}/${year}` : year;
}

function checkboxWanted(entry, profile) {
  if (entry.section === "history") {
    const job = (profile.experience ?? [])[entry.index];
    return job ? Boolean(job.current) : null;
  }
  const item = (profile.languages ?? [])[entry.index];
  if (!item?.level) return null;
  if (entry.role === "native") return item.level === "native";
  return item.level === "native" || item.level === "fluent";
}

function isYesNo(el, group) {
  return Boolean(choicesOf(el, group)?.some((choice) => /^yes\b/.test(normalize(choice.text))));
}

function languageAnswer(el, group, info, profile) {
  const languages = (profile.languages ?? []).filter((item) => item.language);
  if (!languages.length) return null;
  const text = info.joined;
  if (/\bprogramming\b|\bcoding\b|\bframeworks?\b/.test(text)) return null;
  const named = languages.find((item) => {
    const name = normalize(item.language).replace(/[?']/g, "");
    return name && new RegExp(`\\b${name}\\b`).test(text);
  });
  if (named) {
    if (!/\bspeak|\bfluen|\bproficien|\blevel\b|\bknowledge\b|\bnative\b|\bbilingual\b|\bcommunicat|\bread\b|\bwrite\b|\bwritten\b/.test(text)) {
      return null;
    }
    if (isYesNo(el, group)) {
      if (/\bnative\b|\bfirst language\b|\bmother tongue\b/.test(text)) {
        return named.level ? (named.level === "native" ? "Yes" : "No") : null;
      }
      if (/\bfluen|\bproficien|\bbilingual\b|\bprofessional\b/.test(text)) {
        return named.level ? (STRONG_LEVELS.has(named.level) ? "Yes" : "No") : null;
      }
      return "Yes";
    }
    return levelValue(el, group, named.level);
  }
  if (!/\blanguages\b|\bwhat language|\bwhich language|\blanguages? (do )?you speak\b/.test(text)) return null;
  const choices = choicesOf(el, group);
  if (choices) {
    for (const item of languages) {
      const hit = pickOption(choices, item.language);
      if (hit) return hit.text;
    }
    return null;
  }
  return languageList(languages);
}

const ADD_TEXT = /^\+? ?add( another| more| new)?( work experience| experience| job| position| employment| employer)?$/;

function findHistoryAddButton() {
  const headings = [...document.querySelectorAll(HEADING_SELECTOR)];
  for (const button of document.querySelectorAll("button, [role=button]")) {
    if (button.disabled || button.getClientRects().length === 0) continue;
    if (!ADD_TEXT.test(normalize(button.textContent))) continue;
    const label = normalize(button.getAttribute("aria-label") ?? "");
    const heading = nearestHeading(button, headings);
    if (OTHER_SECTION.test(label) || (!label && OTHER_SECTION.test(heading))) continue;
    if (HISTORY_HEADING.test(label) || HISTORY_HEADING.test(heading)) return button;
  }
  return null;
}

function historyBlockCount(profile) {
  const indexes = [...buildPlan(profile).values()]
    .filter((entry) => entry.section === "history")
    .map((entry) => entry.index);
  return new Set(indexes).size;
}

async function addMissingJobs(profile) {
  const jobs = (profile.experience ?? []).length;
  let count = historyBlockCount(profile);
  for (let attempt = 0; attempt < Math.min(jobs, 10) && count < jobs; attempt += 1) {
    const button = findHistoryAddButton();
    if (!button) return;
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 600));
    const next = historyBlockCount(profile);
    if (next <= count) return;
    count = next;
  }
}

function valueFor(key, fields, blank = []) {
  if (key === "fullName") {
    const middle = blank.includes("middleName") ? "" : fields.middleName;
    return [fields.firstName, middle, fields.lastName].filter(Boolean).join(" ");
  }
  if (key === "location") return [fields.city, fields.state, fields.country].filter(Boolean).join(", ");
  return fields[key] ?? "";
}

function resolve(el, info, profile, plan, group) {
  if (el.type === "file") {
    if (!profile.resume) return null;
    if (/\bcover ?letter\b/.test(info.joined)) return null;
    if (/\bresume\b|\bcv\b|\bcurriculum\b/.test(info.joined)) return { key: "resume", value: profile.resume };
    return null;
  }

  for (const item of profile.custom ?? []) {
    const match = normalize(item.match);
    if (match && item.answer && info.joined.includes(match)) return { key: "custom", value: item.answer };
  }

  const entry = plan?.get(el);
  if (entry && el.type !== "checkbox") {
    const value = plannedValue(el, entry, profile);
    if (value === null) return null;
    if (entry.section === "languages") return { key: "languages", value };
    return { key: entry.role === "description" ? "jobDescription" : "history", value };
  }

  const spoken = languageAnswer(el, group, info, profile);
  if (spoken) return { key: "languages", value: spoken };

  const autocomplete = (el.getAttribute("autocomplete") ?? "").trim().split(/\s+/).pop();
  let key = AUTOCOMPLETE[autocomplete] ?? ruleKey(info.segments);
  if (!key && el.type === "email") key = "email";
  if (!key && el.type === "tel") key = "phone";
  if (!key) return null;
  if (el.tagName === "TEXTAREA" && !TEXTAREA_KEYS.has(key)) return null;
  const blank = Array.isArray(profile.blank) ? profile.blank : [];
  if (blank.includes(key)) return { key, value: "", blank: true };
  return { key, value: valueFor(key, profile.fields, blank) };
}

function setValue(el, value) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
}

function pickOption(options, value) {
  const wanted = normalize(value);
  if (!wanted) return null;
  const textOf = (option) => normalize(option.text) || normalize(option.value);
  const candidates = options.filter((option) => {
    const text = textOf(option);
    return text && !/^(select|choose|please select)\b/.test(text);
  });
  return (
    candidates.find((option) => textOf(option) === wanted || normalize(option.value) === wanted) ??
    candidates.find((option) => textOf(option).startsWith(`${wanted} `)) ??
    candidates.find((option) => textOf(option).startsWith(wanted)) ??
    candidates.find((option) => wanted.length >= 3 && textOf(option).includes(wanted)) ??
    candidates.find((option) => textOf(option).length >= 3 && wanted.includes(textOf(option))) ??
    null
  );
}

const PLACEHOLDER_TEXT = /^(select|choose|please select|search|start typing|type to search|no options)\b|^-+$/i;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check, timeout) {
  const end = Date.now() + timeout;
  for (;;) {
    const result = check();
    if (result) return result;
    if (Date.now() > end) return null;
    await sleep(60);
  }
}

function isShown(node) {
  return node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
}

function isPicker(el) {
  if (el.tagName !== "INPUT" || ["radio", "file", "checkbox"].includes(el.type)) return false;
  const autocomplete = el.getAttribute("aria-autocomplete");
  return el.getAttribute("role") === "combobox" || autocomplete === "list" || autocomplete === "both";
}

function pickerBox(el) {
  let best = null;
  let node = el.parentElement;
  for (let depth = 0; node && node !== document.body && depth < 3; depth += 1, node = node.parentElement) {
    const fields = [...node.querySelectorAll(FIELD_SELECTOR)];
    if (!fields.every((field) => field === el) || node.querySelector("label, legend, h1, h2, h3, h4, h5, h6")) break;
    best = node;
  }
  return best;
}

function pickerDisplay(el) {
  const box = pickerBox(el);
  if (!box) return el.value.trim();
  const clone = box.cloneNode(true);
  clone
    .querySelectorAll(
      'input, select, textarea, script, style, [hidden], [aria-hidden="true"], [aria-live], [role=listbox], [role=option], [role=status], [class*="placeholder" i], [class*="menu" i], [class*="a11y" i], [class*="sr-only" i], [class*="visually-hidden" i]',
    )
    .forEach((node) => node.remove());
  const text = clone.textContent.replace(/\s+/g, " ").trim();
  if (text && !PLACEHOLDER_TEXT.test(text)) return text;
  return el.value.trim();
}

function press(node) {
  const options = { bubbles: true, cancelable: true, view: window, button: 0 };
  const Pointer = window.PointerEvent ?? MouseEvent;
  node.dispatchEvent(new Pointer("pointerdown", options));
  node.dispatchEvent(new MouseEvent("mousedown", options));
  node.dispatchEvent(new Pointer("pointerup", options));
  node.dispatchEvent(new MouseEvent("mouseup", options));
  node.dispatchEvent(new MouseEvent("click", options));
}

function focusOn(el) {
  el.focus();
  if (document.hasFocus()) return;
  el.dispatchEvent(new FocusEvent("focus"));
  el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
}

function leave(el) {
  const wasActive = document.activeElement === el;
  el.blur();
  if (document.hasFocus() && wasActive) return;
  el.dispatchEvent(new FocusEvent("blur"));
  el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
}

function typeInto(el, text) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, text);
  el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
}

function pressKey(el, name) {
  const options = { key: name, code: name, bubbles: true, cancelable: true };
  el.dispatchEvent(new KeyboardEvent("keydown", options));
  el.dispatchEvent(new KeyboardEvent("keyup", options));
}

function openLists(el) {
  const ids = `${el.getAttribute("aria-controls") ?? ""} ${el.getAttribute("aria-owns") ?? ""}`.split(/\s+/).filter(Boolean);
  const named = ids.map((id) => document.getElementById(id)).filter((node) => node && isShown(node));
  return named.length ? named : [...document.querySelectorAll("[role=listbox]")].filter(isShown);
}

function listOptions(el) {
  const lists = openLists(el);
  let options = lists.flatMap((list) => [...list.querySelectorAll("[role=option]")]);
  if (!options.length) options = [...document.querySelectorAll('[id*="-option-"]')];
  return options.filter((option) => isShown(option) && option.getAttribute("aria-disabled") !== "true");
}

async function showOptions(el, query) {
  focusOn(el);
  typeInto(el, query);
  if (!query) pressKey(el, "ArrowDown");
  await sleep(120);
  const options = await waitFor(() => {
    const found = listOptions(el);
    return found.length ? found : null;
  }, 1500);
  if (options) return options;
  return openLists(el).length || el.getAttribute("aria-expanded") === "true" ? [] : null;
}

function optionChoices(options) {
  return options.map((node) => ({ text: node.textContent.replace(/\s+/g, " ").trim(), value: node.textContent.trim(), node }));
}

function showsChoice(el, text) {
  const shown = pickerDisplay(el);
  return shown && pickOption([{ text: shown, value: shown }], text) ? shown : null;
}

async function fillPicker(el, value, correct) {
  const current = pickerDisplay(el);
  const owned = Boolean(current) && ours.get(el) !== current;
  if (owned && !correct) return "skip";
  if (current && pickOption([{ text: current, value: current }], value)) return "same";

  const firstWord = value.split(/[\s,]+/)[0];
  for (const query of [...new Set([value, firstWord, ""])]) {
    const options = await showOptions(el, query);
    if (options === null) {
      if (query !== value) break;
      leave(el);
      await sleep(80);
      if (el.value.trim() && fits(el)) {
        ours.set(el, pickerDisplay(el));
        return owned ? "corrected" : "filled";
      }
      return owned ? "skip" : "miss";
    }
    const choice = pickOption(optionChoices(options), value);
    if (!choice) continue;
    press(choice.node);
    const shown = (await waitFor(() => showsChoice(el, choice.text), 800)) ?? (pickerBox(el) ? null : choice.text);
    if (shown) {
      leave(el);
      ours.set(el, shown);
      return owned ? "corrected" : "filled";
    }
  }
  if (el.value) typeInto(el, "");
  pressKey(el, "Escape");
  leave(el);
  return owned ? "skip" : "miss";
}

function isMenu(el) {
  return el.matches(MENU_SELECTOR);
}

function isMenuShadow(el) {
  if (el.tagName !== "INPUT" || el.type !== "text" || !el.previousElementSibling?.matches(MENU_SELECTOR)) return false;
  return hiddenFromPeople(el) || !(el.labels?.length || el.getAttribute("aria-label") || el.placeholder);
}

function menuContext(el) {
  let best = "";
  let node = el.parentElement;
  for (let depth = 0; node && depth < 6; depth += 1, node = node.parentElement) {
    const others = [...node.querySelectorAll(`${FIELD_SELECTOR}, ${MENU_SELECTOR}`)];
    if (!others.every((other) => other === el || isMenuShadow(other))) break;
    const clone = node.cloneNode(true);
    clone.querySelectorAll(`${MENU_SELECTOR}, [role=listbox], script, style`).forEach((child) => child.remove());
    const text = cleanText(clone.textContent, 300);
    if (text) best = text;
  }
  return best;
}

function menuDisplay(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll("[aria-hidden=true], script, style").forEach((node) => node.remove());
  const text = clone.textContent.replace(/\s+/g, " ").trim();
  return PLACEHOLDER_TEXT.test(text) ? "" : text;
}

function shownLists() {
  return [...document.querySelectorAll("[role=listbox]")].filter(isShown);
}

function menuOptions(el, before) {
  const named = (el.getAttribute("aria-controls") ?? "")
    .split(/\s+/)
    .map((id) => id && document.getElementById(id))
    .filter((node) => node && isShown(node));
  const lists = named.length ? named : shownLists().filter((list) => !before.has(list));
  return lists
    .flatMap((list) => [...list.querySelectorAll("[role=option]")])
    .filter((option) => isShown(option) && option.getAttribute("aria-disabled") !== "true");
}

async function closeMenu(el, before) {
  const isOpen = () => el.getAttribute("aria-expanded") === "true" || menuOptions(el, before).length > 0;
  if (!isOpen()) return;
  press(el);
  await sleep(120);
  if (isOpen()) pressKey(el, "Escape");
}

function pickDegree(choices, value) {
  const group = DEGREE_GROUPS.find((pattern) => pattern.test(normalize(value)));
  if (!group) return null;
  const hits = choices.filter((choice) => group.test(normalize(choice.text)));
  return hits.length === 1 ? hits[0] : hits.find((choice) => PLAIN_DEGREE.test(normalize(choice.text))) ?? null;
}

function pickFromMenu(el, choices, key, decide) {
  const known = menuChoices.get(el);
  menuChoices.set(el, choices.map(({ text, value }) => ({ text, value })));
  const value = decide();
  if (known) menuChoices.set(el, known);
  else menuChoices.delete(el);
  if (!value) return null;
  return pickOption(choices, value) ?? (key === "degree" ? pickDegree(choices, value) : null);
}

function menuScroller(option) {
  let node = option.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.scrollHeight > node.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
    node = node.parentElement;
  }
  return null;
}

function scrollMenu(scroller, top) {
  scroller.scrollTop = top;
  scroller.dispatchEvent(new Event("scroll"));
}

async function readMenu(el, before, key, decide) {
  const seen = new Map();
  const exact = normalize(decide());
  const end = Date.now() + 10000;
  let choices = [];
  let finished = false;
  while (Date.now() < end) {
    const options = menuOptions(el, before);
    if (!options.length) break;
    const scroller = menuScroller(options[0]);
    const count = seen.size;
    for (const choice of optionChoices(options)) {
      if (!seen.has(choice.text)) seen.set(choice.text, { ...choice, top: scroller?.scrollTop ?? 0 });
    }
    choices = [...seen.values()];
    const total = Number(options[0].getAttribute("aria-setsize"));
    if (!scroller || choices.some((choice) => normalize(choice.text) === exact) || (total > 0 && seen.size >= total)) {
      finished = true;
      break;
    }

    const limit = scroller.scrollHeight - scroller.clientHeight;
    const last = options.at(-1).getBoundingClientRect().bottom - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const next = Math.min(limit, Math.max(last - 40, scroller.scrollTop + scroller.clientHeight / 2));
    const atEnd = scroller.scrollTop >= limit - 2;
    if (atEnd && seen.size === count) {
      finished = true;
      break;
    }
    scrollMenu(scroller, atEnd ? limit : next);
    await waitFor(
      () => optionChoices(menuOptions(el, before)).some((choice) => !seen.has(choice.text)),
      next >= limit - 2 ? 900 : 300,
    );
  }
  return { choices, choice: finished ? pickFromMenu(el, choices, key, decide) : null };
}

async function reachOption(el, before, choice) {
  const find = () => optionChoices(menuOptions(el, before)).find((item) => item.text === choice.text)?.node;
  const shown = find();
  if (shown) return shown;
  const any = menuOptions(el, before)[0];
  const scroller = any && menuScroller(any);
  if (!scroller) return null;
  scrollMenu(scroller, choice.top);
  return waitFor(find, 900);
}

async function fillMenu(el, key, decide, correct) {
  const current = menuDisplay(el);
  const owned = Boolean(current) && ours.get(el) !== current;
  if (owned && !correct) return "skip";
  if (current) {
    const known = menuChoices.get(el) ?? [];
    const choices = known.some((choice) => choice.text === current) ? known : [{ text: current, value: current }];
    if (pickFromMenu(el, choices, key, decide)?.text === current) return "same";
  }

  const before = new Set(shownLists());
  if (el.getAttribute("aria-expanded") !== "true") press(el);
  const options = await waitFor(() => {
    const found = menuOptions(el, before);
    return found.length ? found : null;
  }, 1500);
  const { choices, choice } = options ? await readMenu(el, before, key, decide) : { choices: null, choice: null };
  if (choices) menuChoices.set(el, choices.map(({ text, value }) => ({ text, value })));
  if (!choice || choice.text === current) {
    await closeMenu(el, before);
    if (choice) return "same";
    return owned ? "skip" : "miss";
  }
  const target = await reachOption(el, before, choice);
  if (!target) {
    await closeMenu(el, before);
    return owned ? "skip" : "miss";
  }
  press(target);
  const shown = await waitFor(() => {
    const text = menuDisplay(el);
    return text && pickOption([{ text, value: text }], choice.text) ? text : null;
  }, 800);
  await closeMenu(el, before);
  if (!shown) return "miss";
  ours.set(el, shown);
  return owned ? "corrected" : "filled";
}

function radioLabel(radio) {
  return (
    [...(radio.labels ?? [])].map((label) => label.textContent).join(" ") ||
    radio.getAttribute("aria-label") ||
    radio.value
  );
}

const NOT_CORRECTABLE = new Set(["custom", "coverLetter", "resume", "jobDescription"]);
const URL_KEYS = new Set(["linkedin", "github", "portfolio", "website"]);

function userOwns(el, currentValue) {
  return Boolean(currentValue) && ours.get(el) !== currentValue;
}

function equivalent(a, b, key) {
  if (key === "phone") {
    const digitsA = String(a).replace(/\D/g, "");
    const digitsB = String(b).replace(/\D/g, "");
    return Boolean(digitsA) && Boolean(digitsB) && (digitsA.endsWith(digitsB) || digitsB.endsWith(digitsA));
  }
  if (URL_KEYS.has(key)) {
    const clean = (url) => String(url).trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
    return clean(a) === clean(b);
  }
  const clean = (text) => String(text).toLowerCase().replace(/\s+/g, " ").trim();
  return clean(a) === clean(b);
}

function textCandidates(el, value, key) {
  const list = [value];
  if (URL_KEYS.has(key) || el.type === "url") {
    if (/^https?:\/\//i.test(value)) list.push(value.replace(/^https?:\/\//i, ""));
    else list.push(`https://${value}`);
  }
  if (key === "phone" || el.type === "tel") {
    const digits = value.replace(/\D/g, "");
    list.push(value.replace(/[^\d+]/g, ""), digits);
    if (digits.length === 11 && digits.startsWith("1")) list.push(digits.slice(1));
  }
  return [...new Set(list.filter(Boolean))];
}

function fits(el) {
  const validity = el.validity;
  if (validity && (validity.typeMismatch || validity.patternMismatch || validity.badInput)) return false;
  if (validity && (validity.rangeOverflow || validity.rangeUnderflow || validity.stepMismatch)) return false;
  return !(el.maxLength > 0 && el.value.length > el.maxLength);
}

function fillText(el, value, key, correct) {
  const currentValue = el.value;
  const owned = currentValue.trim() && userOwns(el, currentValue);
  if (owned && !correct) return "skip";
  if (currentValue === value || (owned && equivalent(currentValue, value, key))) return "same";
  for (const candidate of textCandidates(el, value, key)) {
    setValue(el, candidate);
    if (el.value && fits(el)) {
      ours.set(el, el.value);
      return owned ? "corrected" : "filled";
    }
  }
  setValue(el, currentValue);
  return "miss";
}

function fillSelect(el, value, correct) {
  const currentValue = el.selectedIndex > 0 ? el.value : "";
  const owned = userOwns(el, currentValue);
  if (owned && !correct) return "skip";
  const option = pickOption(
    [...el.options].filter((node) => !node.disabled).map((node) => ({ text: node.text, value: node.value })),
    value,
  );
  if (!option) return owned ? "skip" : "miss";
  if (option.value === currentValue) return "same";
  setValue(el, option.value);
  ours.set(el, el.value);
  return owned ? "corrected" : "filled";
}

function fillRadio(group, value, correct) {
  const checked = group.find((radio) => radio.checked) ?? null;
  const owned = Boolean(checked) && ours.get(group[0]) !== checked;
  if (owned && !correct) return "skip";
  const option = pickOption(
    group.map((radio) => ({ text: radioLabel(radio), value: radio.value, node: radio })),
    value,
  );
  if (!option) return owned ? "skip" : "miss";
  if (option.node === checked) return "same";
  option.node.click();
  if (!option.node.checked) {
    option.node.checked = true;
    option.node.dispatchEvent(new Event("change", { bubbles: true }));
  }
  ours.set(group[0], option.node);
  return owned ? "corrected" : "filled";
}

function attachFile(el, resume) {
  const currentFile = el.files?.[0];
  if (currentFile && ours.get(el) !== currentFile.name) return "skip";
  if (currentFile?.name === resume.name) return "same";
  try {
    const base64 = resume.dataUrl.slice(resume.dataUrl.indexOf(",") + 1);
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const transfer = new DataTransfer();
    transfer.items.add(new File([bytes], resume.name, { type: resume.type }));
    el.files = transfer.files;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    if (!el.files.length) return "miss";
    ours.set(el, resume.name);
    return "filled";
  } catch (error) {
    console.warn("Resume Autofill: couldn't attach resume", error);
    return "miss";
  }
}

function apply(el, group, { key, value }, manual, decide) {
  const correct = manual && !NOT_CORRECTABLE.has(key);
  if (el.type === "file") return attachFile(el, value);
  if (group) return fillRadio(group, value, correct);
  if (el.tagName === "SELECT") return fillSelect(el, value, correct);
  if (isMenu(el)) return MENU_KEYS.has(key) ? fillMenu(el, key, decide, correct) : "none";
  if (isPicker(el)) return fillPicker(el, value, correct);
  return fillText(el, value, key, correct);
}

function currentDisplay(el, group) {
  if (group) {
    const checked = group.find((radio) => radio.checked);
    return checked ? radioLabel(checked).trim() : "";
  }
  if (el.tagName === "SELECT") return el.selectedIndex > 0 ? el.options[el.selectedIndex].text.trim() : "";
  if (isMenu(el)) return menuDisplay(el);
  if (isPicker(el)) return pickerDisplay(el);
  return el.value;
}

function keepBlank(el, group, manual) {
  if (group || el.type === "file" || isPicker(el) || isMenu(el)) return "none";
  const currentValue = el.tagName === "SELECT" ? (el.selectedIndex > 0 ? el.value : "") : el.value;
  if (!currentValue.trim()) return "same";
  const owned = ours.get(el) === currentValue;
  if (!owned && !manual) return "skip";
  if (el.tagName === "SELECT") {
    el.selectedIndex = 0;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    setValue(el, "");
  }
  ours.delete(el);
  return owned ? "cleared" : "corrected";
}

function clearOwned(el, group) {
  if (group || el.type === "file" || isPicker(el) || isMenu(el)) return false;
  const currentValue = el.tagName === "SELECT" ? (el.selectedIndex > 0 ? el.value : "") : el.value;
  if (!currentValue || ours.get(el) !== currentValue) return false;
  if (el.tagName === "SELECT") {
    el.selectedIndex = 0;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    setValue(el, "");
  }
  ours.delete(el);
  return true;
}

function isEmpty(el, group) {
  if (group) return !group.some((radio) => radio.checked);
  if (el.type === "file") return !el.files?.length;
  if (isMenu(el)) return !menuDisplay(el);
  if (isPicker(el)) return !pickerDisplay(el);
  return !el.value.trim();
}

function isRequired(el, group, raw) {
  const members = group ?? [el];
  return (
    members.some((member) => member.required || member.getAttribute("aria-required") === "true") ||
    raw.includes("*") ||
    (isMenu(el) && /\brequired\b/i.test(el.getAttribute("aria-label") ?? ""))
  );
}

function markTarget(el, group) {
  let node = group ? el.closest("fieldset, [role=radiogroup]") ?? el.parentElement?.parentElement : isPicker(el) ? pickerBox(el) ?? el : el;
  while (node && node !== document.body && node.getClientRects().length === 0) node = node.parentElement;
  return node ?? el;
}

function unmarkCorrected(target) {
  if (!target.hasAttribute("data-ra-was")) return;
  const originalTitle = target.getAttribute("data-ra-title");
  if (originalTitle) target.setAttribute("title", originalTitle);
  else target.removeAttribute("title");
  target.removeAttribute("data-ra-was");
  target.removeAttribute("data-ra-title");
  target.classList.remove("ra-corrected");
}

function ensureStyles() {
  if (document.getElementById("ra-styles")) return;
  const style = document.createElement("style");
  style.id = "ra-styles";
  style.textContent = `
    .ra-filled { outline: 2px solid #2f9e5b !important; outline-offset: 2px !important; }
    .ra-check { outline: 2px dashed #d99a00 !important; outline-offset: 2px !important; }
    .ra-corrected { outline: 2px solid #3d7be0 !important; outline-offset: 2px !important; }
  `;
  (document.head ?? document.documentElement).append(style);
}

async function duplicateNotice() {
  try {
    const { applications } = await api.storage.local.get("applications");
    const match = globalThis.raDuplicates.find(applications, { url: applicationUrl(), ...jobInfo() });
    return match && globalThis.raDuplicates.describe(match);
  } catch (error) {
    console.warn("Resume Autofill: couldn't check for earlier applications", error);
    return null;
  }
}

function toast(message, notice = null) {
  document.getElementById("ra-toast-host")?.remove();
  const host = document.createElement("div");
  host.id = "ra-toast-host";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
    .toast {
      position: fixed; top: 16px; right: 16px; z-index: 2147483647; max-width: 340px;
      padding: 12px 14px; border-radius: 10px; cursor: pointer;
      font: 14px/1.4 -apple-system, BlinkMacSystemFont, sans-serif;
      color: #fff; background: #1d1d1f; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.25);
    }
    .title { font-weight: 600; margin-bottom: 2px; }
    .notice {
      margin-top: 10px; padding: 9px 11px; border-radius: 10px; overflow-wrap: anywhere;
      color: #3a3340; background: linear-gradient(135deg, #ffe3c7, #fbc9d8);
    }
    .notice div { font-size: 12px; color: #5f4f5c; }
  `;
  const box = document.createElement("div");
  box.className = "toast";
  const title = document.createElement("div");
  title.className = "title";
  title.textContent = "Resume Autofill";
  const body = document.createElement("div");
  body.textContent = message;
  box.append(title, body);
  if (notice) {
    const warning = document.createElement("div");
    warning.className = "notice";
    const heading = document.createElement("strong");
    heading.textContent = notice.title;
    const detail = document.createElement("div");
    detail.textContent = notice.detail;
    warning.append(heading, detail);
    box.append(warning);
  }
  shadow.append(style, box);
  box.addEventListener("click", () => host.remove());
  document.documentElement.append(host);
  setTimeout(() => host.remove(), notice ? 15000 : 8000);
}

function summary({ filled, corrected = 0, check, profileName }) {
  const as = profileName ? ` as ${profileName}` : "";
  const parts = [];
  if (filled) parts.push(`Filled ${filled} field${filled === 1 ? "" : "s"}${as} (green).`);
  if (corrected) parts.push(`Corrected ${corrected} that didn't match your profile (blue, hover to see the old value).`);
  if (!filled && !corrected) parts.push("Nothing new to fill.");
  if (check) parts.push(`${check} need${check === 1 ? "s" : ""} you (amber).`);
  else if (filled || corrected) parts.push("Give them a quick look before submitting.");
  return parts.join(" ");
}

function cleanText(text, max = 120) {
  return String(text ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function metaContent(property) {
  return document.querySelector(`meta[property="${property}"], meta[name="${property}"]`)?.content ?? "";
}

function titleCase(slug) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function jobInfo() {
  const host = location.hostname.replace(/^www\./, "");
  const firstPathPart = location.pathname.split("/").filter(Boolean)[0] ?? "";
  const title = cleanText(document.title, 300);
  const ogTitle = cleanText(metaContent("og:title"), 300);
  const heading = cleanText(document.querySelector("h1")?.textContent, 300);
  let company = "";
  let role = "";

  const greenhouse = title.match(/job application for (.+?) at (.+)$/i) ?? ogTitle.match(/job application for (.+?) at (.+)$/i);
  const ashby = title.match(/^(.+?) @ (.+)$/);

  if (greenhouse) {
    [, role, company] = greenhouse;
  } else if (host.endsWith("lever.co")) {
    company = titleCase(firstPathPart);
    role = (ogTitle || title).split(" - ").slice(1).join(" - ") || heading;
  } else if (host.endsWith("ashbyhq.com") && ashby) {
    [, role, company] = ashby;
  } else if (/myworkday(jobs|site)\.com$/.test(host)) {
    company = titleCase(host.split(".")[0]);
    role = cleanText(document.querySelector('[data-automation-id="jobPostingHeader"]')?.textContent) || heading;
  } else if (host.endsWith("greenhouse.io") && firstPathPart && firstPathPart !== "embed") {
    company = titleCase(firstPathPart);
    role = heading;
  }

  if (!company) company = cleanText(metaContent("og:site_name")) || titleCase(host.split(".").slice(-2, -1)[0] ?? host);
  role = globalThis.raJobTitle.pick([role, heading, ogTitle, title], company);

  return { company: cleanText(company), role: cleanText(role) };
}

const JOB_QUERY_KEYS = new Set(["for", "token", "gh_jid", "jobid", "job_id", "job", "jid", "id", "posting", "req"]);

function applicationUrl() {
  const path = location.pathname.replace(/\/apply(\/.*)?$/i, "").replace(/\/+$/, "") || "/";
  const kept = new URLSearchParams();
  for (const [name, value] of new URLSearchParams(location.search)) {
    if (JOB_QUERY_KEYS.has(name.toLowerCase())) kept.append(name, value);
  }
  const query = kept.toString();
  return `${location.origin}${path}${query ? `?${query}` : ""}`;
}

const SITE_NAMES = [
  ["greenhouse.io", "Greenhouse"],
  ["lever.co", "Lever"],
  ["myworkdayjobs.com", "Workday"],
  ["myworkdaysite.com", "Workday"],
  ["workday.com", "Workday"],
  ["ashbyhq.com", "Ashby"],
  ["smartrecruiters.com", "SmartRecruiters"],
  ["workable.com", "Workable"],
  ["jobvite.com", "Jobvite"],
  ["icims.com", "iCIMS"],
  ["bamboohr.com", "BambooHR"],
  ["rippling.com", "Rippling"],
  ["breezy.hr", "Breezy"],
  ["recruitee.com", "Recruitee"],
  ["teamtailor.com", "Teamtailor"],
  ["personio.com", "Personio"],
  ["personio.de", "Personio"],
  ["applytojob.com", "JazzHR"],
  ["jazzhr.com", "JazzHR"],
  ["successfactors.com", "SuccessFactors"],
  ["taleo.net", "Taleo"],
  ["wellfound.com", "Wellfound"],
];

function siteName() {
  const host = location.hostname;
  return SITE_NAMES.find(([domain]) => host === domain || host.endsWith(`.${domain}`))?.[1] ?? "Company site";
}

function fillSnapshot() {
  return {
    answered: document.querySelectorAll(".ra-filled, .ra-corrected").length,
    needsYou: document.querySelectorAll(".ra-check").length,
    at: new Date().toISOString(),
  };
}

async function logApplication(profile, { applied = false, fill = null, review = null } = {}) {
  const url = applicationUrl();
  const legacyUrl = `${location.origin}${location.pathname}`;
  const now = new Date().toISOString();
  const { applications } = await api.storage.local.get("applications");
  const list = Array.isArray(applications) ? applications : [];
  const existing = list.find((item) => item.url === url) ?? list.find((item) => item.url === legacyUrl);
  if (existing) {
    existing.url = url;
    existing.profileId = profile.id ?? null;
    existing.profileName = profile.name ?? "";
    existing.lastFilledAt = now;
    existing.site = siteName();
    if (!existing.role && !existing.editedAt) existing.role = jobInfo().role;
    if (fill) existing.fill = fill;
    if (review) existing.fill = { ...existing.fill, ...review };
    if (applied) {
      existing.appliedAt = now;
      if (existing.status === "filled") {
        existing.status = "applied";
        existing.statusAt = now;
      }
    }
  } else {
    list.unshift({
      id: crypto.randomUUID(),
      url,
      ...jobInfo(),
      profileId: profile.id ?? null,
      profileName: profile.name ?? "",
      status: applied ? "applied" : "filled",
      notes: "",
      firstFilledAt: now,
      lastFilledAt: now,
      appliedAt: applied ? now : null,
      statusAt: applied ? now : null,
      site: siteName(),
      fill: review ? { ...fill, ...review } : fill,
    });
  }
  await api.storage.local.set({ applications: list });
}

let engagedProfile = null;
let logging = null;

function logOnce(profile, options) {
  if (logging) return logging;
  logging = logApplication(profile, options)
    .catch((error) => console.warn("Resume Autofill: couldn't log application", error))
    .finally(() => {
      logging = null;
    });
  return logging;
}

const SUBMIT_TEXT = /^(submit|send|apply)\b/i;

function isSubmitControl(target) {
  const control = target.closest?.("button, input[type=submit], [role=button]");
  if (!control) return false;
  const text = cleanText(control.value || control.textContent || control.getAttribute("aria-label") || "", 60);
  return SUBMIT_TEXT.test(text);
}

function markApplied() {
  if (engagedProfile) logOnce(engagedProfile, { applied: true, review: answerReview() });
}

document.addEventListener("submit", markApplied, true);
document.addEventListener(
  "click",
  (event) => {
    if (isSubmitControl(event.target)) markApplied();
  },
  true,
);

async function pickProfile(profileId) {
  const data = await api.storage.local.get(["profiles", "activeProfileId", "profile"]);
  const list = Array.isArray(data.profiles) ? data.profiles : [];
  return (
    list.find((item) => item.id === profileId) ??
    list.find((item) => item.id === data.activeProfileId) ??
    list[0] ??
    (data.profile ? { ...data.profile, name: "Default" } : null)
  );
}

let queue = Promise.resolve();
let running = 0;

function run(manual, profileId) {
  running += 1;
  const next = queue
    .then(() => fillPage(manual, profileId))
    .finally(() => {
      running -= 1;
    });
  queue = next.catch(() => {});
  return next;
}

function userIsTyping() {
  const active = document.activeElement;
  return Boolean(active && active !== document.body && active.matches?.("input, textarea, select, [contenteditable]"));
}

async function fillPage(manual, profileId) {
  const profile = await pickProfile(profileId);
  const elements = [...document.querySelectorAll(`${FIELD_SELECTOR}, ${MENU_SELECTOR}`)];
  if (!profile?.fields) return { found: elements.length > 0, noProfile: true, filled: 0, check: 0 };

  ensureStyles();
  if (manual) await addMissingJobs(profile);
  let plan = new Map();
  const seenRadioNames = new Set();
  let found = 0;
  let filled = 0;
  let corrected = 0;
  let check = 0;

  const visit = async (el) => {
    if (el.disabled || el.readOnly || !isVisible(el) || isMenuShadow(el)) return;
    if (!manual && processed.has(el)) return;
    if (!manual && (isPicker(el) || isMenu(el)) && userIsTyping()) return;

    let group = null;
    if (el.type === "radio") {
      if (!el.name || seenRadioNames.has(el.name)) return;
      seenRadioNames.add(el.name);
      group = [...document.querySelectorAll(`input[type=radio][name="${CSS.escape(el.name)}"]`)];
    }

    const info = describe(el, group);
    if (!group && looksLikeTrap(el, info)) return;
    found += 1;
    const match = resolve(el, info, profile, plan, group);
    const previous = currentDisplay(el, group);
    let outcome = "none";
    if (match?.blank) outcome = keepBlank(el, group, manual);
    else if (match?.value) {
      const decide = () => resolve(el, info, profile, plan, group)?.value;
      outcome = await apply(el, group, match, manual, decide);
    } else if (manual && clearOwned(el, group)) outcome = "cleared";
    const target = markTarget(el, group);

    if (outcome === "cleared" || outcome === "filled") unmarkCorrected(target);
    if (outcome === "cleared") target.classList.remove("ra-filled");
    if (outcome === "cleared") answers.delete(answerKey(el, group));
    if (outcome === "filled" || outcome === "corrected" || outcome === "same") rememberAnswer(el, group);

    if (outcome === "corrected") {
      corrected += 1;
      processed.add(el);
      target.classList.remove("ra-check", "ra-filled");
      target.classList.add("ra-corrected");
      if (!target.hasAttribute("data-ra-was")) target.setAttribute("data-ra-title", target.getAttribute("title") ?? "");
      target.setAttribute("data-ra-was", previous);
      target.setAttribute("title", `Resume Autofill changed this from: ${previous}`);
    } else if (outcome === "same") {
      if (isMenu(el)) processed.add(el);
      target.classList.remove("ra-check");
      target.classList.add("ra-filled");
    } else if (outcome === "filled") {
      filled += 1;
      processed.add(el);
      target.classList.remove("ra-check");
      target.classList.add("ra-filled");
    } else if (outcome === "miss" || (isEmpty(el, group) && isRequired(el, group, info.raw))) {
      check += 1;
      if (outcome === "miss" && (isPicker(el) || isMenu(el))) processed.add(el);
      target.classList.add("ra-check");
    }
  };

  const seenMenus = new Set();
  for (;;) {
    const headings = [...document.querySelectorAll(HEADING_SELECTOR)];
    const menu = [...document.querySelectorAll(MENU_SELECTOR)].find(
      (item) => !seenMenus.has(item.id || item) && !item.disabled && isVisible(item) && !sectionOf(item, headings),
    );
    if (!menu || seenMenus.size >= 80) break;
    seenMenus.add(menu.id || menu);
    const total = filled + corrected;
    await visit(menu);
    if (filled + corrected > total) await sleep(ruleKey(describe(menu, null).segments) === "country" ? 500 : 80);
  }

  plan = buildPlan(profile);
  for (const el of document.querySelectorAll(`${FIELD_SELECTOR}, ${MENU_SELECTOR}`)) {
    if (!seenMenus.has(el.id || el)) await visit(el);
  }

  for (const [box, entry] of plan) {
    if (box.type !== "checkbox" || box.disabled || !isVisible(box)) continue;
    if (!manual && processed.has(box)) continue;
    const want = checkboxWanted(entry, profile);
    if (want === null) continue;
    found += 1;
    const target = markTarget(box, null);
    if (box.checked === want) {
      target.classList.add("ra-filled");
      rememberAnswer(box, null);
      continue;
    }
    if (!want && ours.get(box) !== true) continue;
    box.click();
    if (box.checked !== want) {
      box.checked = want;
      box.dispatchEvent(new Event("change", { bubbles: true }));
    }
    ours.set(box, want);
    rememberAnswer(box, null);
    processed.add(box);
    filled += 1;
    target.classList.remove("ra-check");
    target.classList.add("ra-filled");
  }

  const isApplicationForm = filled + corrected > 0 || found >= 3;
  if (isApplicationForm) engagedProfile = profile;
  if (filled + corrected > 0 || (manual && isApplicationForm)) await logOnce(profile, { fill: fillSnapshot() });

  return { found: found > 0, noProfile: false, filled, corrected, check, profileName: profile.name ?? "" };
}

function clearCheck(event) {
  event.target.closest?.(".ra-check")?.classList.remove("ra-check");
}

document.addEventListener("input", clearCheck, true);
document.addEventListener("change", clearCheck, true);
document.addEventListener(
  "click",
  (event) => {
    if (!event.isTrusted || !event.target.closest?.("[role=option]")) return;
    setTimeout(() => {
      for (const menu of document.querySelectorAll(MENU_SELECTOR)) {
        if (menu.classList.contains("ra-check") && menuDisplay(menu)) menu.classList.remove("ra-check");
      }
    }, 300);
  },
  true,
);

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "ra-busy" && running > 0) sendResponse(true);
  if (message?.type === "ra-page") {
    const embedded = window !== window.top;
    if (embedded && !isJobSite()) return false;
    const answer = () => sendResponse({ url: applicationUrl(), ...jobInfo() });
    if (embedded || isJobSite() || window.frames.length === 0) answer();
    else setTimeout(answer, 200);
    return true;
  }
  if (message?.type !== "ra-fill") return false;
  run(true, message.profileId).then((result) => {
    const isTop = window === window.top;
    if (result.noProfile) {
      if (isTop) {
        toast("Set up a profile first: click the extension icon, then Edit profiles.");
        sendResponse(result);
      }
      return;
    }
    if (result.found) {
      sendResponse(result);
      duplicateNotice().then((notice) => toast(summary(result), notice));
    }
  });
  return true;
});

async function startAutoFill() {
  const { settings } = await api.storage.local.get("settings");
  if (settings?.autoFill === false || !isJobSite()) return;
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const result = await run(false);
      if (result.filled) toast(summary(result), await duplicateNotice());
    }, 700);
  };
  schedule();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
}

startAutoFill();
