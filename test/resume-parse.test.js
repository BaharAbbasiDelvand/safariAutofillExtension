const assert = require("node:assert/strict");
const parse = require("../extension/resume-parse.js");

const results = [];
function test(name, run) {
  try {
    run();
    results.push(`ok   ${name}`);
  } catch (error) {
    results.push(`FAIL ${name}\n     ${error.message.split("\n").join("\n     ")}`);
    process.exitCode = 1;
  }
}

const classic = `Jane Doe
Toronto, ON | (416) 555-0199 | jane.doe@example.com | linkedin.com/in/janedoe | github.com/janedoe
EXPERIENCE
Software Engineer, Acme Corp | Toronto, ON    May 2022 – Present
• Built the checkout flow used by 2M shoppers.
• Cut page load time by 40% by splitting bundles and caching
responses at the edge.
Globex Inc. | Ottawa, ON
Junior Developer    Sep 2020 – Apr 2022
• Maintained internal tools.
EDUCATION
University of Toronto    2016 – 2020
BSc in Computer Science, Minor in Statistics
LANGUAGES
English (Native), French (Intermediate), Spanish – basic
SKILLS
Languages: Python, Java, TypeScript`;

const numeric = `JOHN Q SMITH
Austin, TX • john.smith@example.org • +1 512 555 0142
WORK HISTORY
DATA ANALYST - Initech                                  05/2019 - Present
- Wrote SQL reports for finance.
Intern, Hooli
06/2018 - 08/2018
- Cleaned survey data.
EDUCATION
Texas State University
Bachelor of Science in Statistics, 2019
SKILLS
Languages: English (fluent), Persian (native), R, SQL`;

test("classic: contact details", () => {
  const { fields } = parse(classic);
  assert.equal(fields.firstName, "Jane");
  assert.equal(fields.lastName, "Doe");
  assert.equal(fields.email, "jane.doe@example.com");
  assert.equal(fields.phone, "(416) 555-0199");
  assert.equal(fields.city, "Toronto");
  assert.equal(fields.state, "Ontario");
  assert.equal(fields.country, "Canada");
  assert.equal(fields.linkedin, "https://linkedin.com/in/janedoe");
  assert.equal(fields.github, "https://github.com/janedoe");
  assert.equal(fields.website, undefined);
});

test("classic: jobs", () => {
  const { experience, fields } = parse(classic);
  assert.equal(experience.length, 2);
  assert.deepEqual(
    experience.map(({ title, company, location, startMonth, startYear, endMonth, endYear, current }) => ({
      title, company, location, startMonth, startYear, endMonth, endYear, current,
    })),
    [
      { title: "Software Engineer", company: "Acme Corp", location: "Toronto, ON", startMonth: "05", startYear: "2022", endMonth: "", endYear: "", current: true },
      { title: "Junior Developer", company: "Globex Inc.", location: "Ottawa, ON", startMonth: "09", startYear: "2020", endMonth: "04", endYear: "2022", current: false },
    ],
  );
  assert.equal(
    experience[0].description,
    "• Built the checkout flow used by 2M shoppers.\n• Cut page load time by 40% by splitting bundles and caching responses at the edge.",
  );
  assert.equal(fields.currentCompany, "Acme Corp");
  assert.equal(fields.currentTitle, "Software Engineer");
});

test("classic: education", () => {
  const { fields } = parse(classic);
  assert.equal(fields.school, "University of Toronto");
  assert.equal(fields.degree, "BSc");
  assert.equal(fields.major, "Computer Science");
  assert.equal(fields.graduationYear, "2020");
});

test("classic: spoken languages, not programming ones", () => {
  assert.deepEqual(parse(classic).languages, [
    { language: "English", level: "native" },
    { language: "French", level: "conversational" },
    { language: "Spanish", level: "basic" },
  ]);
});

test("numeric dates and all-caps name", () => {
  const { fields, experience } = parse(numeric);
  assert.equal(fields.firstName, "John");
  assert.equal(fields.lastName, "Q Smith");
  assert.equal(fields.email, "john.smith@example.org");
  assert.equal(fields.phone, "+1 512 555 0142");
  assert.equal(fields.state, "Texas");
  assert.equal(fields.country, "United States");
  assert.equal(experience.length, 2);
  assert.equal(experience[0].title, "DATA ANALYST");
  assert.equal(experience[0].company, "Initech");
  assert.equal(experience[0].startMonth, "05");
  assert.equal(experience[0].current, true);
  assert.equal(experience[1].title, "Intern");
  assert.equal(experience[1].company, "Hooli");
  assert.equal(experience[1].endMonth, "08");
  assert.equal(experience[1].endYear, "2018");
});

test("numeric: education and languages from a skills line", () => {
  const { fields, languages } = parse(numeric);
  assert.equal(fields.school, "Texas State University");
  assert.equal(fields.degree, "Bachelor of Science");
  assert.equal(fields.major, "Statistics");
  assert.equal(fields.graduationYear, "2019");
  assert.deepEqual(languages, [
    { language: "English", level: "fluent" },
    { language: "Persian", level: "native" },
  ]);
});

test("links from the PDF beat plain text", () => {
  const { fields } = parse("Jane Doe\nLinkedIn | GitHub | Portfolio\nEXPERIENCE", [
    "https://www.janedoe.dev/",
    "https://www.linkedin.com/in/jane-doe-123/",
    "https://github.com/janedoe/some-project",
    "mailto:jane@example.com",
    "https://www.credly.com/badges/abc/public_url",
  ]);
  assert.equal(fields.website, "https://www.janedoe.dev");
  assert.equal(fields.linkedin, "https://www.linkedin.com/in/jane-doe-123");
  assert.equal(fields.github, "https://github.com/janedoe");
  assert.equal(fields.email, "jane@example.com");
});

test("empty input", () => {
  assert.deepEqual(parse(""), { fields: {}, experience: [], languages: [] });
});

console.log(results.join("\n"));
