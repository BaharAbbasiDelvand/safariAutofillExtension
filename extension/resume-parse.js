globalThis.raParseResume = (() => {
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
  const POINT = `(?:${MONTH}\\s+(\\d{4})|(\\d{1,2})\\/(\\d{4})|(\\d{4}))`;
  const END = `(?:(present|current|now|today)|${POINT})`;
  const RANGE = new RegExp(`${POINT}\\s*(?:–|—|-|to|until)\\s*${END}`, "i");
  const BULLET = /^[•▪◦●○■□➢►‣⁃∙*·-]\s*/;
  const SEPARATOR = /\s+[|•·–—]\s+|\s{2,}|\t|\s+-\s+/;

  const TITLE_WORDS =
    "engineer|developer|programmer|intern|internship|analyst|manager|designer|scientist|assistant|lead|consultant|specialist|coordinator|associate|director|researcher|architect|administrator|technician|officer|representative|tutor|teacher|instructor|volunteer|president|founder|co-?founder|head|cashier|clerk|supervisor|advisor|agent|editor|writer|accountant|nurse|owner|member|fellow|student";
  const TITLE = new RegExp(`\\b(${TITLE_WORDS})\\b`, "i");

  const SECTIONS = [
    ["experience", /^(relevant |professional |work |industry |employment |career )?(experience|history|employment)( history)?$/],
    ["education", /^education( (and|&) (training|certifications?))?$|^academic (background|history)$/],
    ["languages", /^(spoken )?languages?$|^language (skills|proficiency)$/],
    ["skills", /skills|technologies|tools|competencies/],
    ["projects", /projects?$/],
    ["other", /^(summary|profile|objective|about( me)?|certifications?|awards?( (and|&) honou?rs)?|honou?rs|volunteer(ing)?( experience)?|leadership|activities|interests|publications|references|achievements|extracurriculars?|courses?|coursework)$/],
  ];

  const HUMAN_LANGUAGES = [
    "English", "French", "Spanish", "Portuguese", "Italian", "German", "Dutch", "Swedish", "Norwegian", "Danish",
    "Finnish", "Icelandic", "Polish", "Czech", "Slovak", "Hungarian", "Romanian", "Bulgarian", "Greek", "Turkish",
    "Russian", "Ukrainian", "Serbian", "Croatian", "Bosnian", "Slovenian", "Albanian", "Armenian", "Georgian",
    "Persian", "Farsi", "Dari", "Pashto", "Kurdish", "Arabic", "Hebrew", "Urdu", "Hindi", "Punjabi", "Bengali",
    "Gujarati", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Sinhala", "Nepali", "Mandarin", "Cantonese",
    "Chinese", "Japanese", "Korean", "Vietnamese", "Thai", "Lao", "Khmer", "Burmese", "Malay", "Indonesian",
    "Tagalog", "Filipino", "Swahili", "Amharic", "Somali", "Yoruba", "Igbo", "Hausa", "Zulu", "Afrikaans",
    "Azerbaijani", "Kazakh", "Uzbek", "Mongolian", "Tigrinya", "Haitian Creole", "Catalan", "Basque", "Galician",
    "Irish", "Welsh", "Latvian", "Lithuanian", "Estonian", "Maltese", "ASL", "American Sign Language",
  ];

  const LEVEL_WORDS = [
    ["native", /native|bilingual|mother tongue|first language/],
    ["fluent", /fluent|full professional|advanced|proficient|c2|c1/],
    ["professional", /professional|upper[- ]intermediate|b2/],
    ["conversational", /conversational|intermediate|limited working|working knowledge|b1/],
    ["basic", /basic|beginner|elementary|novice|a1|a2/],
  ];

  const REGIONS = {
    AB: ["Alberta", "Canada"], BC: ["British Columbia", "Canada"], MB: ["Manitoba", "Canada"],
    NB: ["New Brunswick", "Canada"], NL: ["Newfoundland and Labrador", "Canada"], NS: ["Nova Scotia", "Canada"],
    NT: ["Northwest Territories", "Canada"], NU: ["Nunavut", "Canada"], ON: ["Ontario", "Canada"],
    PE: ["Prince Edward Island", "Canada"], QC: ["Quebec", "Canada"], SK: ["Saskatchewan", "Canada"],
    YT: ["Yukon", "Canada"], AL: ["Alabama"], AK: ["Alaska"], AZ: ["Arizona"], AR: ["Arkansas"], CA: ["California"],
    CO: ["Colorado"], CT: ["Connecticut"], DE: ["Delaware"], DC: ["District of Columbia"], FL: ["Florida"],
    GA: ["Georgia"], HI: ["Hawaii"], ID: ["Idaho"], IL: ["Illinois"], IN: ["Indiana"], IA: ["Iowa"], KS: ["Kansas"],
    KY: ["Kentucky"], LA: ["Louisiana"], ME: ["Maine"], MD: ["Maryland"], MA: ["Massachusetts"], MI: ["Michigan"],
    MN: ["Minnesota"], MS: ["Mississippi"], MO: ["Missouri"], MT: ["Montana"], NE: ["Nebraska"], NV: ["Nevada"],
    NH: ["New Hampshire"], NJ: ["New Jersey"], NM: ["New Mexico"], NY: ["New York"], NC: ["North Carolina"],
    ND: ["North Dakota"], OH: ["Ohio"], OK: ["Oklahoma"], OR: ["Oregon"], PA: ["Pennsylvania"], RI: ["Rhode Island"],
    SC: ["South Carolina"], SD: ["South Dakota"], TN: ["Tennessee"], TX: ["Texas"], UT: ["Utah"], VT: ["Vermont"],
    VA: ["Virginia"], WA: ["Washington"], WV: ["West Virginia"], WI: ["Wisconsin"], WY: ["Wyoming"],
  };

  const COUNTRIES = [
    "Canada", "United States", "USA", "US", "United Kingdom", "UK", "England", "Scotland", "Ireland", "Australia",
    "New Zealand", "India", "Pakistan", "Bangladesh", "Iran", "Turkey", "Germany", "France", "Spain", "Portugal",
    "Italy", "Netherlands", "Belgium", "Switzerland", "Austria", "Sweden", "Norway", "Denmark", "Finland", "Poland",
    "Mexico", "Brazil", "Argentina", "Chile", "Colombia", "China", "Japan", "South Korea", "Singapore", "Philippines",
    "Vietnam", "Indonesia", "Malaysia", "Nigeria", "Kenya", "South Africa", "Egypt", "UAE", "United Arab Emirates",
    "Saudi Arabia", "Israel", "Remote",
  ].map((name) => name.toLowerCase());
  const REGION_NAMES = new Set(Object.values(REGIONS).map(([name]) => name.toLowerCase()));

  const LINK_SKIP = /credly|youracclaim|acclaim\.com|coursera|udemy|leetcode|hackerrank|kaggle|medium\.com|google\.com|mailto:|tel:/i;

  function clean(text) {
    return String(text ?? "").replace(/\s+/g, " ").trim();
  }

  function headingOf(line) {
    const text = clean(line).replace(/[:：]$/, "");
    if (!text || text.length > 40 || /[.@|]/.test(text)) return null;
    const letters = text.replace(/[^A-Za-z]/g, "");
    const shouty = letters && letters === letters.toUpperCase();
    const key = text.toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ");
    for (const [name, pattern] of SECTIONS) {
      if (pattern.test(key) && (shouty || key.split(" ").length <= 3)) return name;
    }
    return null;
  }

  function monthNumber(name) {
    const index = MONTHS.indexOf(String(name ?? "").slice(0, 3).toLowerCase());
    return index < 0 ? "" : String(index + 1).padStart(2, "0");
  }

  function readPoint(parts) {
    const [name, year, numericMonth, numericYear, bareYear] = parts;
    if (year) return { month: monthNumber(name), year };
    if (numericYear) {
      const month = Number(numericMonth);
      return { month: month >= 1 && month <= 12 ? String(month).padStart(2, "0") : "", year: numericYear };
    }
    return { month: "", year: bareYear ?? "" };
  }

  function readRange(text) {
    const match = String(text).match(RANGE);
    if (!match) return null;
    const start = readPoint(match.slice(1, 6));
    const current = Boolean(match[6]);
    const end = current ? { month: "", year: "" } : readPoint(match.slice(7, 12));
    return { start, end, current, text: match[0] };
  }

  function splitLocation(text) {
    const parts = clean(text).split(/\s*,\s*/).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) return null;
    if (!parts.every((part) => /^[A-Za-zÀ-ÿ .'-]{2,30}$/.test(part))) return null;
    if (parts.some((part) => TITLE.test(part))) return null;
    const [city, region, country] = parts;
    const known = REGIONS[region.toUpperCase()] ?? (REGION_NAMES.has(region.toLowerCase()) ? [region] : null);
    const regionIsCountry = COUNTRIES.includes(region.toLowerCase());
    const countryKnown = country && COUNTRIES.includes(country.toLowerCase());
    if (!known && !regionIsCountry && !countryKnown) return null;
    if (regionIsCountry && !country) return { city, state: "", country: region };
    const fullName = known?.[0] ?? region;
    const inCanada = Object.values(REGIONS).some(([name, nation]) => name === fullName && nation === "Canada");
    return {
      city,
      state: fullName,
      country: country ?? (inCanada ? "Canada" : known ? "United States" : ""),
    };
  }

  function findLocation(lines) {
    for (const line of lines) {
      const labelled = line.match(/^(?:location|address|based in)\s*[:：]\s*(.+)$/i);
      if (labelled) {
        const found = splitLocation(labelled[1]);
        if (found) return found;
      }
    }
    for (const line of lines.slice(0, 6)) {
      for (const piece of line.split(/\s*[|•·]\s*/)) {
        const found = splitLocation(piece);
        if (found) return found;
      }
    }
    return null;
  }

  function findName(lines) {
    for (const line of lines.slice(0, 4)) {
      const text = clean(line);
      if (headingOf(text) || /[@\d|:/]/.test(text)) continue;
      const words = text.split(" ");
      if (words.length < 2 || words.length > 5) continue;
      if (!words.every((word) => /^[A-ZÀ-Ý][A-Za-zÀ-ÿ'’.-]*$/.test(word) || /^[A-ZÀ-Ý'’.-]+$/.test(word))) continue;
      const titled = words.map((word) =>
        word === word.toUpperCase() ? word.charAt(0) + word.slice(1).toLowerCase() : word,
      );
      return { firstName: titled[0], lastName: titled.slice(1).join(" ") };
    }
    return null;
  }

  function findPhone(text) {
    for (const match of text.matchAll(/(\+?\(?\d[\d\s().-]{7,18}\d)/g)) {
      const digits = match[1].replace(/\D/g, "");
      if (digits.length >= 10 && digits.length <= 15 && !/^(19|20)\d\d\s*[–-]/.test(match[1])) return clean(match[1]);
    }
    return "";
  }

  function normalizeUrl(url) {
    const text = clean(url).replace(/[),.;]+$/, "");
    return /^https?:\/\//i.test(text) ? text : `https://${text}`;
  }

  const SITE = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|ca|net|org|dev|me|io|co|app|site|xyz|tech|ai|design|page|us|uk|art|blog|online|studio)\/?$/i;

  function findLinks(text, headerText, links) {
    const textUrls = text.match(/(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s|,)]*)?/gi) ?? [];
    const headerUrls = headerText.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, " ").match(/(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?/gi) ?? [];
    const all = [...links, ...textUrls];
    const linkedin = all.find((url) => /linkedin\.com\/in\/[\w%-]+/i.test(url));
    const githubUser = all.map((url) => url.match(/github\.com\/([\w-]+)/i)?.[1]).find(Boolean);
    const website = [...links, ...headerUrls].find(
      (url) => !/linkedin\.com|github\.com/i.test(url) && !LINK_SKIP.test(url) && SITE.test(url),
    );
    return {
      linkedin: linkedin ? normalizeUrl(linkedin.match(/^.*?linkedin\.com\/in\/[\w%-]+/i)[0]) : "",
      github: githubUser ? `https://github.com/${githubUser}` : "",
      website: website ? normalizeUrl(website).replace(/\/$/, "") : "",
    };
  }

  const CONTACT_LINE = /^(e-?mail|phone|tel|mobile|cell|location|address|website|portfolio|linkedin|github)\s*[:：]|@[\w-]+\.[a-z]/i;

  function splitSections(lines) {
    const sections = { header: [] };
    let current = "header";
    for (const line of lines) {
      const heading = headingOf(line);
      if (heading) {
        current = heading;
        sections[current] ??= [];
        continue;
      }
      sections[current] ??= [];
      if (current !== "header" && CONTACT_LINE.test(line)) continue;
      sections[current].push(line);
    }
    return sections;
  }

  function isBullet(line) {
    return BULLET.test(line);
  }

  function endsSentence(line) {
    return /[.;:]$/.test(line);
  }

  function titleFrom(piece) {
    const match = piece.match(new RegExp(`^(.*?\\b(?:${TITLE_WORDS})\\b(?:\\s+(?:I{1,3}|IV|[1-3]|intern))?)`, "i"));
    return clean(match ? match[1] : piece);
  }

  function parseHeader(lines) {
    let range = null;
    let place = "";
    const pieces = [];
    for (const line of lines) {
      const found = readRange(line);
      let rest = line;
      if (found) {
        range = range ?? found;
        rest = rest.replace(found.text, " ");
      }
      for (let piece of rest.split(SEPARATOR)) {
        piece = clean(piece).replace(/^[,(]+|[,)]+$/g, "");
        if (!piece) continue;
        if (/^remote$/i.test(piece) || splitLocation(piece)) {
          place = place || piece;
          continue;
        }
        pieces.push(piece);
      }
    }
    const titleIndex = pieces.findIndex((piece) => TITLE.test(piece));
    const title = titleIndex >= 0 ? titleFrom(pieces[titleIndex]) : pieces[1] ?? "";
    const leftover =
      titleIndex >= 0
        ? clean(pieces[titleIndex].replace(title, " ")).replace(/^(,|@|at\b|-|–)\s*|\s*(,|@|-|–)$/gi, "").trim()
        : "";
    const company = pieces.find((piece, index) => index !== titleIndex && piece !== title) ?? leftover;
    return { title, company, location: place, range };
  }

  function parseExperience(lines) {
    const hasRange = lines.map((line) => Boolean(readRange(line)));
    const isHeader = lines.map((line, index) => {
      if (isBullet(line)) return false;
      if (hasRange[index]) return true;
      if (hasRange[index + 1] && !endsSentence(line) && line.length <= 90) return true;
      return (
        hasRange[index + 2] &&
        !isBullet(lines[index + 1] ?? "") &&
        !endsSentence(line) &&
        !endsSentence(lines[index + 1] ?? "") &&
        line.length <= 90
      );
    });

    const jobs = [];
    let headerLines = [];
    let job = null;
    const finishHeader = () => {
      if (!headerLines.length) return;
      const parsed = parseHeader(headerLines);
      headerLines = [];
      if (!parsed.range && !parsed.title) return;
      job = {
        title: parsed.title,
        company: parsed.company,
        location: parsed.location,
        startMonth: parsed.range?.start.month ?? "",
        startYear: parsed.range?.start.year ?? "",
        endMonth: parsed.range?.current ? "" : parsed.range?.end.month ?? "",
        endYear: parsed.range?.current ? "" : parsed.range?.end.year ?? "",
        current: Boolean(parsed.range?.current),
        bullets: [],
      };
      jobs.push(job);
    };

    lines.forEach((line, index) => {
      if (isHeader[index]) {
        if (headerLines.length && !hasRange[index - 1] && hasRange.slice(index - headerLines.length, index).some(Boolean)) {
          finishHeader();
        }
        headerLines.push(line);
        if (hasRange[index] && !isHeader[index + 1]) finishHeader();
        return;
      }
      finishHeader();
      if (!job) return;
      if (isBullet(line) || !job.bullets.length) job.bullets.push(clean(line.replace(BULLET, "")));
      else job.bullets[job.bullets.length - 1] += ` ${clean(line)}`;
    });
    finishHeader();

    return jobs.map(({ bullets, ...rest }) => ({
      ...rest,
      description: bullets.filter(Boolean).map((bullet) => `• ${bullet}`).join("\n"),
    }));
  }

  function parseEducation(lines) {
    const text = lines.join("\n");
    const schoolLine = lines.find((line) => /universit|college|institute|polytechnic|academy|école|school/i.test(line));
    const school = schoolLine ? clean(schoolLine.replace(RANGE, "").replace(/\b(19|20)\d{2}\b/g, "").split(SEPARATOR)[0]) : "";
    const degreePattern =
      /\b(Bachelor|Master|Doctor|Associate)(?:['’]s)?(?: of (?:[A-Z][a-z]+)(?: (?:[A-Z][a-z]+|and|in|of))*?(?= \(|,| in | Honou?rs|$| -))?|\b(B\.?A\.?Sc\.?|B\.?Sc\.?|B\.?Eng\.?|B\.?Comm?\.?|B\.?B\.?A\.?|B\.?A\.?|B\.?S\.?|M\.?Sc\.?|M\.?Eng\.?|M\.?B\.?A\.?|M\.?A\.?|M\.?S\.?|Ph\.?D\.?|Diploma|Certificate)(?=[\s,]|$)/;
    const degreeLine = lines.find((line) => degreePattern.test(line)) ?? "";
    const degreeMatch = degreeLine.match(degreePattern);
    const degree = degreeMatch ? clean(degreeMatch[0]) : "";
    let major = "";
    if (degreeMatch) {
      major = degreeLine
        .slice(degreeMatch.index + degreeMatch[0].length)
        .replace(/\([^)]*\)/g, " ")
        .replace(/\b(honou?rs|hons\.?|with distinction|cum laude)\b/gi, " ")
        .replace(/^\s*(in|of|,|-|–)\s*/i, "")
        .split(/[,;|]| - | – /)[0];
      major = clean(major.replace(RANGE, "").replace(/\b(19|20)\d{2}\b/g, ""));
    }
    const range = readRange(text);
    const years = [...text.matchAll(/\b(19|20)\d{2}\b/g)].map((match) => Number(match[0]));
    const graduationYear = range && !range.current ? range.end.year : years.length ? String(Math.max(...years)) : "";
    return { school, degree, major, graduationYear };
  }

  function levelOf(text) {
    const lower = text.toLowerCase();
    return LEVEL_WORDS.find(([, pattern]) => pattern.test(lower))?.[0] ?? "";
  }

  function parseLanguages(lines) {
    const found = [];
    const text = lines.join("\n");
    for (const name of HUMAN_LANGUAGES) {
      const pattern = new RegExp(`\\b${name}\\b([^,;\\n•|]{0,40})`, "i");
      const match = text.match(pattern);
      if (!match) continue;
      if (found.some((item) => item.language.toLowerCase() === name.toLowerCase())) continue;
      found.push({ language: name, level: levelOf(match[1] ?? ""), at: match.index });
    }
    return found.sort((a, b) => a.at - b.at).map(({ language, level }) => ({ language, level }));
  }

  function languageLinesOutsideSection(sections) {
    const lines = [];
    for (const [name, list] of Object.entries(sections)) {
      if (name === "languages") continue;
      for (const line of list) {
        const match = line.match(/^(?:spoken )?languages?\s*[:：]\s*(.+)$/i);
        if (match) lines.push(match[1]);
      }
    }
    return lines;
  }

  return function parseResume(text, links = []) {
    const lines = String(text ?? "")
      .replace(/\r/g, "")
      .split("\n")
      .map((line) => line.replace(/\s+$/, "").replace(/^\s+/, ""))
      .filter((line) => line.trim());
    const flat = lines.join("\n");
    const sections = splitSections(lines);

    const fields = {};
    const name = findName(lines);
    if (name) Object.assign(fields, name);
    const email = links.find((link) => /^mailto:/i.test(link))?.slice(7).split("?")[0] || flat.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0];
    if (email) fields.email = email;
    const phone = findPhone(flat);
    if (phone) fields.phone = phone;
    const place = findLocation(lines);
    if (place) {
      fields.city = place.city;
      fields.state = place.state;
      if (place.country) fields.country = place.country;
    }
    for (const [key, value] of Object.entries(findLinks(flat, lines.slice(0, 6).join("\n"), links))) if (value) fields[key] = value;

    const experience = parseExperience(sections.experience ?? []);
    const firstJob = experience[0];
    if (firstJob?.current) {
      if (firstJob.company) fields.currentCompany = firstJob.company;
      if (firstJob.title) fields.currentTitle = firstJob.title;
    }

    if (sections.education?.length) {
      for (const [key, value] of Object.entries(parseEducation(sections.education))) if (value) fields[key] = value;
    }

    const languageSource = [...(sections.languages ?? []), ...languageLinesOutsideSection(sections)];
    const languages = parseLanguages(languageSource);

    return { fields, experience, languages };
  };
})();

if (typeof module !== "undefined") module.exports = globalThis.raParseResume;
