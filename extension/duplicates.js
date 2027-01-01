globalThis.raDuplicates = (() => {
  const followUps = globalThis.raFollowUps;
  const ENDINGS = /(\s+(inc|incorporated|ltd|limited|llc|llp|corp|corporation|co|company|gmbh|plc|canada|usa|careers?|jobs|job board))+$/;
  const NOT_EMPLOYERS = new Set([
    "greenhouse", "lever", "ashby", "ashbyhq", "workday", "myworkdayjobs", "myworkdaysite", "smartrecruiters", "workable", "jobvite",
    "icims", "bamboohr", "rippling", "breezy", "recruitee", "teamtailor", "personio", "applytojob", "jazzhr", "successfactors",
    "taleo", "oraclecloud", "wellfound", "linkedin", "indeed", "glassdoor", "ziprecruiter", "monster", "eluta", "googledocs", "localhost",
    "talentmanagement", "careers", "jobs", "apply", "job",
  ]);

  const STATUS_NAMES = { interviewing: "Interviewing", offer: "Offer", rejected: "Rejected" };
  const JUST_SENT_MS = 60 * 60 * 1000;

  function plain(text) {
    return String(text ?? "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function employer(company) {
    const [name] = String(company ?? "").split(/\s+[-–—|]\s+|\s*\|\s*/);
    const words = plain(name);
    const key = (words.replace(ENDINGS, "") || words).replaceAll(" ", "");
    return key.length < 2 || NOT_EMPLOYERS.has(key) ? "" : key;
  }

  function submitted(item) {
    return Boolean(item?.status) && item.status !== "filled";
  }

  function when(item) {
    return submitted(item) ? followUps.appliedDate(item) : item.lastFilledAt ?? null;
  }

  function justSent(item, now) {
    return submitted(item) && now.getTime() - (Date.parse(when(item) ?? "") || 0) < JUST_SENT_MS;
  }

  function newestFirst(a, b) {
    return (Date.parse(when(b) ?? "") || 0) - (Date.parse(when(a) ?? "") || 0);
  }

  function find(applications, page, now = new Date()) {
    if (!page?.url) return null;
    const items = (Array.isArray(applications) ? applications : []).slice().sort(newestFirst);
    const here = items.find((item) => item.url === page.url);
    if (here && submitted(here) && !justSent(here, now)) return { kind: "job", item: here, more: 0 };

    const key = employer(here?.company) || employer(page.company);
    if (!key) return null;
    const related = items.filter((item) => item !== here && employer(item.company) === key);
    const sent = related.filter((item) => submitted(item) && !justSent(item, now));
    if (sent.length) {
      const role = plain(here?.role || page.role);
      const item = sent.find((entry) => role && plain(entry.role) === role) ?? sent[0];
      return { kind: "company", item, more: sent.length - 1 };
    }
    const started = related.filter((item) => !submitted(item) && followUps.daysSince(item.lastFilledAt, now) > 0);
    return started.length ? { kind: "started", item: started[0], more: started.length - 1 } : null;
  }

  function describe({ kind, item, more }, now = new Date()) {
    const company = item.company || "this company";
    const titles = {
      job: "You already applied to this job",
      company: `You've applied to ${company} before`,
      started: `You started an application for ${company}`,
    };
    const date = followUps.ago(when(item), now);
    const details = [item.role, date && `${kind === "started" ? "Filled" : "Applied"} ${date}`, STATUS_NAMES[item.status], more && `+${more} more`];
    return { title: titles[kind], detail: details.filter(Boolean).join(" · ") };
  }

  return { employer, find, describe };
})();
