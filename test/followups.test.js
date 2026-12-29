const assert = require("node:assert/strict");

require("../extension/followups.js");

const { ago, isDue, due, followedUp, snoozed, lastContact } = globalThis.raFollowUps;
const now = new Date(2026, 11, 25, 9);
const day = (count, hour = 9) => new Date(2026, 11, 25 - count, hour).toISOString();
const applied = (count, extra = {}) => ({ status: "applied", appliedAt: day(count), lastFilledAt: day(count), ...extra });

const tests = {
  "due after two weeks, not before"() {
    assert.equal(isDue(applied(13), now), false);
    assert.equal(isDue(applied(14, { appliedAt: day(14, 23) }), now), true);
    assert.equal(isDue(applied(40), now), true);
  },
  "only applications still waiting on a reply"() {
    for (const status of ["filled", "interviewing", "offer", "rejected"]) {
      assert.equal(isDue(applied(30, { status }), now), false);
    }
  },
  "older applications without an applied date use the last fill"() {
    assert.equal(isDue({ status: "applied", appliedAt: null, lastFilledAt: day(20) }, now), true);
    assert.equal(isDue({ status: "applied" }, now), false);
  },
  "following up waits another two weeks"() {
    const item = applied(30, followedUp(now));
    assert.equal(isDue(item, now), false);
    assert.equal(isDue(item, new Date(2027, 0, 7, 9)), false);
    assert.equal(isDue(item, new Date(2027, 0, 8, 9)), true);
  },
  "remind me later comes back after a week"() {
    const item = applied(30, snoozed(now));
    assert.equal(isDue(item, new Date(2026, 11, 31, 23)), false);
    assert.equal(isDue(item, new Date(2027, 0, 1, 8)), true);
  },
  "applying again restarts the wait"() {
    const item = applied(3, { followedUpAt: day(20) });
    assert.equal(lastContact(item), item.appliedAt);
    assert.equal(isDue(item, now), false);
  },
  "says how long ago in words"() {
    const words = [[0, "today"], [1, "yesterday"], [13, "13 days ago"], [14, "2 weeks ago"], [70, "2 months ago"]];
    for (const [days, text] of words) assert.equal(ago(day(days), now), text);
    assert.equal(ago(null, now), "");
  },
  "most recent applications come first"() {
    const list = due([applied(40), applied(5), applied(15), applied(20)], now);
    assert.deepEqual(list.map((item) => item.appliedAt), [day(15), day(20), day(40)]);
    assert.deepEqual(due(undefined, now), []);
  },
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try {
    test();
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}\n     ${error.message}`);
  }
}
process.exitCode = failed ? 1 : 0;
