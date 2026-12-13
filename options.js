const api = globalThis.browser ?? globalThis.chrome;

const store = api?.storage?.local
  ? {
      get: (key) => api.storage.local.get(key),
      set: (items) => api.storage.local.set(items),
    }
  : {
      get: async (key) => ({ [key]: JSON.parse(localStorage.getItem(key) ?? "null") }),
      set: async (items) => {
        for (const [key, value] of Object.entries(items)) localStorage.setItem(key, JSON.stringify(value));
      },
    };

const SECTIONS = [
  {
    title: "Basics",
    fields: [
      ["firstName", "First name"],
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

const form = document.getElementById("profile");
const statusEl = document.getElementById("status");
const customList = document.getElementById("custom-list");
const resumeInput = document.getElementById("resume-input");
const resumeName = document.getElementById("resume-name");
const resumeRemove = document.getElementById("resume-remove");

let profile = normalize(null);
let saveTimer;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

function normalize(data) {
  return {
    fields: data?.fields && typeof data.fields === "object" ? { ...data.fields } : {},
    custom: Array.isArray(data?.custom)
      ? data.custom
          .filter((item) => item && typeof item === "object")
          .map((item) => ({ match: String(item.match ?? ""), answer: String(item.answer ?? "") }))
      : [],
    resume: data?.resume?.dataUrl ? data.resume : null,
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
  return el("div", { class: type === "textarea" ? "field wide" : "field" }, [
    el("label", { for: id, text: label }),
    input,
  ]);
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

function renderCustom() {
  customList.replaceChildren(...profile.custom.map(customRow));
}

function renderResume() {
  resumeName.textContent = profile.resume ? profile.resume.name : "No file yet";
  resumeRemove.hidden = !profile.resume;
}

function render() {
  for (const field of form.querySelectorAll("[name]")) field.value = profile.fields[field.name] ?? "";
  renderCustom();
  renderResume();
}

function collect() {
  profile.fields = Object.fromEntries(
    [...form.querySelectorAll("[name]")].map((field) => [field.name, field.value.trim()]),
  );
  profile.custom = [...customList.querySelectorAll(".custom-row")]
    .map((row) => ({
      match: row.querySelector('[data-role="match"]').value.trim(),
      answer: row.querySelector('[data-role="answer"]').value.trim(),
    }))
    .filter((item) => item.match || item.answer);
}

function setStatus(text) {
  statusEl.textContent = text;
}

async function save() {
  clearTimeout(saveTimer);
  collect();
  try {
    await store.set({ profile });
    setStatus("Saved");
  } catch (error) {
    setStatus("Couldn't save");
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

resumeInput.addEventListener("change", async () => {
  const file = resumeInput.files[0];
  resumeInput.value = "";
  if (!file) return;
  if (file.size > MAX_RESUME_BYTES) {
    setStatus("Resume must be under 5 MB");
    return;
  }
  profile.resume = { name: file.name, type: file.type || "application/pdf", dataUrl: await readAsDataUrl(file) };
  renderResume();
  await save();
});

resumeRemove.addEventListener("click", async () => {
  profile.resume = null;
  renderResume();
  await save();
});

document.getElementById("custom-add").addEventListener("click", () => {
  const row = customRow();
  customList.append(row);
  row.querySelector("input").focus();
});

document.getElementById("export").addEventListener("click", async () => {
  await save();
  const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
  const link = el("a", { href: URL.createObjectURL(blob), download: "profile.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

document.getElementById("import").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    profile = normalize(JSON.parse(await file.text()));
    render();
    await save();
    setStatus("Imported");
  } catch {
    setStatus("That file isn't a valid profile");
  }
});

form.addEventListener("input", scheduleSave);
customList.addEventListener("input", scheduleSave);
window.addEventListener("pagehide", save);

buildForm();
store.get("profile").then(({ profile: stored }) => {
  profile = normalize(stored);
  render();
});
