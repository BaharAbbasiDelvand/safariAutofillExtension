const assert = require("node:assert/strict");

require("../extension/job-title.js");

const { clean, pick, repair } = globalThis.raJobTitle;

const tests = {
  "drops buttons and page names around the title"() {
    assert.equal(clean("Apply now | Frontend Developer (TypeScript, React) – Remote within Canada"), "Frontend Developer (TypeScript, React) – Remote within Canada");
    assert.equal(clean("Sign Up – Data Analyst"), "Data Analyst");
    assert.equal(clean("Software Engineer | Careers"), "Software Engineer");
    assert.equal(clean("Apply: Web Developer - Job Details"), "Web Developer");
  },
  "drops the company name"() {
    assert.equal(clean("Apply now | PwC Canada | Senior Associate", "PwC"), "Senior Associate");
    assert.equal(clean("Software Engineer - Acme", "Acme"), "Software Engineer");
    assert.equal(clean("Job application for UI Engineer at Birch Labs", "Birch Labs"), "UI Engineer");
    assert.equal(clean("Product Designer | Acme Careers", "Other"), "Product Designer");
  },
  "leaves real titles alone"() {
    for (const title of [
      "Software Engineer",
      "Frontend Developer - Remote",
      "Full-Stack Developer",
      "Software Engineer, Careers Platform",
      "Engineer II: Payments",
      "Application Developer",
      "Career Coach",
      "Analyst at Large",
      "Shopify Developer",
      "Registration Clerk",
      "Développeur | Équipe Web",
    ]) assert.equal(clean(title, "Shopify"), title);
  },
  "finds no title when there is none"() {
    for (const title of ["Apply now", "Sign Up – Altis Job Board", "Apply now | PwC Canada", "Careers at PwC", "", null]) {
      assert.equal(clean(title, "PwC"), "");
    }
  },
  "uses the first page text with a title in it"() {
    assert.equal(pick(["Apply now", "", "Sign In | QA Tester"]), "QA Tester");
    assert.equal(pick(["Sign up", "Careers"]), "");
  },
  "repairs saved titles once and keeps the original"() {
    const item = { id: "a", company: "Acme", role: "Apply now | QA Tester" };
    const fixed = repair(item);
    assert.deepEqual(fixed, { id: "a", company: "Acme", role: "QA Tester", pageTitle: "Apply now | QA Tester" });
    assert.equal(repair(fixed), fixed);
  },
  "does not touch edited or unknown titles"() {
    for (const item of [
      { company: "Acme", role: "Apply now | QA Tester", editedAt: "2026-12-01T00:00:00.000Z" },
      { company: "Altis", role: "Sign Up – Altis Job Board" },
      { company: "Acme", role: "" },
    ]) assert.equal(repair(item), item);
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log(`ok - ${name}`);
}
