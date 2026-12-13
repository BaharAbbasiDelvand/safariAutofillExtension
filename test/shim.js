const TEST_PROFILE = {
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
  resume: {
    name: "Jane_Doe_Resume.pdf",
    type: "application/pdf",
    dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSBmYWtlIHJlc3VtZQo=",
  },
};

window.browser = {
  storage: {
    local: {
      get: async () => ({ profile: TEST_PROFILE, settings: { autoFill: false } }),
      set: async () => {},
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

window.runFill = () =>
  new Promise((resolve) => {
    window.raListener({ type: "ra-fill" }, {}, resolve);
  });
