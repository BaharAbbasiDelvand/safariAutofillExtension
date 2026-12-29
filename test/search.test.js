const assert = require("node:assert/strict");

require("../extension/search.js");

const { matches } = globalThis.raSearch;
const item = { company: "Café Bleu", role: "Front End Developer", notes: "Recruiter is Sam\nCall Tuesday", site: "Workday" };

const tests = {
  "looks in the company, role, notes and job site"() {
    for (const query of ["bleu", "developer", "tuesday", "workday"]) assert.equal(matches(item, query), true);
    assert.equal(matches(item, "designer"), false);
  },
  "ignores capitals, accents and extra spaces"() {
    assert.equal(matches(item, "  CAFE   bleu "), true);
    assert.equal(matches({ company: "Cafe" }, "café"), true);
  },
  "needs every word, in any order"() {
    assert.equal(matches(item, "developer cafe"), true);
    assert.equal(matches(item, "developer acme"), false);
  },
  "treats symbols as plain text"() {
    assert.equal(matches({ role: "C++ Developer (Remote)" }, "c++ (rem"), true);
    assert.equal(matches(item, ".*"), false);
  },
  "an empty search matches everything"() {
    assert.equal(matches(item, "   "), true);
    assert.equal(matches({}, ""), true);
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log(`ok - ${name}`);
}
