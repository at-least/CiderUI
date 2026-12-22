globalThis.tokens = async function tokens(spec, file, handBack) {
  const byCodeUnit = (a, b) => Number(a > b) - Number(a < b);
  const names = new Set();
  const walk = (rules) => {
    for (const r of rules) {
      if (r.cssRules) {
        walk(r.cssRules);
      }
      if (r.selectorText === ":root") {
        for (const p of r.style) {
          if (p.startsWith("--tb-")) {
            names.add(p);
          }
        }
      }
    }
  };
  for (const s of document.styleSheets) {
    walk(s.cssRules);
  }
  const excludes = spec.exclude.map((e) => new RegExp(e));
  const root = getComputedStyle(document.documentElement);
  const read = {};
  for (const n of [...names].toSorted(byCodeUnit)) {
    if (!spec.prefixes.some((p) => n.startsWith(p)) || excludes.some((e) => e.test(n))) {
      continue;
    }
    read[n] = root.getPropertyValue(n).trim();
  }
  const text = `${JSON.stringify(await handBack("tokens", read, spec, tokens), null, 1)}\n`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  return { count: Object.keys(read).length, bytes: text.length };
};
