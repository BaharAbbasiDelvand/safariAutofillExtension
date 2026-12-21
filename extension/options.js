const api = globalThis.browser ?? globalThis.chrome;

const store = api?.storage?.local
  ? {
      get: (keys) => api.storage.local.get(keys),
      set: (items) => api.storage.local.set(items),
      remove: (keys) => api.storage.local.remove(keys),
    }
  : {
      get: async (keys) =>
        Object.fromEntries(keys.map((key) => [key, JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined])),
      set: async (items) => {
        for (const [key, value] of Object.entries(items)) localStorage.setItem(key, JSON.stringify(value));
      },
      remove: async (keys) => {
        for (const key of [keys].flat()) localStorage.removeItem(key);
      },
    };

const SECTIONS = [
  {
    title: "Basics",
    fields: [
      ["firstName", "First name"],
      ["middleName", "Middle name"],
      ["lastName", "Last name"],
      ["preferredName", "Preferred name"],
      ["email", "Email", "email"],
      ["phone", "Phone", "tel"],
      ["pronouns", "Pronouns"],
    ],
  },
  {
    title: "Location",
    fields: [
      ["address", "Street address"],
      ["city", "City"],
      ["state", "State / province"],
      ["postalCode", "Postal code"],
      ["country", "Country"],
    ],
  },
  {
    title: "Links",
    fields: [
      ["linkedin", "LinkedIn URL", "url"],
      ["github", "GitHub URL", "url"],
      ["portfolio", "Portfolio URL", "url"],
      ["website", "Other website", "url"],
    ],
  },
  {
    title: "Work",
    fields: [
      ["currentCompany", "Current company"],
      ["currentTitle", "Current title"],
      ["yearsExperience", "Years of experience"],
      ["salaryExpectation", "Salary expectation"],
      ["startDate", "Earliest start date / notice period"],
    ],
  },
  {
    title: "Education",
    fields: [
      ["school", "School"],
      ["degree", "Degree"],
      ["major", "Field of study"],
      ["graduationYear", "Graduation year"],
    ],
  },
  {
    title: "Eligibility",
    fields: [
      ["workAuthorized", "Authorized to work where you're applying?", "yesno"],
      ["needsSponsorship", "Will you need visa sponsorship?", "yesno"],
      ["willingToRelocate", "Willing to relocate?", "yesno"],
    ],
  },
  {
    title: "Cover letter",
    fields: [["coverLetter", "Default cover letter text", "textarea"]],
  },
  {
    title: "Voluntary self-identification",
    note: "Optional. Leave blank to answer these yourself each time, or write the exact option you want picked, e.g. \"Decline to self-identify\".",
    fields: [
      ["gender", "Gender"],
      ["ethnicity", "Race / ethnicity"],
      ["veteranStatus", "Veteran status"],
      ["disabilityStatus", "Disability status"],
    ],
  },
];

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const PALETTE = [
  { color: "#f9c6d3", name: "Pink" },
  { color: "#c6e2ff", name: "Sky" },
  { color: "#c8efd4", name: "Mint" },
  { color: "#dcccff", name: "Lavender" },
  { color: "#ffd8b8", name: "Peach" },
  { color: "#fff1b0", name: "Butter" },
  { color: "#f3c9f0", name: "Lilac" },
  { color: "#dde8c8", name: "Sage" },
];

const form = document.getElementById("profile");
const statusEl = document.getElementById("status");
const customList = document.getElementById("custom-list");
const experienceList = document.getElementById("experience-list");
const languageList = document.getElementById("language-list");
const resumeInput = document.getElementById("resume-input");
const resumeName = document.getElementById("resume-name");
const resumeRemove = document.getElementById("resume-remove");
const profileTabs = document.getElementById("profile-tabs");
const nameInput = document.getElementById("profile-name");
const swatches = document.getElementById("swatches");

let profiles = [];
let editingId = null;
let activeProfileId = null;
let saveTimer;

function current() {
  return profiles.find((item) => item.id === editingId) ?? profiles[0];
}

function newId() {
  return crypto.randomUUID();
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function cleanJob(item) {
  const text = (value) => String(value ?? "").trim();
  const month = (value) => (/^(0[1-9]|1[0-2])$/.test(text(value)) ? text(value) : "");
  const year = (value) => text(value).replace(/\D/g, "").slice(0, 4);
  const current = Boolean(item?.current);
  return {
    title: text(item?.title),
    company: text(item?.company),
    location: text(item?.location),
    startMonth: month(item?.startMonth),
    startYear: year(item?.startYear),
    endMonth: current ? "" : month(item?.endMonth),
    endYear: current ? "" : year(item?.endYear),
    current,
    description: text(item?.description),
  };
}

const PROFICIENCY = [
  { value: "native", text: "Native or bilingual" },
  { value: "fluent", text: "Fluent" },
  { value: "professional", text: "Professional working" },
  { value: "conversational", text: "Conversational" },
  { value: "basic", text: "Basic" },
];

function cleanLanguage(item) {
  const level = String(item?.level ?? "");
  return {
    language: String(item?.language ?? "").trim(),
    level: PROFICIENCY.some((option) => option.value === level) ? level : "",
  };
}

function normalize(data) {
  return {
    id: typeof data?.id === "string" && data.id ? data.id : newId(),
    name: String(data?.name ?? "").trim() || "Untitled",
    color: /^#[0-9a-f]{6}$/i.test(data?.color ?? "") ? data.color.toLowerCase() : null,
    fields: data?.fields && typeof data.fields === "object" ? { ...data.fields } : {},
    custom: Array.isArray(data?.custom)
      ? data.custom
          .filter((item) => item && typeof item === "object")
          .map((item) => ({ match: String(item.match ?? ""), answer: String(item.answer ?? "") }))
      : [],
    resume: data?.resume?.dataUrl ? data.resume : null,
    blank: Array.isArray(data?.blank) ? data.blank.filter((key) => typeof key === "string") : [],
    experience: Array.isArray(data?.experience)
      ? data.experience.filter((item) => item && typeof item === "object").map(cleanJob)
      : [],
    languages: Array.isArray(data?.languages)
      ? data.languages.filter((item) => item && typeof item === "object").map(cleanLanguage)
      : [],
  };
}

function buildField([key, label, type = "text"]) {
  const id = `f-${key}`;
  let input;
  if (type === "textarea") {
    input = el("textarea", { id, name: key, rows: "8" });
  } else if (type === "yesno") {
    input = el("select", { id, name: key }, [
      el("option", { value: "", text: "—" }),
      el("option", { value: "Yes", text: "Yes" }),
      el("option", { value: "No", text: "No" }),
    ]);
  } else {
    input = el("input", { id, name: key, type });
  }
  const blankToggle = el("input", { type: "checkbox", "data-blank": key, "aria-label": `Always leave ${label} blank` });
  blankToggle.addEventListener("change", () => applyBlankState(key));
  return el("div", { class: type === "textarea" ? "field wide" : "field" }, [
    el("div", { class: "label-row" }, [
      el("label", { for: id, text: label }),
      el("label", { class: "blank-toggle", title: "Always leave this field empty on applications, and clear it if a site pre-fills it" }, [
        blankToggle,
        "Leave blank",
      ]),
    ]),
    input,
  ]);
}

function applyBlankState(key) {
  const toggle = form.querySelector(`[data-blank="${key}"]`);
  const input = form.querySelector(`[name="${key}"]`);
  if (!toggle || !input) return;
  input.disabled = toggle.checked;
  input.placeholder = toggle.checked ? "Always left blank" : "";
  if (toggle.checked) input.value = "";
  input.closest(".field").classList.toggle("is-blank", toggle.checked);
}

function buildForm() {
  for (const section of SECTIONS) {
    const fieldset = el("fieldset", {}, [el("legend", { text: section.title })]);
    if (section.note) fieldset.append(el("p", { class: "note", text: section.note }));
    fieldset.append(el("div", { class: "grid" }, section.fields.map(buildField)));
    form.append(fieldset);
  }
}

function customRow(item = { match: "", answer: "" }) {
  const match = el("input", { "data-role": "match", placeholder: "Question contains… e.g. why do you want" });
  const answer = el("textarea", { "data-role": "answer", rows: "2", placeholder: "Your answer" });
  const remove = el("button", { type: "button", text: "Remove" });
  match.value = item.match;
  answer.value = item.answer;
  const row = el("div", { class: "custom-row" }, [match, answer, remove]);
  remove.addEventListener("click", () => {
    row.remove();
    scheduleSave();
  });
  return row;
}

function monthSelect(role, value, label) {
  const select = el("select", { "data-role": role, "aria-label": label }, [
    el("option", { value: "", text: "Month" }),
    ...MONTHS.map((name, index) => el("option", { value: String(index + 1).padStart(2, "0"), text: name })),
  ]);
  select.value = value;
  return select;
}

function yearInput(role, value, label) {
  const input = el("input", { "data-role": role, inputmode: "numeric", maxlength: "4", placeholder: "Year", "aria-label": label });
  input.value = value;
  return input;
}

function jobField(text, control) {
  return el("label", { class: "job-field" }, [el("span", { text }), control]);
}

function dateGroup(text, month, year) {
  return el("div", { class: "job-field", role: "group", "aria-label": text }, [
    el("span", { text }),
    el("div", { class: "date-pair" }, [month, year]),
  ]);
}

function jobCard(item = cleanJob({})) {
  const input = (role, value, placeholder) => {
    const node = el("input", { "data-role": role, placeholder });
    node.value = value;
    return node;
  };
  const title = input("title", item.title, "e.g. Software Engineer");
  const company = input("company", item.company, "e.g. Acme Corp");
  const place = input("location", item.location, "e.g. Toronto, ON");
  const startMonth = monthSelect("startMonth", item.startMonth, "Start month");
  const startYear = yearInput("startYear", item.startYear, "Start year");
  const endMonth = monthSelect("endMonth", item.endMonth, "End month");
  const endYear = yearInput("endYear", item.endYear, "End year");
  const current = el("input", { type: "checkbox", "data-role": "current" });
  current.checked = item.current;
  const description = el("textarea", {
    "data-role": "description",
    rows: "4",
    placeholder: "What you did there. Bullet points are fine.",
  });
  description.value = item.description;
  const heading = el("strong", { class: "job-heading" });
  const remove = el("button", { type: "button", text: "Remove" });
  const endGroup = dateGroup("To", endMonth, endYear);

  const card = el("div", { class: "job" }, [
    el("div", { class: "job-top" }, [heading, remove]),
    el("div", { class: "job-grid" }, [
      jobField("Job title", title),
      jobField("Company", company),
      jobField("Location", place),
      dateGroup("From", startMonth, startYear),
      endGroup,
      el("label", { class: "job-current" }, [current, "I currently work here"]),
    ]),
    jobField("Description", description),
  ]);

  const sync = () => {
    heading.textContent = [title.value.trim(), company.value.trim()].filter(Boolean).join(" at ") || "New job";
    endMonth.disabled = current.checked;
    endYear.disabled = current.checked;
    endGroup.classList.toggle("is-current", current.checked);
  };
  card.addEventListener("input", sync);
  card.addEventListener("change", sync);
  remove.addEventListener("click", () => {
    const hasContent = title.value.trim() || company.value.trim() || description.value.trim();
    if (hasContent && !confirm(`Remove "${heading.textContent}"?`)) return;
    card.remove();
    scheduleSave();
  });
  sync();
  return card;
}

function renderExperience() {
  experienceList.replaceChildren(...current().experience.map(jobCard));
}

function languageRow(item = cleanLanguage({})) {
  const language = el("input", { "data-role": "language", placeholder: "e.g. French", "aria-label": "Language" });
  language.value = item.language;
  const level = el("select", { "data-role": "level", "aria-label": "Proficiency" }, [
    el("option", { value: "", text: "Proficiency" }),
    ...PROFICIENCY.map((option) => el("option", { value: option.value, text: option.text })),
  ]);
  level.value = item.level;
  const remove = el("button", { type: "button", text: "Remove" });
  const row = el("div", { class: "language-row" }, [language, level, remove]);
  remove.addEventListener("click", () => {
    row.remove();
    scheduleSave();
  });
  return row;
}

function renderLanguages() {
  languageList.replaceChildren(...current().languages.map(languageRow));
}

function renderCustom() {
  customList.replaceChildren(...current().custom.map(customRow));
}

function renderResume(justAdded = false) {
  const { resume } = current();
  resumeName.textContent = resume ? resume.name : "No file yet";
  resumeRemove.hidden = !resume;
  const row = document.getElementById("resume-parse-row");
  if (!row) return;
  row.hidden = !resume;
  row.classList.toggle("fresh", justAdded);
  document.getElementById("resume-parse-note").textContent = justAdded
    ? "New resume added. Want to fill this profile's fields from it? You'll see everything before it's applied."
    : "Fill this profile's fields from the resume. You'll see everything before it's applied.";
}

const FIELD_LABELS = Object.fromEntries(SECTIONS.flatMap((section) => section.fields.map(([key, label]) => [key, label])));

async function readResumeText(resume) {
  if (!globalThis.raBackup?.native) throw new Error("Reading resumes only works inside Safari.");
  const data = resume.dataUrl.slice(resume.dataUrl.indexOf(",") + 1);
  const reply = await globalThis.raBackup.native({ type: "resume-text", data, name: resume.name });
  if (!reply?.ok) throw new Error(reply?.error ?? "The Resume Autofill app didn't answer.");
  return { text: reply.text ?? "", links: Array.isArray(reply.links) ? reply.links : [] };
}

function sameJob(a, b) {
  const key = (job) => `${job.company} ${job.title}`.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return key(a) === key(b);
}

function dateText(month, year) {
  if (!year) return "";
  return month ? `${MONTHS[Number(month) - 1].slice(0, 3)} ${year}` : year;
}

function recency(job) {
  if (job.current) return Number.MAX_SAFE_INTEGER;
  const year = Number(job.endYear || job.startYear);
  if (!year) return -1;
  return year * 100 + Number((job.endYear ? job.endMonth : job.startMonth) || 0);
}

function jobSummary(job) {
  const role = [job.title, job.company].filter(Boolean).join(" at ") || "Untitled job";
  const end = job.current ? "Present" : dateText(job.endMonth, job.endYear);
  const span = [dateText(job.startMonth, job.startYear), end].filter(Boolean).join(" – ");
  return span ? `${role} · ${span}` : role;
}

function reviewRow(checked, main, detail) {
  const box = el("input", { type: "checkbox" });
  box.checked = checked;
  const row = el("label", { class: "review-row" }, [box, main]);
  if (detail) row.append(el("span", { class: "review-detail", text: detail }));
  return { row, box };
}

function openReview(found, fileName) {
  const profile = current();
  const dialog = document.getElementById("parse-dialog");
  const fieldRows = [];
  for (const [key, value] of Object.entries(found.fields)) {
    if (!value || !(key in FIELD_LABELS) || profile.blank.includes(key)) continue;
    const now = profile.fields[key] ?? "";
    if (now.trim().toLowerCase() === value.trim().toLowerCase()) continue;
    const input = el("input", { type: "text", "aria-label": FIELD_LABELS[key] });
    input.value = value;
    const main = el("span", { class: "review-field" }, [el("span", { class: "review-label", text: FIELD_LABELS[key] }), input]);
    const { row, box } = reviewRow(!now.trim(), main, now.trim() ? `Now: ${now}` : "");
    input.addEventListener("input", () => {
      box.checked = true;
    });
    fieldRows.push({ row, box, key, input });
  }
  const jobRows = found.experience.map((job) => {
    const exists = profile.experience.some((item) => sameJob(item, job));
    const { row, box } = reviewRow(!exists, el("span", { text: jobSummary(job) }), exists ? "Already in this profile" : "");
    return { row, box, job };
  });
  const languageRows = found.languages.map((item) => {
    const exists = profile.languages.some((known) => known.language.toLowerCase() === item.language.toLowerCase());
    const level = PROFICIENCY.find((option) => option.value === item.level)?.text;
    const label = level ? `${item.language} · ${level}` : `${item.language} · level not stated`;
    const { row, box } = reviewRow(!exists, el("span", { text: label }), exists ? "Already in this profile" : "");
    return { row, box, item };
  });

  const total = fieldRows.length + jobRows.length + languageRows.length;
  const apply = el("button", { type: "button", class: "primary" });
  const cancel = el("button", { type: "button", text: "Cancel" });
  const all = [...fieldRows, ...jobRows, ...languageRows];
  const countChecked = () => {
    const count = all.filter((entry) => entry.box.checked).length;
    apply.textContent = count ? `Apply ${count} item${count === 1 ? "" : "s"}` : "Nothing selected";
    apply.disabled = count === 0;
  };

  const group = (title, rows) =>
    rows.length ? el("section", { class: "review-group" }, [el("h3", { text: title }), ...rows.map((entry) => entry.row)]) : null;
  const body = total
    ? [
        el("p", { class: "note", text: "Ticked items get applied. Items that would replace something you already have start unticked. You can edit a value before applying." }),
        group("Fields", fieldRows),
        group("Work experience", jobRows),
        group("Languages", languageRows),
      ].filter(Boolean)
    : [el("p", { class: "note", text: "Nothing new found: this profile already has everything the parser could read from the resume." })];

  dialog.replaceChildren(
    el("h2", { id: "parse-title", text: `From ${fileName}` }),
    el("div", { class: "review-body" }, body),
    el("div", { class: "review-actions" }, total ? [cancel, apply] : [cancel]),
  );
  dialog.onchange = countChecked;
  countChecked();
  cancel.addEventListener("click", () => dialog.close());
  apply.addEventListener("click", async () => {
    collect();
    for (const entry of fieldRows) if (entry.box.checked) profile.fields[entry.key] = entry.input.value.trim();
    const addedJobs = jobRows.filter((entry) => entry.box.checked);
    for (const entry of addedJobs) profile.experience.push(cleanJob(entry.job));
    if (addedJobs.length) profile.experience.sort((a, b) => recency(b) - recency(a));
    for (const entry of languageRows) if (entry.box.checked) profile.languages.push(cleanLanguage(entry.item));
    const applied = all.filter((entry) => entry.box.checked).length;
    dialog.close();
    render();
    await save();
    setStatus(`Filled ${applied} item${applied === 1 ? "" : "s"} from resume`);
  });
  dialog.showModal();
}

async function parseCurrentResume() {
  const button = document.getElementById("resume-parse");
  const resume = current().resume;
  if (!resume) return;
  button.disabled = true;
  button.textContent = "Reading resume…";
  try {
    const { text, links } = await readResumeText(resume);
    if (!text.trim()) throw new Error("No text found in the file. If it's a scanned image, the parser can't read it.");
    openReview(globalThis.raParseResume(text, links), resume.name);
  } catch (error) {
    showProblem(`Couldn't read the resume: ${error?.message ?? error}`);
  } finally {
    button.disabled = false;
    button.textContent = "Fill profile from resume";
  }
}

function nextColor() {
  const used = new Set(profiles.map((item) => item.color));
  return (PALETTE.find((swatch) => !used.has(swatch.color)) ?? PALETTE[profiles.length % PALETTE.length]).color;
}

function setColor(color) {
  current().color = color;
  renderSwatches();
  renderProfileSelect();
  scheduleSave();
}

function renderSwatches() {
  const selected = current().color;
  const isPreset = PALETTE.some((swatch) => swatch.color === selected);
  const buttons = PALETTE.map((swatch) => {
    const button = el("button", {
      type: "button",
      class: "swatch",
      role: "radio",
      title: swatch.name,
      "aria-label": swatch.name,
      "aria-checked": String(swatch.color === selected),
      style: `background: ${swatch.color}`,
    });
    button.addEventListener("click", () => setColor(swatch.color));
    return button;
  });
  const picker = el("input", { type: "color", "aria-label": "Custom color" });
  picker.value = selected ?? PALETTE[0].color;
  picker.addEventListener("input", () => setColor(picker.value.toLowerCase()));
  const custom = el("label", { class: isPreset ? "custom-color" : "custom-color selected" }, [picker, "Custom"]);
  swatches.replaceChildren(...buttons, custom);
}

function inkFor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? "")) return "#2f2a33";
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? "#2f2a33" : "#ffffff";
}

function renderProfileSelect() {
  profileTabs.replaceChildren(
    ...profiles.map((item) => {
      const tab = el("button", { type: "button", class: "profile-tab", text: item.name });
      tab.dataset.id = item.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(item.id === editingId));
      tab.style.setProperty("--c", item.color ?? "#f9c6d3");
      tab.style.setProperty("--fg", inkFor(item.color));
      return tab;
    }),
  );
  document.getElementById("profile-delete").disabled = profiles.length < 2;
}

function render() {
  const profile = current();
  editingId = profile.id;
  renderProfileSelect();
  nameInput.value = profile.name;
  renderSwatches();
  for (const field of form.querySelectorAll("[name]")) field.value = profile.fields[field.name] ?? "";
  for (const toggle of form.querySelectorAll("[data-blank]")) {
    toggle.checked = profile.blank.includes(toggle.dataset.blank);
    applyBlankState(toggle.dataset.blank);
  }
  renderCustom();
  renderExperience();
  renderLanguages();
  renderResume();
}

function collect() {
  const profile = current();
  profile.name = nameInput.value.trim() || "Untitled";
  profile.blank = [...form.querySelectorAll("[data-blank]")]
    .filter((toggle) => toggle.checked)
    .map((toggle) => toggle.dataset.blank);
  profile.fields = Object.fromEntries(
    [...form.querySelectorAll("[name]")].map((field) => [
      field.name,
      profile.blank.includes(field.name) ? "" : field.value.trim(),
    ]),
  );
  profile.custom = [...customList.querySelectorAll(".custom-row")]
    .map((row) => ({
      match: row.querySelector('[data-role="match"]').value.trim(),
      answer: row.querySelector('[data-role="answer"]').value.trim(),
    }))
    .filter((item) => item.match || item.answer);
  profile.experience = [...experienceList.querySelectorAll(".job")]
    .map((card) => {
      const control = (role) => card.querySelector(`[data-role="${role}"]`);
      return cleanJob({
        title: control("title").value,
        company: control("company").value,
        location: control("location").value,
        startMonth: control("startMonth").value,
        startYear: control("startYear").value,
        endMonth: control("endMonth").value,
        endYear: control("endYear").value,
        current: control("current").checked,
        description: control("description").value,
      });
    })
    .filter((job) => job.title || job.company || job.description);
  profile.languages = [...languageList.querySelectorAll(".language-row")]
    .map((row) =>
      cleanLanguage({
        language: row.querySelector('[data-role="language"]').value,
        level: row.querySelector('[data-role="level"]').value,
      }),
    )
    .filter((item) => item.language);
}

function setStatus(text) {
  statusEl.textContent = text;
}

function stableJson(value) {
  return JSON.stringify(value, (key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map((name) => [name, item[name]]))
      : item,
  );
}

let problemEl = null;

function showProblem(message) {
  if (!problemEl) {
    const close = el("button", { type: "button", class: "save-problem-close", "aria-label": "Dismiss", text: "×" });
    problemEl = el("div", { class: "save-problem", role: "alert" }, [el("span"), close]);
    close.addEventListener("click", () => {
      problemEl.hidden = true;
    });
    document.body.append(problemEl);
  }
  problemEl.classList.remove("restored");
  problemEl.firstChild.textContent = message;
  problemEl.hidden = false;
}

function clearProblem() {
  if (problemEl) problemEl.hidden = true;
}

function megabytes(value) {
  return (new Blob([JSON.stringify(value)]).size / 1024 / 1024).toFixed(1);
}

function explainSaveError(error) {
  const reason = String(error?.message ?? error);
  if (/quota|too large|exceed|space|size/i.test(reason)) {
    return `Your changes aren't being saved: Safari says the saved data is too big (${megabytes(profiles)} MB, mostly resume files). Remove the resume from profiles that don't need their own copy.`;
  }
  return `Your changes aren't being saved: ${reason}`;
}

const pageIsCurrent = Boolean(experienceList && languageList);

async function save() {
  clearTimeout(saveTimer);
  if (!pageIsCurrent) return;
  try {
    collect();
    if (!profiles.some((item) => item.id === activeProfileId)) activeProfileId = profiles[0].id;
    await store.set({ profiles, activeProfileId });
    const check = await store.get(["profiles"]);
    const stored = check.profiles?.find((item) => item.id === editingId);
    if (!stored || stableJson(stored) !== stableJson(current())) throw new Error("Safari didn't keep the change.");
    setStatus("Saved");
    clearProblem();
    globalThis.raBackup?.backupNow();
  } catch (error) {
    setStatus("Not saved");
    showProblem(explainSaveError(error));
    console.error(error);
  }
}

function scheduleSave() {
  setStatus("Saving…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function addProfile(profile) {
  await save();
  profiles.push(profile);
  editingId = profile.id;
  render();
  await save();
  nameInput.focus();
  nameInput.select();
}

resumeInput.addEventListener("change", async () => {
  const file = resumeInput.files[0];
  resumeInput.value = "";
  if (!file) return;
  if (file.size > MAX_RESUME_BYTES) {
    setStatus("Resume must be under 5 MB");
    return;
  }
  current().resume = { name: file.name, type: file.type || "application/pdf", dataUrl: await readAsDataUrl(file) };
  renderResume(true);
  await save();
});

resumeRemove.addEventListener("click", async () => {
  current().resume = null;
  renderResume();
  await save();
});

document.getElementById("custom-add").addEventListener("click", () => {
  const row = customRow();
  customList.append(row);
  row.querySelector("input").focus();
});

document.getElementById("experience-add")?.addEventListener("click", () => {
  const card = jobCard();
  experienceList.append(card);
  card.querySelector("input").focus();
});

document.getElementById("language-add")?.addEventListener("click", () => {
  const row = languageRow();
  languageList.append(row);
  row.querySelector("input").focus();
});

document.getElementById("resume-parse")?.addEventListener("click", parseCurrentResume);

profileTabs.addEventListener("click", async (event) => {
  const nextId = event.target.closest(".profile-tab")?.dataset.id;
  if (!nextId || nextId === editingId) return;
  await save();
  editingId = nextId;
  render();
});

document.getElementById("profile-new").addEventListener("click", () =>
  addProfile(normalize({ name: `Profile ${profiles.length + 1}`, color: nextColor() })),
);

document.getElementById("profile-duplicate").addEventListener("click", async () => {
  collect();
  const copy = normalize(structuredClone(current()));
  copy.id = newId();
  copy.name = `${current().name} copy`;
  copy.color = nextColor();
  await addProfile(copy);
});

document.getElementById("profile-delete").addEventListener("click", async () => {
  if (profiles.length < 2) return;
  const profile = current();
  if (!confirm(`Delete the "${profile.name}" profile? This can't be undone.`)) return;
  clearTimeout(saveTimer);
  profiles = profiles.filter((item) => item.id !== profile.id);
  editingId = profiles[0].id;
  render();
  await save();
  setStatus("Deleted");
});

nameInput.addEventListener("input", () => {
  const option = profileTabs.querySelector(`[data-id="${CSS.escape(editingId)}"]`);
  if (option) option.textContent = nameInput.value.trim() || "Untitled";
  scheduleSave();
});

document.getElementById("export").addEventListener("click", async () => {
  await save();
  const blob = new Blob([JSON.stringify({ version: 2, profiles }, null, 2)], { type: "application/json" });
  const link = el("a", { href: URL.createObjectURL(blob), download: "profiles.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

document.getElementById("import").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data?.profiles) ? data.profiles : data?.fields ? [data] : null;
    if (!list?.length) throw new Error("No profiles in file");
    await save();
    const imported = list.map((item) => normalize({ ...item, id: undefined }));
    for (const item of imported) {
      if (!item.color) item.color = nextColor();
      profiles.push(item);
    }
    editingId = imported[0].id;
    render();
    await save();
    setStatus(`Imported ${imported.length} profile${imported.length === 1 ? "" : "s"}`);
  } catch {
    setStatus("That file isn't a valid profile export");
  }
});

form.addEventListener("input", scheduleSave);
customList.addEventListener("input", scheduleSave);
experienceList?.addEventListener("input", scheduleSave);
experienceList?.addEventListener("change", scheduleSave);
languageList?.addEventListener("input", scheduleSave);
languageList?.addEventListener("change", scheduleSave);
window.addEventListener("pagehide", save);

function syncFirst() {
  const sync = globalThis.raSync?.syncNow();
  if (!sync) return Promise.resolve(null);
  return Promise.race([sync, new Promise((resolve) => setTimeout(() => resolve(null), 4000))]);
}

async function load() {
  const restored = await Promise.race([
    Promise.resolve(globalThis.raBackup?.restoreIfEmpty() ?? false).catch(() => false),
    new Promise((resolve) => setTimeout(() => resolve(false), 5000)),
  ]);
  const synced = await syncFirst();
  if (synced?.error) showProblem(`Couldn't sync with the cloud: ${synced.error}. Your changes still save on this Mac.`);
  const data = await store.get(["profiles", "activeProfileId", "profile"]);
  profiles = Array.isArray(data.profiles) ? data.profiles.map(normalize) : [];
  const migrating = profiles.length === 0 && data.profile;
  if (migrating) profiles = [normalize({ ...data.profile, name: "Default" })];
  if (profiles.length === 0) profiles = [normalize({ name: "Default" })];
  const needsColor = profiles.some((item) => !item.color);
  profiles.forEach((item, index) => {
    if (!item.color) item.color = PALETTE[index % PALETTE.length].color;
  });
  activeProfileId = profiles.some((item) => item.id === data.activeProfileId) ? data.activeProfileId : profiles[0].id;
  editingId = activeProfileId;
  render();
  if (migrating || needsColor) await save();
  if (migrating) {
    await store.remove("profile");
  }
  if (restored) {
    setStatus("Restored from backup");
    showProblem("Safari had lost your profiles, so they were restored from the backup kept in the Resume Autofill app.");
    problemEl.classList.add("restored");
  }
}

window.addEventListener("error", (event) => showProblem(`Something broke on this page, so changes may not save: ${event.message}`));
window.addEventListener("unhandledrejection", (event) =>
  showProblem(`Something broke on this page, so changes may not save: ${event.reason?.message ?? event.reason}`),
);

const runningVersion = api?.runtime?.getManifest?.().version;
if (runningVersion) {
  document.querySelector("header .sub")?.append(el("span", { class: "version", text: ` Version ${runningVersion}.` }));
}

if (pageIsCurrent) {
  buildForm();
  load();
} else {
  showProblem(
    "Safari is showing an old copy of this page, so changes can't be saved. Quit Safari completely (Cmd+Q), reopen it, then open Edit profiles again.",
  );
}
