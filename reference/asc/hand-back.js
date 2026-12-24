globalThis.handBack = async function handBack(kind, read, given, reader) {
  // reader.js and tokens.js are given this function and end in it: what one read, with where and when it was read, the
  // digests of what the page was given and of what ran, and the digest of all of that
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
  const ua = await navigator.userAgentData?.getHighEntropyValues(["fullVersionList"]);
  const chrome = ua?.fullVersionList.find((b) => b.brand === "Google Chrome");
  if (chrome === undefined) {
    throw new Error(
      "the records are read in Google Chrome, and this browser is another: open the page in Google Chrome",
    );
  }
  const os = { macOS: "darwin", Linux: "linux", Windows: "win32" }[ua.platform] ?? ua.platform;
  const result = {
    // the team's id first: the app's mask would take a part of it
    path: location.pathname
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<team>")
      .replace(/\d{6,}/g, "<app>"),
    window: [innerWidth, innerHeight, devicePixelRatio],
    browser: `chrome ${chrome.version} on ${os}`,
    date: new Date().toISOString(),
    [kind]: read,
    probesDigest: await sha(canon(given)),
    readerDigest: await sha(reader.toString() + handBack.toString()),
  };
  return { ...result, sha256: await sha(canon(result)) };
};
