globalThis.tokens = async function tokens(spec, file) {
  const byCodeUnit = (a, b) => Number(a > b) - Number(a < b);
  const canon = (x) => {
    if (Array.isArray(x)) {
      return `[${x.map(canon).join(",")}]`;
    }
    if (x && typeof x === "object") {
      return `{${Object.keys(x)
        .toSorted(byCodeUnit)
        .map((k) => `${JSON.stringify(k)}:${canon(x[k])}`)
        .join(",")}}`;
    }
    return JSON.stringify(x);
  };
  const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))];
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
  const result = {
    path: location.pathname
      .replace(/\d{6,}/g, "<app>")
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<team>"),
    window: [innerWidth, innerHeight, devicePixelRatio],
    browser: await (async () => {
      const ua = await navigator.userAgentData.getHighEntropyValues(["fullVersionList"]);
      const chrome = ua.fullVersionList.find((b) => b.brand === "Google Chrome");
      return `chrome ${chrome.version} on ${{ macOS: "darwin", Linux: "linux", Windows: "win32" }[ua.platform] ?? ua.platform}`;
    })(),
    date: new Date().toISOString(),
    tokens: read,
    probesDigest: await sha(canon(spec)),
    readerDigest: await sha(tokens.toString()),
  };
  const text = JSON.stringify({ ...result, sha256: await sha(canon(result)) }, null, 1) + "\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  return { count: Object.keys(read).length, bytes: text.length };
};
