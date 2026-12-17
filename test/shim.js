const FRONTEND = {
  id: "frontend",
  name: "Frontend",
  fields: {
    firstName: "Jane",
    lastName: "Doe",
    preferredName: "",
    email: "jane.doe@example.com",
    phone: "555-0100",
    pronouns: "she/her",
    address: "1 Main St",
    city: "Toronto",
    state: "Ontario",
    postalCode: "M5V 1A1",
    country: "Canada",
    linkedin: "https://linkedin.com/in/janedoe",
    github: "https://github.com/janedoe",
    portfolio: "",
    website: "https://janedoe.dev",
    currentCompany: "Acme Corp",
    currentTitle: "Software Engineer",
    yearsExperience: "4",
    salaryExpectation: "120000",
    startDate: "2 weeks",
    school: "University of Toronto",
    degree: "Bachelor's",
    major: "Computer Science",
    graduationYear: "2021",
    workAuthorized: "Yes",
    needsSponsorship: "No",
    willingToRelocate: "Yes",
    coverLetter: "Dear hiring team, ...",
    gender: "Decline to self-identify",
    ethnicity: "",
    veteranStatus: "",
    disabilityStatus: "",
  },
  custom: [{ match: "why do you want", answer: "Because the mission matters to me." }],
  blank: ["middleName"],
  experience: [
    {
      title: "Software Engineer",
      company: "Acme Corp",
      location: "Toronto, ON",
      startMonth: "05",
      startYear: "2022",
      endMonth: "",
      endYear: "",
      current: true,
      description: "Built the checkout flow.",
    },
    {
      title: "Junior Developer",
      company: "Globex",
      location: "Ottawa, ON",
      startMonth: "09",
      startYear: "2020",
      endMonth: "04",
      endYear: "2022",
      current: false,
      description: "Maintained internal tools.",
    },
  ],
  languages: [
    { language: "English", level: "native" },
    { language: "French", level: "conversational" },
  ],
  resume: {
    name: "Jane_Doe_Resume.pdf",
    type: "application/pdf",
    dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSBmYWtlIHJlc3VtZQo=",
  },
};

const DATA = structuredClone(FRONTEND);
DATA.id = "data";
DATA.name = "Data";
DATA.fields.currentTitle = "Data Analyst";
DATA.fields.coverLetter = "";
DATA.fields.gender = "";
DATA.custom = [{ match: "why do you want", answer: "I love turning data into decisions." }];
DATA.resume = { ...FRONTEND.resume, name: "Jane_Doe_Data_Resume.pdf" };

const TEST_STORAGE = { profiles: [FRONTEND, DATA], activeProfileId: "frontend", settings: { autoFill: false } };

window.browser = {
  storage: {
    local: {
      get: async (keys) => Object.fromEntries([keys].flat().map((key) => [key, TEST_STORAGE[key]])),
      set: async (items) => {
        Object.assign(TEST_STORAGE, structuredClone(items));
      },
    },
  },
  runtime: {
    onMessage: {
      addListener(listener) {
        window.raListener = listener;
      },
    },
  },
};

window.runFill = (profileId) =>
  new Promise((resolve) => {
    window.raListener({ type: "ra-fill", profileId }, {}, resolve);
  });
