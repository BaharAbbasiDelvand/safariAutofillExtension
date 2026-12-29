globalThis.raSearch = (() => {
  const FIELDS = ["company", "role", "notes", "site"];

  function plain(text) {
    return String(text ?? "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase();
  }

  function matches(item, query) {
    const text = FIELDS.map((field) => plain(item?.[field])).join("\n");
    return plain(query)
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => text.includes(word));
  }

  return { matches };
})();
