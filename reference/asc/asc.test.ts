import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "../../browser/harness/parts.ts";
import { scratchDirectory } from "../../browser/harness/scratch.ts";
import { wrongAnswer } from "../answer.ts";
import { canonical, ident, isObject, readByOther, readsIn } from "../records.ts";
import {
  askedOf,
  atSignIn,
  digest,
  fillPath,
  fullBrowser,
  handBack,
  holdsIDOrAddress,
  idsOf,
  lacked,
  loginEnd,
  maskAddresses,
  maskPathIDs,
  notCome,
  pageCall,
  pageRecord,
  printed,
  probeReader,
  readBy,
  readingOf,
  recordOf,
  recordsDir,
  save,
  signedInAt,
  specGiven,
  stillSignedIn,
  tokensReader,
  tokensRecord,
  verify,
  waitLine,
} from "./asc.ts";
import { ascReadAgain, type Spec, specs } from "./pages.ts";
import { commandOf, cookieOf, cookiesOf, specOf } from "./probe.ts";
import { tokens as tokensRecorded } from "./records/tokens.ts";

const probeSpec: Spec = {
  path: "/apps/<app>/overview",
  width: 1920,
  probes: [{ name: "title", select: "h1", props: ["font-size"], box: true }],
};
const validProbes = { title: { html: "h1", styles: { "font-size": "24px" }, box: { width: 120, height: 29.5 } } };

function handed(spec: Spec, path: string, key: string, read: unknown, reader: string): Record<string, unknown> {
  const result = {
    path,
    window: [spec.width, 907, 2],
    browser: "chrome 154.0.7559.110 on darwin",
    date: "2026-10-24T03:56:03.339Z",
    [key]: read,
    probesDigest: digest(canonical(specGiven(spec))),
    readerDigest: digest(reader + handBack),
  };
  return { ...result, sha256: digest(canonical(result)) };
}

test("a run prints what it read whole but its digests, and nothing of a reading that may hold the account's", () => {
  const { sha256, probesDigest, readerDigest, ...read } = handed(
    probeSpec,
    probeSpec.path,
    "probes",
    validProbes,
    probeReader,
  );
  assert.deepEqual(printed({ sha256, probesDigest, readerDigest, ...read }), read);
  assert.equal(printed({ ...read, path: "/apps/1234567/overview" }), undefined);
  assert.equal(printed({ ...read, probes: { title: "owner@example.com" } }), undefined);
});

test("canonical sorts keys as hand-back.js's canon() does, in UTF-16 order, and digest is SHA-256 as numbers", () => {
  assert.equal(
    canonical({ b: [1, { d: "x", c: null }], a: "é", "\u{1F600}": 1, "￿": 2 }),
    '{"a":"é","b":[1,{"c":null,"d":"x"}],"\u{1F600}":1,"￿":2}',
  );
  assert.deepEqual(digest("").slice(0, 4), [227, 176, 196, 66]);
});

test("a result the page handed back passes, its ok line naming what was read", () => {
  assert.deepEqual(
    verify("overview", probeSpec, handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader)),
    {
      ok: "ok overview: 1 probes, /apps/<app>/overview, chrome 154.0.7559.110 on darwin, 1920 x 907 x 2, 2026-10-24T03:56:03.339Z",
    },
  );
  const tokens: Spec = {
    path: "/apps/<app>/overview",
    width: 1920,
    tokens: { prefixes: ["--tb-color-"], exclude: [] },
  };
  assert.deepEqual(
    verify(
      "tokens",
      tokens,
      handed(tokens, tokens.path, "tokens", { "--tb-color-bg": "rgb(255, 255, 255)" }, tokensReader),
    ),
    {
      ok: "ok tokens: 1 tokens, /apps/<app>/overview, chrome 154.0.7559.110 on darwin, 1920 x 907 x 2, 2026-10-24T03:56:03.339Z",
    },
  );
});

const unsaid =
  " with a query, a fragment, an id or an address after or in it, not said here as it may be the account's";

test("a result read on the spec's page but for what is masked says that it holds more than is said", () => {
  for (const path of ["/apps/<app>/overview?tab=general", "/apps/<app>/overview#top", "/apps/123456/overview"]) {
    const verdict = verify("overview", probeSpec, handed(probeSpec, path, "probes", validProbes, probeReader));
    assert.equal(
      "fails" in verdict ? verdict.fails[0] : verdict.ok,
      `read on /apps/<app>/overview${unsaid}, not /apps/<app>/overview`,
      path,
    );
  }
  const other = verify("overview", probeSpec, handed(probeSpec, "/apps", "probes", validProbes, probeReader));
  assert.deepEqual(other, { fails: ["read on /apps, not /apps/<app>/overview"] });
});

test("a result is refused for each thing wrong with it", () => {
  const tampered = { ...handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader), sha256: digest("x") };
  assert.deepEqual(verify("overview", probeSpec, tampered), {
    fails: ["the result is not what the page handed back (its digest differs)"],
  });
  const bad = handed(probeSpec, "/apps/123456/other", "probes", { title: null, leak: "user@example.com" }, "other");
  assert.deepEqual(verify("overview", probeSpec, bad), {
    fails: [
      "the page ran another reader than reader.js with hand-back.js",
      `read on /apps/<app>/other${unsaid}, not /apps/<app>/overview`,
      "title matched nothing",
      "it holds what may be the account's: an id or an address",
    ],
  });
  const unset = { title: { html: "h1", styles: { "font-size": "" }, box: { width: 120, height: 29.5 } } };
  assert.deepEqual(verify("overview", probeSpec, handed(probeSpec, probeSpec.path, "probes", unset, probeReader)), {
    fails: ["title: font-size is empty: the page sets no such property"],
  });
  const other: Spec = { ...probeSpec, probes: [{ name: "title", select: "h2", props: [] }] };
  assert.deepEqual(verify("overview", probeSpec, handed(other, probeSpec.path, "probes", validProbes, probeReader)), {
    fails: ["the page was given other probes than pages.ts's overview"],
  });
  const narrow: Spec = { ...probeSpec, width: 390 };
  assert.deepEqual(verify("overview", narrow, handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader)), {
    fails: ["read in a window 1920,907,2, not pages.ts's overview's 390 wide"],
  });
  assert.deepEqual(verify("overview", probeSpec, handed(probeSpec, probeSpec.path, "probes", ["title"], probeReader)), {
    fails: ["probes is not an object"],
  });
  const tokens: Spec = { path: "/a", width: 1920, tokens: { prefixes: ["--tb-color-", "--tb-font-"], exclude: [] } };
  assert.deepEqual(verify("tokens", tokens, handed(tokens, "/a", "tokens", { "--tb-color-bg": "" }, tokensReader)), {
    fails: ["--tb-color-bg is empty: the page sets no such property", "no token begins --tb-font-"],
  });
});

const idsForm = 'write it as { "asc": { "app": "<digits>", "team": "<uuid>" } }';

test("ids.json gives each id as text, and one that is missing, damaged or no text is refused with the form, no id said", () => {
  const read = (text: string | undefined): ReturnType<typeof idsOf> => idsOf(text, "ids.json");
  assert.deepEqual(read('{ "asc": { "app": "1234567", "team": "t" } }'), { app: "1234567", team: "t" });
  const cases: [string | undefined, string][] = [
    [undefined, `ids.json is not there: ${idsForm}`],
    ["{}", `ids.json has no "asc" object: ${idsForm}`],
    ['{ "asc": ["1234567"] }', `ids.json has no "asc" object: ${idsForm}`],
    [
      '{ "asc": { "app": 1234567, "team": "t" } }',
      `ids.json: asc.app is a number: write it as text, between quotes: ${idsForm}`,
    ],
    ['{ "asc": { "app": null } }', `ids.json: asc.app is no text: write it as text, between quotes: ${idsForm}`],
    ['{ "asc": { "app": 1234567x', "ids.json is not whole JSON; what it holds is the account's and is not said here"],
  ];
  for (const [text, message] of cases) {
    assert.throws(() => read(text), { message }, message);
  }
});

test("a sign-in ends well where its cookies were kept with a page of App Store Connect's open, and else says to do it again", () => {
  for (const [address, signedIn] of [
    ["https://appstoreconnect.apple.com/apps", true],
    ["https://appstoreconnect.apple.com/", false],
    ["https://appstoreconnect.apple.com/login?targetUrl=%2Fapps", false],
    ["https://idmsa.apple.com/apps", false],
    ["about:blank", false],
    ["", false],
  ] as const) {
    assert.equal(signedInAt(address), signedIn, address);
  }
  for (const [address, there] of [
    ["https://appstoreconnect.apple.com/login?targetUrl=%2Fapps", true],
    ["https://idmsa.apple.com/appleauth/auth", true],
    ["https://appstoreconnect.apple.com/", false],
    ["https://appstoreconnect.apple.com/logins", false],
    ["https://developer.apple.com/login", false],
    ["chrome://newtab/", false],
  ] as const) {
    assert.equal(atSignIn(address), there, address);
  }
  const kept = { cookies: 14, domains: 3, at: "2026-12-24T10:42:05.000Z", signedIn: true };
  const what = "asc: kept 14 cookies of 3 domains, last at 2026-12-24T10:42:05.000Z, in cookies.json";
  const again = "sign in again (node reference/asc/probe.ts --login)";
  assert.deepEqual(loginEnd(kept, "cookies.json", 5000), {
    pass: true,
    lines: [`${what}; what changed after that, in the window's last 5s, is not kept`],
  });
  assert.deepEqual(loginEnd({ ...kept, signedIn: false }, "cookies.json", 5000), {
    pass: false,
    lines: [`${what}, but no page was signed in to App Store Connect when one was last open: ${again}`],
  });
  const none = {
    pass: false,
    lines: [
      `asc: no cookie was kept: they are kept every 5s while the window is open, and it closed before there was one: ${again}`,
    ],
  };
  assert.deepEqual(loginEnd(undefined, "cookies.json", 5000), none);
  assert.deepEqual(loginEnd({ ...kept, cookies: 0, domains: 0 }, "cookies.json", 5000), none);
});

test("a sign-in stands as its last page was once that is closed, whatever other tab is open", () => {
  const [apps, login] = ["https://appstoreconnect.apple.com/apps", "https://appstoreconnect.apple.com/login"];
  const looks: readonly [open: readonly string[], signedIn: boolean][] = [
    [[], false],
    [[login], false],
    [[login, apps], true],
    [[], true],
    [["chrome://newtab/"], true],
    [["about:blank", "https://developer.apple.com/"], true],
    [["chrome://newtab/", login], false],
    [["chrome://newtab/"], false],
    [[apps], true],
    [["https://idmsa.apple.com/appleauth/auth"], false],
    [[], false],
  ];
  let before = false;
  for (const [open, signedIn] of looks) {
    before = stillSignedIn(open, before);
    assert.equal(before, signedIn, `the pages open are [${open.join(", ")}]`);
  }
});

test("a page that a hand puts in its state says what the hand does: as the run waits, where nothing came, and in the command that reads it again", () => {
  const handless = Object.entries(specs)
    .filter(([, { probes = [], byHand }]) => byHand === undefined && probes.some(({ select }) => /hover/.test(select)))
    .map(([name]) => name);
  assert.deepEqual(handless, [], "each reads what the pointer is on: say in its byHand where the pointer rests");
  const row = specOf("hover-row");
  const hand = "rest the pointer on a row of the table";
  assert.equal(
    waitLine("hover-row", row, 60_000),
    `waiting up to 60s for what hover-row reads, which a hand puts there: ${hand}`,
  );
  assert.equal(
    notCome("hover-row", row, 60_000),
    `not all that hover-row reads came in 60s: ${hand} while it waits, or read it in a console: node reference/asc/probe.ts hover-row prints the script to paste, and node reference/asc/probe.ts --save hover-row <file> writes the record of what the script gave`,
  );
  assert.equal(ascReadAgain("hover-row"), `node reference/asc/probe.ts --run hover-row (while it waits, ${hand})`);
  assert.equal(waitLine("apps", specOf("apps"), 60_000), "waiting up to 60s for what apps reads");
  assert.equal(notCome("apps", specOf("apps"), 60_000), "not all that apps reads came in 60s");
  assert.equal(ascReadAgain("apps"), "node reference/asc/probe.ts --run apps");
});

// on a Mac the program would open the signed-in Chrome
const onMac = process.platform === "darwin" && "the program is refused on another system than macOS alone";

test("signing in and reading a page are refused off the Mac, before a Chrome is opened", { skip: onMac }, () => {
  for (const words of [["--login"], ["--run", "apps"]]) {
    const ran = spawnSync(process.execPath, [join(import.meta.dirname, "probe.ts"), ...words], { encoding: "utf8" });
    assert.deepEqual(
      [ran.status, ran.stdout, ran.stderr],
      [
        1,
        "",
        `asc: App Store Connect is read on macOS alone, in the Chrome that its owner signed in to, and this is ${process.platform}: on the Mac, node reference/asc/probe.ts ${words.join(" ")}\n`,
      ],
    );
  }
});

test("nothing of the account: no id of six digits but a fraction's, no UUID, no address", () => {
  const cases: [string, boolean][] = [
    [`/apps/<app>{"font-size":"14px","line-height":"1.428571"}`, false],
    ["height: 12345px", false],
    ["/apps/123456", true],
    ["abcdefab-cdef-abcd-efab-cdefabcdefab", true],
    ["line-height: 1.428571", false],
    ["owner@example.com", true],
    ["ABCDEFAB-CDEF-ABCD-EFAB-CDEFABCDEFAB", true],
  ];
  for (const [text, want] of cases) {
    assert.equal(holdsIDOrAddress(text), want, text);
  }
  assert.equal(maskPathIDs("/teams/11111111-2222-3333-4444-555555555555/apps/1234567/x"), "/teams/<team>/apps/<app>/x");
  assert.equal(maskPathIDs("/teams/ABCDEFAB-2222-3333-4444-55555555555F/x"), "/teams/<team>/x");
  const page = "https://appstoreconnect.apple.com/apps";
  for (const [said, masked] of [
    [
      `Timeout 120000ms exceeded: navigating to ${page}/1234567/x, waiting`,
      `Timeout 120000ms exceeded: navigating to ${page}/<app>/x, waiting`,
    ],
    [`at ${page}/1234567?user=12345&key=AbC#name, waiting`, `at ${page}/<app>, waiting`],
    [`navigating to "${page}#/people/a-name"\nCall log`, `navigating to "${page}"\nCall log`],
    [
      `${page}/users/owner@example.com/x and ${page}/users/owner%40example.com.`,
      `${page}/users/<address>/x and ${page}/users/<address>.`,
    ],
    ["https://owner@example.com/a", "https://<address>/a"],
    [`at ${page}?email=owner@example.com`, `at ${page}`],
    ["the team ABCDEFAB-2222-3333-4444-55555555555F, owner@example.com", "the team <team>, <address>"],
    ['no page "/apps/1234567/x" in 120000ms', 'no page "/apps/<app>/x" in 120000ms'],
    ["open '/jobs/20261226-03/a.json'", "open '/jobs/20261226-03/a.json'"],
    ["in node_modules/@playwright/test@1.62.1", "in node_modules/@playwright/test@1.62.1"],
  ] as const) {
    assert.equal(maskAddresses(said), masked);
  }
  assert.equal(fillPath("/teams/<team>/apps/<app>", { app: "1", team: "t" }, "ids.json"), "/teams/t/apps/1");
  assert.throws(() => fillPath("/apps/<app>", {}, "ids.json"), {
    message: `ids.json has no asc.app for /apps/<app>: ${idsForm}`,
  });
});

test("the page is given the spec's probes or tokens with the reader's own text", () => {
  const opening = `(${probeReader})([{"name":"title"`;
  assert.equal(pageCall("button", probeSpec).slice(0, opening.length), opening);
  const call = pageCall("tokens", specs["tokens"] ?? probeSpec);
  assert.ok(
    call.startsWith(`(${tokensReader})({"prefixes":["--tb-meta-"`) && call.endsWith(`, "tokens.json", ${handBack})`),
    call,
  );
  assert.ok(
    probeReader.startsWith("async function reader(probes, handBack) {") && probeReader.endsWith("}"),
    probeReader,
  );
});

test("a record holds the probes its readers read, and refuses one the result lacks", () => {
  const read = readingOf("hover-row", handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader));
  const text = pageRecord(read, new Set(["title"]), { title: "0a" });
  assert.ok(text.includes(`export const hoverRow = {`), text);
  assert.ok(
    text.includes(
      `    title: {\n      styles: {\n        "font-size": "24px",\n      },\n      box: { width: 120, height: 29.5 },\n`,
    ),
    text,
  );
  assert.throws(() => pageRecord(read, new Set(["gone"]), {}), {
    message: `asc(hoverRow, "gone"): the hover-row page's result has no such probe`,
  });
  assert.equal(ident("testflight-narrow"), "testflightNarrow");
});

test("a result of another shape than verify passes is refused by readingOf, naming where it is wrong", () => {
  const head = { path: "/apps/1", browser: "chrome", date: "d", window: [1920, 1080, 1] };
  const cases: [Record<string, unknown>, string][] = [
    [{ ...head, window: [1920, 1080] }, "p: window is not its three values"],
    [{ ...head, window: "1920" }, "p: window is not its three values"],
    [{ ...head, probes: { a: [] } }, "p: a is not an object"],
    [{ ...head, probes: { a: { styles: null } } }, "p: a: styles is not an object"],
    [{ ...head, probes: { a: { styles: { color: 1 } } } }, "p: a: color is not a string"],
    [{ ...head, probes: { a: { styles: {}, box: 1 } } }, "p: a: box is not an object"],
    [{ ...head, probes: { a: { styles: {}, box: { width: "1", height: 2 } } } }, "p: a: box's width is not a number"],
    [{ ...head, probes: { a: { styles: {}, box: { width: 1 } } } }, "p: a: box's height is not a number"],
    [{ ...head, tokens: { "space-x": 1 } }, "p: space-x is not a string"],
    [{ ...head, path: 1 }, "p: path is not a string"],
    [{ ...head, browser: null }, "p: browser is not a string"],
    [{ ...head, date: [] }, "p: date is not a string"],
    [{ ...head, window: ["1920", 1080, 1] }, "p: window's width is not a number"],
  ];
  for (const [file, message] of cases) {
    assert.throws(() => readingOf("p", file), { message }, message);
  }
  const read = readingOf("p", { ...head, probes: { a: { styles: { color: "red" } } }, tokens: "none" });
  assert.deepEqual(
    [read.width, read.probes.get("a"), read.tokens.size],
    [1920, { styles: new Map([["color", "red"]]) }, 0],
  );
});

test("the tokens record holds the tokens named and every one a literal ending in - starts, in the result's order", () => {
  const read = readingOf(
    "tokens",
    handed(probeSpec, "/a", "tokens", { "--tb-a-2": "2", "--tb-b": "b", "--tb-a-1": "1", "--tb-c": "c" }, tokensReader),
  );
  const text = tokensRecord(read, new Set(["a-", "c"])) ?? "";
  assert.ok(text.includes(`    "a-2": "2",\n    "a-1": "1",\n    c: "c",\n  },`), text);
  assert.equal(tokensRecord(read, new Set()), undefined);
  assert.throws(() => tokensRecord(read, new Set(["a-", "font-size", "d-"])), {
    message:
      '"font-size", which a tb(tokens, { … }) or a token("font-size") names: the reading has no --tb-font-size: name another there, or write the value of a tb() as kit(reason, { … })\ntoken("d-"): no token of the reading begins --tb-d-: name another beginning where it is called',
  });
});

test("every record is what its readers read, of its spec's path and width, and read by what its spec says now", async () => {
  const reads = readsIn(root);
  const files = readdirSync(recordsDir).filter((file) => file.endsWith(".ts") && file !== "tokens.ts");
  const pages = new Set(files.map((file) => ident(file.replace(/\.ts$/, ""))));
  assert.deepEqual(pages, new Set(reads.asc.keys()), "a record no reader imports, or a page read with no record");
  for (const file of files) {
    const module: unknown = await import(pathToFileURL(join(recordsDir, file)).href);
    const id = ident(file.replace(/\.ts$/, ""));
    assert.ok(typeof module === "object" && module !== null && id in module, `records/${file} exports no ${id}`);
    const page: unknown = Object.entries(module).find(([key]) => key === id)?.[1];
    assert.ok(typeof page === "object" && page !== null && "probes" in page, `records/${file}: ${id} holds no probes`);
    const probes = page.probes;
    assert.ok(typeof probes === "object" && probes !== null, `records/${file}: its probes are no object`);
    assert.deepEqual(
      new Set(Object.keys(probes)),
      reads.asc.get(id),
      `${file}: ${ascReadAgain(file.replace(/\.ts$/, ""))}`,
    );
    const name = file.replace(/\.ts$/, "");
    const spec = specOf(name);
    assert.ok("path" in page && "width" in page && "readBy" in page, `records/${file}: no path, width or readBy`);
    assert.deepEqual(
      [page.path, page.width],
      [spec.path, spec.width],
      `records/${file}: read on another path or in another width than pages.ts's ${name}: ${ascReadAgain(name)}`,
    );
    assert.ok(isObject(page.readBy), `records/${file}: its readBy is no object`);
    const digests = Object.fromEntries(Object.entries(page.readBy).map(([probe, one]) => [probe, String(one)]));
    assert.deepEqual(Object.keys(digests), Object.keys(probes), `records/${file}: a digest beside each probe`);
    assert.deepEqual(
      readByOther(digests, readBy(spec.probes ?? [])).map(
        (other) => `records/${file}: ${other}, by pages.ts's ${name}: ${ascReadAgain(name)}`,
      ),
      [],
    );
  }
});

test("a default written out, the first of the elements shown and none of those around it, leaves a probe's digest", () => {
  const probe = { name: "title", select: "h1", props: ["color"] };
  assert.deepEqual(readBy([{ ...probe, nth: 0, up: 0 }]), readBy([probe]));
  for (const more of [{ nth: 1 }, { up: 1 }, { text: "" }, { select: "h2" }]) {
    assert.notDeepEqual(readBy([{ ...probe, ...more }]), readBy([probe]), Object.keys(more)[0]);
  }
});

async function recorded(file: string): Promise<Record<string, unknown>> {
  const module: unknown = await import(pathToFileURL(join(recordsDir, file)).href);
  const page = isObject(module) ? module[ident(file.replace(/\.ts$/, ""))] : undefined;
  assert.ok(isObject(page), `records/${file}: no page or tokens`);
  return page;
}

test("a record is, to the character, what the probe writes of its values, so a page read again changes those alone", async () => {
  for (const file of readdirSync(recordsDir)) {
    const name = file.replace(/\.ts$/, "");
    const record = await recorded(file);
    const { probes = {}, tokens = {} } = record;
    assert.ok(isObject(probes) && isObject(tokens), `records/${file}: its probes or its tokens`);
    // a record of tokens keeps neither the page they were read on nor its width
    const read = readingOf(name, { path: "", ...record, window: [record["width"] ?? 0, 0, 1] });
    const text =
      "tokens" in record
        ? tokensRecord(read, new Set(Object.keys(tokens)))
        : pageRecord(read, new Set(Object.keys(probes)), readBy(specOf(name).probes ?? []));
    const written = (text ?? "").split("\n");
    const held = readFileSync(join(recordsDir, file), "utf8").split("\n");
    const other = written.findIndex((line, i) => line !== held[i]);
    assert.equal(written[other], held[other], `records/${file}:${String(other + 1)}`);
    assert.equal(written.length, held.length, `records/${file}: its lines`);
  }
});

test("a record holds each probe's properties in the order its spec reads them, so a page read again moves no line", async () => {
  const moved: string[] = [];
  for (const file of readdirSync(recordsDir).filter((one) => one !== "tokens.ts")) {
    const name = file.replace(/\.ts$/, "");
    const { probes } = await recorded(file);
    for (const [probe, entry] of Object.entries(isObject(probes) ? probes : {})) {
      assert.ok(isObject(entry) && isObject(entry["styles"]), `records/${file}: ${probe}'s styles`);
      const held = Object.keys(entry["styles"]).join(", ");
      const read = specs[name]?.probes?.find((one) => one.name === probe)?.props.join(", ");
      if (held !== read) {
        moved.push(`${name}:${probe}: held ${held}; read ${read ?? "by no probe"}`);
      }
    }
  }
  assert.deepEqual(moved, []);
});

test("every spec reads a probe or a token prefix", () => {
  for (const [name, spec] of Object.entries(specs)) {
    assert.ok("tokens" in spec ? spec.tokens.prefixes.length > 0 : spec.probes.length > 0, name);
  }
});

test("a page the sign-in sent to another path or host is named with its ids masked, never an id", () => {
  const asked = askedOf("/apps/1234567/overview");
  const sentTo = (url: string): string | undefined => wrongAnswer("apps", asked, { status: 200, url });
  const refusal = (reached: string): string =>
    `apps: https://appstoreconnect.apple.com/apps/<app>/overview was sent to ${reached}: nothing is read or written: sign in again (node reference/asc/probe.ts --login)`;
  assert.equal(sentTo("https://appstoreconnect.apple.com/apps/1234567/overview"), undefined);
  assert.equal(
    sentTo("https://idmsa.apple.com/teams/11111111-2222-3333-4444-555555555555/apps/1234567"),
    refusal("https://idmsa.apple.com/teams/<team>/apps/<app>"),
  );
  assert.equal(
    sentTo("https://idmsa.apple.com/apps/1234567/overview"),
    refusal("https://idmsa.apple.com/apps/<app>/overview"),
  );
});

test("a result that fails is no record, one that passes its readers' record, one nobody reads none", () => {
  const reads = { apple: new Map(), asc: new Map([["hoverRow", new Set(["title"])]]), tokens: new Set<string>() };
  const valid = handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader);
  assert.deepEqual(recordOf("hover-row", probeSpec, { ...valid, sha256: digest("x") }, reads, "dir"), {
    pass: false,
    lines: ["FAIL hover-row: the result is not what the page handed back (its digest differs)"],
  });
  const passed = recordOf("hover-row", probeSpec, valid, reads, "dir");
  assert.equal(passed.pass, true, passed.lines.join("\n"));
  const { record } = passed;
  assert.ok(record !== undefined, "a passing result read by a reader is no record");
  assert.equal(record.path, join("dir", "hover-row.ts"));
  assert.match(record.text, /title/);
  const unread = recordOf("crashes", probeSpec, valid, reads, "dir");
  assert.equal(unread.record, undefined);
  assert.deepEqual(unread.lines.at(-1), "crashes: no look table or sweep reads it: nothing written");
});

test("save writes the record of a result that passes, marked generated, and nothing of one that fails", (context) => {
  const dir = scratchDirectory(context, "ciderui-asc-");
  const reads = { apple: new Map(), asc: new Map([["hoverRow", new Set(["title"])]]), tokens: new Set<string>() };
  const valid = handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader);
  assert.deepEqual(save("hover-row", probeSpec, { ...valid, sha256: digest("x") }, reads, dir), {
    pass: false,
    lines: ["FAIL hover-row: the result is not what the page handed back (its digest differs)"],
  });
  assert.deepEqual(readdirSync(dir), []);
  const passed = save("hover-row", probeSpec, valid, reads, dir);
  assert.equal(passed.pass, true, passed.lines.join("\n"));
  assert.equal(passed.lines.at(-1), `hover-row: wrote ${join(dir, "hover-row.ts")}`);
  assert.deepEqual(readdirSync(dir), ["hover-row.ts"]);
  const [first = ""] = readFileSync(join(dir, "hover-row.ts"), "utf8").split("\n");
  assert.ok(
    first.startsWith("// Code generated by node reference/asc/probe.ts ") && first.endsWith(" DO NOT EDIT."),
    `the record's first line marks it generated, so OneGate's standard neither lays it out nor lints it: ${first}`,
  );
  assert.match(
    readFileSync(join(dir, "hover-row.ts"), "utf8"),
    / {4}title: \{\n {6}styles: \{\n {8}"font-size": "24px",/,
  );
});

// the program itself, on a page that no reader reads, so that none of the repository's records is written
test("--save ends well with a result that passes, and fails with one that does not or is not whole, whose text it says nothing of", (context) => {
  const dir = scratchDirectory(context, "ciderui-asc-");
  const file = join(dir, "handed.json");
  const program = join(import.meta.dirname, "probe.ts");
  const reads = readsIn(root).asc;
  const name = Object.keys(specs).find((one) => !reads.has(ident(one)) && specOf(one).probes !== undefined) ?? "";
  const spec = specOf(name);
  const read = Object.fromEntries(
    (spec.probes ?? []).map(({ name: probe, props }) => [
      probe,
      { html: "p", styles: Object.fromEntries(props.map((prop) => [prop, "1px"])) },
    ]),
  );
  const passing = handed(spec, spec.path, "probes", read, probeReader);
  const ended = (text: string): unknown[] => {
    writeFileSync(file, text);
    const ran = spawnSync(process.execPath, [program, "--save", name, file], { encoding: "utf8" });
    return [ran.status, ran.stdout, ran.stderr];
  };
  const [status, out, said] = ended(JSON.stringify(passing));
  assert.deepEqual([status, out], [0, ""]);
  assert.match(
    String(said),
    new RegExp(`^ok ${name}: .*\\n${name}: no look table or sweep reads it: nothing written\\n$`),
  );
  assert.deepEqual(ended(JSON.stringify({ ...passing, sha256: digest("x") })), [
    1,
    "",
    `FAIL ${name}: the result is not what the page handed back (its digest differs)\n`,
  ]);
  assert.deepEqual(ended('{ "path": "/apps/1234567'), [
    1,
    "",
    `${file} is not whole JSON; what it holds is the account's and is not said here\n`,
  ]);
  const gone = spawnSync(process.execPath, [program, "--save", name, "https://a.test/apps/1234567?key=b"], {
    encoding: "utf8",
  });
  assert.deepEqual(
    [gone.status, gone.stdout, gone.stderr],
    [1, "", "ENOENT: no such file or directory, open 'https://a.test/apps/<app>'\n"],
    "an error is told with its addresses masked",
  );
});

test("the tokens record holds each token a reader names, or one a literal ending in - starts, and no other", () => {
  const { tokens: named } = readsIn(root);
  assert.deepEqual(
    lacked(Object.keys(tokensRecorded.tokens), named),
    [],
    "records/tokens.ts lacks what a reader names: node reference/asc/probe.ts --run tokens",
  );
  const prefixes = [...named].filter((literal) => literal.endsWith("-"));
  for (const token of Object.keys(tokensRecorded.tokens)) {
    assert.ok(
      named.has(token) || prefixes.some((prefix) => token.startsWith(prefix)),
      `records/tokens.ts holds ${token}, which no reader names: node reference/asc/probe.ts --run tokens`,
    );
  }
});

test("a kept cookie's null partitionKey is dropped, a string one kept, and one with no name refused", () => {
  const kept = { name: "a", value: "b", domain: ".apple.com", path: "/", expires: -1, sameSite: "Lax" };
  assert.deepEqual(cookieOf({ ...kept, partitionKey: null }, "c.json"), kept);
  assert.deepEqual(cookieOf({ ...kept, partitionKey: "https://apple.com" }, "c.json"), {
    ...kept,
    partitionKey: "https://apple.com",
  });
  assert.deepEqual(cookiesOf(JSON.stringify([kept]), "c.json"), [kept]);
  for (const [text, message] of [
    ['[{"name":"a","value":"secr', "c.json is not whole JSON; what it holds is the account's and is not said here"],
    ["{}", "c.json is not a list of cookies"],
    ['[{"value":"b"}]', "c.json holds a cookie with no name, value, domain or path"],
  ] as const) {
    assert.throws(() => cookiesOf(text, "c.json"), { message }, text);
  }
});

// read before the reader asked for a full version: a page read again leaves the list, and none is added to it
const versionless = [
  "analytics",
  "analytics-page",
  "button",
  "hover-button",
  "hover-link",
  "hover-row",
  "overview-1023",
  "overview-1024",
  "overview-1025",
  "overview-1068",
  "overview-1069",
  "overview-640",
  "overview-641",
  "overview-735",
  "overview-736",
  "testflight",
  "testflight-735",
  "testflight-736",
  "testflight-narrow",
  "tokens",
  "version",
];

test("a record names the full version of the Chrome that read it and its system, but for those read before one was asked for", async () => {
  const without: string[] = [];
  for (const file of readdirSync(recordsDir)) {
    const { browser } = await recorded(file);
    if (typeof browser !== "string" || !fullBrowser.test(browser)) {
      without.push(file.replace(/\.ts$/, ""));
    }
  }
  assert.deepEqual(
    without.toSorted(),
    versionless,
    "a record beside the list is not read by the reader as it is now: read its page again; one of the list that names its version now is taken off it",
  );
});

test("a result whose browser names no full version and OS is refused", () => {
  const result = handed(probeSpec, probeSpec.path, "probes", validProbes, probeReader);
  delete result["sha256"];
  const verified = (browser: string): ReturnType<typeof verify> => {
    const read = { ...result, browser };
    return verify("overview", probeSpec, { ...read, sha256: digest(canonical(read)) });
  };
  for (const browser of ["Chrome/154.0.0.0", "a chrome 154.0.0.0 on mac", "chrome 154.0.0.0 on mac os"]) {
    assert.deepEqual(verified(browser), {
      fails: [`browser ${browser} is not "chrome <full version> on <os>": run the reader as it is now`],
    });
  }
  assert.ok("ok" in verified("chrome 154.10.0.0 on mac"), "a full version of a part of two digits is refused");
});

test("the probe's words name one command, and too few, too many or others are refused with those it has", () => {
  assert.deepEqual(commandOf(["--login"]), { kind: "login" });
  assert.deepEqual(commandOf(["--run", "apps"]), { kind: "run", name: "apps" });
  assert.deepEqual(commandOf(["--save", "apps", "a.json"]), { kind: "save", name: "apps", file: "a.json" });
  assert.deepEqual(commandOf(["apps"]), { kind: "script", name: "apps" });
  for (const words of [
    ["--login", "apps"],
    ["--run"],
    ["--run", "apps", "head"],
    ["--save", "apps"],
    ["--save", "apps", "a.json", "b"],
    ["apps", "head"],
    ["--rnu"],
  ]) {
    assert.throws(() => commandOf(words), {
      message: `"${words.join(" ")}" is no command: usage: node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>`,
    });
  }
  assert.throws(() => commandOf([]), /^Error: no command is given: usage: /);
});

test("a spec is named by pages.ts, and a name it has none of is refused with those it has", () => {
  assert.equal(specOf("apps"), specs["apps"]);
  for (const name of ["gone", "toString"]) {
    assert.throws(() => specOf(name), new RegExp(`^Error: no spec ${name}: one of analytics, `));
  }
});
