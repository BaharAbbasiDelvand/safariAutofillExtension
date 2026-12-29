globalThis.raJobTitle = (() => {
  const SEPARATOR = /(\s*[|–—·•»]\s*|\s+-\s+|\s*:\s+)/;
  const ACTIONS =
    /^(apply|apply (now|here|online|today)|easy apply|start (your )?application|(job |online )?application( form)?|submit (your )?application|sign ?(up|in)|log ?in|register|registration|create (an |your )?account|my account|home|welcome|workday|careers?|career (site|page|portal|opportunities)|jobs?|job (search|board|details?|description|posting|opportunities)|current openings|open positions)$/i;
  const SITE_WORDS = /\b(careers?|job ?board|jobs|job site|career portal|hiring portal)$|^(careers|jobs|life|work(ing)?) (at|with)\b/i;
  const ROLE_WORDS =
    /\b(engineer(ing)?|developer|programmer|designer|analyst|manager|director|lead|architect|scientist|specialist|consultant|associate|assistant|coordinator|administrator|technician|representative|advisor|intern(ship)?|co-?op|student|officer|recruiter|writer|editor|researcher|accountant|nurse|teacher|support|sales|marketing|operations|product|software|data|fellow|trainee|apprentice|graduate|head|president|clerk|cashier|supervisor|tester|qa|devops|sre)\b/i;
  const PREFIX = /^(job application for|application for|apply for|apply to|applying for)( the)?( position of| role of)?\s+/i;

  function tidy(text) {
    return String(text ?? "").replace(/\s+/g, " ").trim();
  }

  function compact(text) {
    return tidy(text).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  }

  function namesCompany(part, company) {
    const name = compact(company);
    if (name.length < 2) return false;
    if (compact(part) === name) return true;
    const extra = tidy(part).split(" ").length - tidy(company).split(" ").length;
    return name.length > 2 && compact(part).startsWith(name) && extra <= 2 && !ROLE_WORDS.test(part);
  }

  function isJunk(part, company) {
    if (!part || ACTIONS.test(part)) return true;
    if (SITE_WORDS.test(part) && !ROLE_WORDS.test(part)) return true;
    return namesCompany(part, company);
  }

  function clean(title, company = "") {
    const pieces = tidy(title).split(SEPARATOR);
    while (pieces.length && isJunk(pieces[0].trim(), company)) pieces.splice(0, 2);
    while (pieces.length && isJunk(pieces.at(-1).trim(), company)) pieces.splice(-2, 2);
    let role = pieces.join("").replace(PREFIX, "");
    const at = role.toLowerCase().lastIndexOf(" at ");
    if (at > 0 && namesCompany(role.slice(at + 4), company)) role = role.slice(0, at);
    return isJunk(role.trim(), company) ? "" : role.trim();
  }

  function pick(titles, company = "") {
    for (const title of titles) {
      const role = clean(title, company);
      if (role) return role;
    }
    return "";
  }

  function repair(item) {
    if (!item?.role || item.editedAt) return item;
    const role = clean(item.role, item.company);
    return role && role !== tidy(item.role) ? { ...item, role, pageTitle: item.role } : item;
  }

  return { clean, pick, repair };
})();
