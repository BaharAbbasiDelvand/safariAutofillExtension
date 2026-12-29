globalThis.raFollowUps = (() => {
  const WAIT_DAYS = 14;
  const SNOOZE_DAYS = 7;

  function time(iso) {
    return Date.parse(iso ?? "") || 0;
  }

  function daysSince(iso, now = new Date()) {
    if (!time(iso)) return null;
    const midnight = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
    return Math.max(0, Math.round((midnight(now) - midnight(new Date(iso))) / 86400000));
  }

  function ago(iso, now = new Date()) {
    const days = daysSince(iso, now);
    if (days === null) return "";
    if (days === 0) return "today";
    if (days === 1) return "yesterday";
    if (days < 14) return `${days} days ago`;
    if (days < 61) return `${Math.floor(days / 7)} weeks ago`;
    return `${Math.floor(days / 30.4)} months ago`;
  }

  function appliedDate(item) {
    return item.appliedAt ?? item.lastFilledAt ?? null;
  }

  function lastContact(item) {
    const applied = appliedDate(item);
    return time(item.followedUpAt) > time(applied) ? item.followedUpAt : applied;
  }

  function isDue(item, now = new Date()) {
    if (item?.status !== "applied") return false;
    if (time(item.snoozedUntil) > now.getTime()) return false;
    const days = daysSince(lastContact(item), now);
    return days !== null && days >= WAIT_DAYS;
  }

  function due(items, now = new Date()) {
    return (Array.isArray(items) ? items : [])
      .filter((item) => isDue(item, now))
      .sort((a, b) => time(lastContact(b)) - time(lastContact(a)));
  }

  function followedUp(now = new Date()) {
    return { followedUpAt: now.toISOString() };
  }

  function snoozed(now = new Date()) {
    const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + SNOOZE_DAYS);
    return { snoozedUntil: until.toISOString() };
  }

  return { daysSince, ago, appliedDate, lastContact, isDue, due, followedUp, snoozed };
})();
