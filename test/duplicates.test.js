const assert = require("node:assert/strict");

require("../extension/followups.js");
require("../extension/duplicates.js");

const { describe, employer, find } = globalThis.raDuplicates;
const now = new Date(2026, 11, 29, 12);
const day = (count) => new Date(2026, 11, 29 - count, 9).toISOString();
const item = (url, company, role, status, days) => ({
  url,
  company,
  role,
  status,
  lastFilledAt: day(days),
  appliedAt: status === "filled" ? null : day(days),
});
const page = { url: "https://acme.test/2", company: "Acme", role: "Web Developer" };

const tests = {
  "the same job again"() {
    const here = item(page.url, "Acme", "Web Developer", "applied", 5);
    assert.deepEqual(find([item("https://acme.test/1", "Acme", "QA", "applied", 1), here], page, now), { kind: "job", item: here, more: 0 });
  },
  "another job at the same company, newest first"() {
    const older = item("https://acme.test/1", "Acme Inc.", "QA", "rejected", 30);
    const newer = item("https://acme.test/3", "ACME", "Designer", "applied", 3);
    assert.deepEqual(find([older, newer], page, now), { kind: "company", item: newer, more: 1 });
  },
  "prefers the same role"() {
    const same = item("https://acme.test/1", "Acme", "web developer", "applied", 30);
    const other = item("https://acme.test/3", "Acme", "Designer", "applied", 3);
    assert.equal(find([other, same], page, now).item, same);
  },
  "an unfinished one only counts after today, and only if none were sent"() {
    const started = (days) => item("https://acme.test/1", "Acme", "QA", "filled", days);
    assert.equal(find([started(0)], page, now), null);
    assert.equal(find([started(2)], page, now).kind, "started");
    assert.equal(find([started(2), item("https://acme.test/3", "Acme", "UI", "applied", 9)], page, now).kind, "company");
  },
  "filling the current page is not a duplicate"() {
    assert.equal(find([item(page.url, "Acme", "Web Developer", "filled", 3)], page, now), null);
  },
  "uses the name you gave this application"() {
    const here = item(page.url, "Acme", "Web Developer", "filled", 0);
    const sent = item("https://acme.test/1", "Acme", "QA", "applied", 4);
    assert.equal(find([here, sent], { ...page, company: "Greenhouse" }, now).item, sent);
  },
  "company names match through endings, accents and spacing"() {
    for (const [a, b] of [["PwC Canada", "Pwc"], ["GlobalLogic - Digital Engineering", "Globallogic"], ["Café Bleu Ltd.", "cafe bleu"], ["Birch Labs", "Birchlabs"], ["Acme | Careers", "Acme"]]) {
      assert.equal(employer(a), employer(b));
    }
    assert.notEqual(employer("Delta Health"), employer("Delta"));
    assert.notEqual(employer("Acme"), employer("Acme Robotics"));
  },
  "job boards are not companies"() {
    const board = item("https://www.linkedin.com/jobs/1", "LinkedIn", "QA", "applied", 4);
    assert.equal(find([board], { url: "https://www.linkedin.com/jobs/2", company: "LinkedIn", role: "UI" }, now), null);
    assert.equal(employer("Greenhouse"), "");
  },
  "one sent in the last hour is still the one you're working on"() {
    const sent = (url, minutes) => ({ ...item(url, "Acme", "QA", "applied", 0), appliedAt: new Date(now.getTime() - minutes * 60000).toISOString() });
    assert.equal(find([sent(page.url, 5)], page, now), null);
    assert.equal(find([sent("https://acme.test/1", 5)], page, now), null);
    assert.equal(find([sent(page.url, 90)], page, now).kind, "job");
  },
  "puts the warning into words"() {
    const sent = item("https://acme.test/1", "Acme", "QA", "rejected", 20);
    assert.deepEqual(describe({ kind: "company", item: sent, more: 2 }, now), {
      title: "You've applied to Acme before",
      detail: "QA · Applied 2 weeks ago · Rejected · +2 more",
    });
    const started = item("https://acme.test/1", "", "", "filled", 1);
    assert.deepEqual(describe({ kind: "started", item: started, more: 0 }, now), {
      title: "You started an application for this company",
      detail: "Filled yesterday",
    });
  },
  "nothing to go on"() {
    assert.equal(find(undefined, page, now), null);
    assert.equal(find([item("https://x.test", "", "", "applied", 2)], { url: "https://y.test", company: "", role: "" }, now), null);
    assert.equal(find([item(page.url, "Acme", "QA", "applied", 2)], null, now), null);
  },
};

for (const [name, run] of Object.entries(tests)) {
  run();
  console.log(`ok - ${name}`);
}
