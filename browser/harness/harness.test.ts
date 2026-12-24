import assert from "node:assert/strict";
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";
import { home } from "../../reference/apple.com/records/home.ts";
import { store } from "../../reference/apple.com/records/store.ts";
import { homePress, storePress } from "../../reference/press/records.ts";
import { image } from "../../scripts/pw.ts";
import { fontsOrigin, html, readSheet, readShipped, sweepDocument } from "./document.ts";
import { environment, runDirOf, switchOn } from "./environment.ts";
import { verdict } from "./judge.ts";
import { refuseUnknownExamples } from "./letoff.ts";
import { same } from "./normalize.ts";
import { chromiumArgs, engineProjects, staleProject } from "./page.ts";
import {
  framed,
  ignoredDirs,
  on,
  readExamples,
  readParts,
  readSweptExamples,
  readThemeParts,
  root,
  surfaces,
} from "./parts.ts";
import { look, type PlannedCase } from "./plan.ts";
import { readValues } from "./read.ts";
import type { ApplePage, AscPage, AscTokens } from "./record.ts";
import { alone, type Report, readReport, refusal, reportLines, rerun, summary, type Tally } from "./report.ts";
import { checkLabel } from "./run.ts";
import { scratchDirectory } from "./scratch.ts";
import { caseTitle, partsPattern, readLookFiles, tableOf, tables } from "./tables.ts";
import { undecidedVerdict } from "./undecided.ts";
import { asc, kit, record, tb } from "./want.ts";

const page = {
  file: "fixture.ts",
  name: "test",
  url: "https://www.apple.com/",
  browser: "chromium 151 on linux",
  date: "2026-10-19T09:05:25.153Z",
  readBy: {},
  probes: {
    button: {
      1200: {
        styles: { color: "rgb(0, 0, 0)", "line-height": "18.0008px" },
        states: { hover: { color: "rgb(1, 1, 1)" } },
        box: { width: 28, height: 36, top: 4, left: 10 },
      },
      900: { styles: { color: "rgb(2, 2, 2)" }, states: {} },
    },
  },
} as const satisfies ApplePage;

// a read value that same() takes as its want, and one that it does not
function takesAsWant(prop: string, read: string, want: string, why = "two spellings of one value"): void {
  assert.ok(
    same(prop, read, want),
    `${prop}: ${read} is refused where ${want} is wanted: ${why}: mend same() in browser/harness/normalize.ts`,
  );
}

function refusesAsWant(prop: string, read: string, want: string, why = "two values"): void {
  assert.ok(
    !same(prop, read, want),
    `${prop}: ${read} is taken where ${want} is wanted: ${why}: mend same() in browser/harness/normalize.ts`,
  );
}

test("a color function's parts are compared to three decimals, the function alone", () => {
  takesAsWant("color", "oklch(0.542 0.162 251.899994)", "oklch(0.542 0.162 251.9)");
  refusesAsWant("color", "oklch(0.542 0.162 251.8)", "oklch(0.542 0.162 251.9)");
  refusesAsWant(
    "background",
    "linear oklch(0.5421 0 0)",
    "linear oklch(0.542 0 0)",
    "a color function inside another value is rounded",
  );
  refusesAsWant(
    "background",
    "oklch(0.5421 0 0) fixed",
    "oklch(0.542 0 0) fixed",
    "a color function before another value is rounded",
  );
});

test("a font family is compared unquoted, and another family is not it", () => {
  takesAsWant("font-family", "Inter, Helvetica Neue", 'Inter, "Helvetica Neue"');
  refusesAsWant("font-family", "Inter", "Helvetica");
  refusesAsWant("content", "none", '"none"', "a quote outside a font family is compared");
});

test("a length is its want within a thirty-second of a pixel, the bound in, and nothing else is near", () => {
  takesAsWant("line-height", "18px", "18.0008px");
  takesAsWant("margin-top", "-0.01px", "0.01px");
  takesAsWant("line-height", "18.03125px", "18px", "a length a thirty-second off is its want");
  refusesAsWant("line-height", "18.0625px", "18px");
  refusesAsWant("opacity", "0.42", "0.4201");
  takesAsWant("border", "solid 8px", "solid 8.01px", "a word beside a near length is compared as is");
});

test("a record's want is its probe's value at the width and property the case says, naming its file, probe, state, width, browser and day", () => {
  assert.deepEqual(record(page, "button", ["color"], { state: "hover" }).at(1200).get("color"), {
    value: "rgb(1, 1, 1)",
    source: "fixture.ts test:button:hover color at 1200px (chromium 151 on linux, 2026-10-19)",
  });
  const moved = record(page, "button", ["background-color"], { at: { 390: 900 }, as: { "background-color": "color" } });
  assert.deepEqual(moved.at(390).get("background-color"), {
    value: "rgb(2, 2, 2)",
    source: "fixture.ts test:button color at 900px (chromium 151 on linux, 2026-10-19)",
  });
});

test("a record's box is its probe's at rest", () => {
  const wants = record(page, "button", ["box-height", "box-right"]).at(1200);
  assert.equal(wants.get("box-height")?.value, "36px");
  assert.equal(wants.get("box-right")?.value, "38px");
  assert.throws(
    () => record(page, "button", ["box-height"], { state: "hover" }).at(1200),
    /no box-height in test:button:hover/,
  );
  const unplaced = {
    ...page,
    probes: { button: { 1200: { styles: {}, states: {}, box: { width: 28, height: 36 } } } },
  } as const satisfies ApplePage;
  assert.throws(
    () => record(unplaced, "button", ["box-right"]).at(1200),
    /fixture\.ts has no box-right in test:button at 1200px/,
    "a box read with no left has no right",
  );
});

test("a record fails, naming its file, on a width, state or property it does not hold", () => {
  const own = "write the value kit\\(reason, \\{ … \\}\\)$";
  assert.throws(
    () => record(page, "button", ["color"]).at(390),
    new RegExp(
      `^Error: fixture\\.ts has no button at 390px \\(it holds 900px, 1200px\\): read a width it holds through the record call's option \\{ at: \\{ 390: <that width> \\} \\}, read the page again with 390 among the probe's widths \\(the probe that writes fixture\\.ts\\), or ${own}`,
    ),
  );
  assert.throws(
    () => record(page, "button", ["color"], { at: { 900: 1600 } }).at(900),
    /has no button at 1600px \(it holds 900px, 1200px\): .* \{ at: \{ 900: <that width> \} \}, read the page again with 1600 among/,
  );
  assert.throws(
    () => record({ ...page, file: "reference/apple.com/records/home.ts" }, "button", ["color"]).at(390),
    /\(node reference\/apple\.com\/probe\.ts test, its probes in reference\/apple\.com\/pages\/\)/,
  );
  assert.throws(
    () => record(page, "button", ["color"], { state: "active" }).at(1200),
    new RegExp(
      `no test:button:active at 1200px \\(its states: hover\\): name a state it holds, read the page again with the state among the probe's \\(the probe that writes fixture\\.ts\\), or ${own}`,
    ),
  );
  assert.throws(
    () => record(page, "button", ["colr"]).at(1200),
    new RegExp(
      `no colr in test:button at 1200px: name a property it holds \\(the record call's option \\{ as: \\{ "colr": <the record's name> \\} \\} where the names differ\\), read the page again with colr among the probe's props \\(the probe that writes fixture\\.ts\\), or ${own}`,
    ),
  );
});

test("a record reads no width: apple.com's text is SF, the image's Inter", () => {
  assert.throws(
    () => record(page, "button", ["box-width"]),
    /^Error: record\(test, "button"\): a record reads no width \(box-width\): it is the text's: write it kit\(reason, \{ … \}\)$/,
  );
  assert.throws(() => record(page, "button", ["width"]), /a record reads no width \(width\)/);
  for (const theirs of ["width", "box-width"]) {
    assert.throws(
      () => record(page, "button", ["min-width"], { as: { "min-width": theirs } }),
      new RegExp(`a record reads no width \\(${theirs}\\)`),
      `${theirs}, read as min-width`,
    );
  }
});

test("a kit value needs its reason, and a value at each width the case reads", () => {
  assert.throws(() => kit(" ", { color: "red" }), /needs its reason/);
  const wants = kit("why", { "box-width": { 1200: "1200px" }, display: "flex" });
  assert.equal(wants.at(1200).get("display")?.source, "kit: why");
  assert.throws(
    () => wants.at(390),
    /^Error: kit\("why"\): box-width has no value at 390px: write its value at 390, or one string for every width$/,
  );
});

test("a kit value whose reason tells what once was is refused, and one that says how the part is now is not", () => {
  for (const [reason, past] of [
    ["gray on gray drew no box", "drew"],
    ["the color a status had alone before", "had"],
    ["the row No longer square", "No longer"],
  ] as const) {
    assert.throws(() => kit(reason, { color: "red" }), {
      message: `kit("${reason}"): "${past}" tells what once was: say in the present tense what the value is for, and name the decision that has the history, where one has`,
    });
  }
  assert.doesNotThrow(() => kit("checked, its edge gone; turned at once, still a tab stop", { color: "red" }));
});

test("a kit value whose reason dates a reading is refused, as a page's value is a record's", () => {
  assert.throws(
    () => kit("dimmed, the page's, read 2026-01-02", { opacity: "0.42", cursor: "default" }),
    /"read 2026-01-02" is a page's value: .*write record\(<page>, "<probe>", \["opacity", "cursor"\]\)$/,
  );
  assert.throws(() => kit("the page's (read on 2026-01-02)", { opacity: "0.42" }), /"read on 2026-01-02"/);
  assert.doesNotThrow(() => kit("this engine draws it so (measured 2026-01-02)", { opacity: "0.42" }));
});

test("a verdict prints the properties not their want in one table, each with its source, and the stylesheet to mend", () => {
  const wants = record(page, "button", ["color", "line-height"]).at(1200);
  const checked = {
    label: "pill-button default at 1200px: .cui-pill-button",
    target: ".cui-pill-button",
    pseudo: null,
    wants,
    css: "components/site/pill-button/pill-button.css",
  };
  assert.deepEqual(verdict(checked, { color: "rgb(0, 0, 0)", "line-height": "18px" }), {
    pass: true,
    message: "pill-button default at 1200px: .cui-pill-button: every property is its want",
  });
  const failed = verdict(checked, { color: "rgb(9, 9, 9)" });
  assert.equal(failed.pass, false);
  assert.equal(
    failed.message,
    [
      "pill-button default at 1200px: .cui-pill-button: 2 of 2 properties are not their want",
      "  property     read          wanted        source",
      "  color        rgb(9, 9, 9)  rgb(0, 0, 0)  fixture.ts test:button color at 1200px (chromium 151 on linux, 2026-10-19)",
      "  line-height                18.0008px     fixture.ts test:button line-height at 1200px (chromium 151 on linux, 2026-10-19)",
      "Mend components/site/pill-button/pill-button.css; where the look moved on purpose, its want (the record, or the kit value and its reason) moves with it.",
    ].join("\n"),
  );
});

const pillButton = join(root, "components", "site", "pill-button");

test("a table resolves every want when it loads, naming the part, the case and the target of one it lacks", () => {
  const planned = look(pillButton, [
    {
      name: "default",
      example: "default",
      checks: [{ target: ".cui-pill-button", want: kit("why", { color: "red" }) }],
    },
  ]);
  assert.deepEqual(
    [planned.set, planned.part, planned.css],
    ["site", "pill-button", "components/site/pill-button/pill-button.css"],
  );
  assert.deepEqual([...(planned.cases[0]?.steps.keys() ?? [])], [1200, 900, 390]);
  assert.throws(
    () =>
      look(pillButton, [
        {
          name: "default",
          example: "default",
          checks: [{ target: ".cui-pill-button", want: record(page, "button", ["color"]) }],
        },
      ]),
    (error: unknown) =>
      error instanceof Error &&
      error.message.startsWith(
        "pill-button default: .cui-pill-button: fixture.ts has no button at 390px (it holds 900px, 1200px): read a width it holds",
      ) &&
      error.cause instanceof Error,
  );
});

test("a Zola theme part's table reads the theme's pages' sheets and mends its own", () => {
  const planned = look(join(root, "browser", "zola", "list"), [
    { name: "a", example: "list", checks: [{ target: "ul", want: kit("why", { color: "red" }) }] },
  ]);
  assert.deepEqual([planned.set, planned.part, planned.css], ["zola", "list", "zola/css/list.css"]);
});

test("a table refuses two cases of one name, an example not committed, and a directory no part's", () => {
  const check = { target: ".cui-pill-button", want: kit("why", { color: "red" }) };
  assert.throws(
    () =>
      look(pillButton, [
        { name: "a", example: "default", checks: [check] },
        { name: "a", example: "sizes", checks: [check] },
      ]),
    /^Error: pill-button: two cases are named "a": give one another name$/,
  );
  assert.throws(
    () => look(pillButton, [{ name: "a", example: "gone", checks: [check] }]),
    /no example components\/site\/pill-button\/examples\/gone\.html: name one the part has \((?:[\w-]+, )*default(?:, [\w-]+)*\), or write it \(a set's part: its fixture in Sources\/examples, then swift run examples\)$/,
  );
  for (const dir of [
    join(root, "browser"),
    join(root, "components", "site"),
    join(root, "components", "other", "pill-button"),
    join(root, "browser", "look", "pill-button"),
    join(root, "zola", "css", "list"),
    join(pillButton, "examples"),
  ]) {
    assert.throws(() => look(dir, []), /no part's directory/, `${dir} is taken for a part's`);
  }
});

test("a case's options are its own, else 800px high, motion and colors as the system's, no input, light and English", () => {
  const check = { target: ".cui-pill-button", want: kit("why", { color: "red" }) };
  const [byDefault, own] = look(pillButton, [
    { name: "plain", example: "default", checks: [check] },
    {
      name: "own",
      example: "default",
      height: 1400,
      reducedMotion: true,
      forcedColors: true,
      touch: true,
      dark: true,
      lang: "zh-Hant",
      inputs: [{ key: "Tab" }],
      firstFrame: true,
      checks: [check],
    },
  ]).cases;
  const options = (one: PlannedCase | undefined): unknown[] => [
    one?.height,
    one?.reducedMotion,
    one?.forcedColors,
    one?.touch,
    one?.dark,
    one?.lang,
    one?.inputs,
    one?.firstFrame,
  ];
  assert.deepEqual(options(byDefault), [800, false, false, false, false, "en", [], false]);
  assert.deepEqual(options(own), [1400, true, true, true, true, "zh-Hant", [{ key: "Tab" }], true]);
  const example = readFileSync(join(pillButton, "examples", "default.html"), "utf8");
  assert.equal(byDefault?.markup, example.trim(), "the markup is the committed example's, trimmed");
});

test("a switch is on at 1, off when empty, and refuses any other value", () => {
  assert.equal(switchOn("CIDERUI_FIREFOX", undefined, "at integration"), false);
  assert.equal(switchOn("CIDERUI_FIREFOX", "", "at integration"), false);
  assert.equal(switchOn("CIDERUI_FIREFOX", "1", "at integration"), true);
  assert.throws(() => switchOn("CIDERUI_FIREFOX", "true", "at integration"), /CIDERUI_FIREFOX=true is refused/);
});

test("the image is Playwright's at the version the lockfile installs, whose browsers it holds", () => {
  const installed: unknown = JSON.parse(
    readFileSync(join(root, "node_modules", "@playwright", "test", "package.json"), "utf8"),
  );
  assert.ok(
    typeof installed === "object" && installed !== null && "version" in installed,
    "@playwright/test's package.json says no version",
  );
  assert.match(
    image,
    new RegExp(
      `^mcr\\.microsoft\\.com/playwright:v${String(installed.version).replaceAll(".", "\\.")}-noble@sha256:[0-9a-f]{64}$`,
    ),
  );
});

test("the gate's whole run is in that image, its browsers started there, with Swift and node beside them", () => {
  const dockerfile = readFileSync(join(root, "one-gate.Dockerfile"), "utf8").split("\n");
  assert.deepEqual(
    dockerfile.filter((line) => line.startsWith("FROM ")),
    [`FROM ${image}`],
  );
  assert.ok(
    dockerfile.includes(`ENV ${environment.inImage}=1`),
    `one-gate.Dockerfile has no line ENV ${environment.inImage}=1: npm run pw would ask for Docker, which that container has none of`,
  );
});

test("apple.com's probe of the pages only Chrome plays runs on that image, Chrome beside its Chromium", () => {
  const dockerfile = readFileSync(join(root, "reference", "chrome.Dockerfile"), "utf8");
  assert.deepEqual(
    dockerfile.split("\n").filter((line) => line.startsWith("FROM ")),
    [`FROM ${image}`],
  );
});

test("a part's proof is its look table, and no part keeps a golden record", () => {
  for (const part of readParts()) {
    assert.ok(existsSync(join(root, part.dir, `${part.name}.look.ts`)), `${part.dir} has no ${part.name}.look.ts`);
    const stale = readdirSync(join(root, part.dir)).filter((file) => file.startsWith("golden"));
    assert.deepEqual(stale, [], `${part.dir} keeps ${stale.join(", ")}: decision 102 deleted them`);
  }
});

test("the repository holds no Go: the kit is Swift, its checks TypeScript and Swift (decision 106)", () => {
  const goFiles = globSync("**/{*.go,go.mod,go.sum,go.work,tools.mod,tools.sum,.golangci.yml,.golangci.yaml}", {
    cwd: root,
    exclude: (path) => ignoredDirs.has(basename(path)),
  });
  assert.deepEqual(goFiles, [], "delete them (decision 106): the last Go kit is the tag go-last");
});

test("the parts are each set's directories, by name across both sets, and their examples each part's by file name", (context) => {
  const tree = scratchDirectory(context, "ciderui-parts-");
  const example = (dir: string, file: string): void => {
    mkdirSync(join(tree, dir, "examples"), { recursive: true });
    writeFileSync(join(tree, dir, "examples", file), `<p>${file}</p>`);
  };
  example("components/site/b", "z.html");
  example("components/site/b", "a.html");
  writeFileSync(join(tree, "components", "site", "b", "examples", "notes.txt"), "not an example");
  example("components/site/d", "x.html");
  example("components/console/c", "y.html");
  writeFileSync(join(tree, "components", "site", "README.md"), "a file beside the parts");
  assert.deepEqual(readParts(tree), [
    { set: "site", name: "b", dir: "components/site/b" },
    { set: "console", name: "c", dir: "components/console/c" },
    { set: "site", name: "d", dir: "components/site/d" },
  ]);
  assert.deepEqual(readExamples(tree), [
    { set: "site", sheet: "site", part: "b", id: "a", markup: "<p>a.html</p>" },
    { set: "site", sheet: "site", part: "b", id: "z", markup: "<p>z.html</p>" },
    { set: "console", sheet: "console", part: "c", id: "y", markup: "<p>y.html</p>" },
    { set: "site", sheet: "site", part: "d", id: "x", markup: "<p>x.html</p>" },
  ]);
});

test("the sweeps read each set's examples on its sheet, and each Zola theme part's on the theme's pages' two", () => {
  const swept = readSweptExamples();
  assert.deepEqual(swept.slice(0, readExamples().length), readExamples());
  assert.deepEqual(
    [...new Set(swept.filter(({ sheet }) => sheet === "zola").map(({ part }) => part))],
    readThemeParts(),
  );
});

test("an example is framed as its set's page holds it, and shown on a surface inside its wrapper", () => {
  const site = { set: "site", sheet: "site", part: "pill-button", id: "default", markup: "<a>x</a>" } as const;
  const console = {
    set: "console",
    sheet: "console",
    part: "console-button",
    id: "default",
    markup: "<a>x</a>",
  } as const;
  assert.equal(framed(site), "<a>x</a>");
  assert.equal(framed(console), '<div class="cui-console-page"><a>x</a></div>');
  assert.deepEqual(
    surfaces.console.map((surface) => [surface.name, on(surface, console)]),
    [
      ["page", '<div class="cui-console-page"><a>x</a></div>'],
      ["dark", '<div class="cui-console-page" style="color-scheme: dark"><a>x</a></div>'],
      ["card", '<div class="cui-console-page"><div class="cui-console-card"><a>x</a></div></div>'],
      [
        "card dark",
        '<div class="cui-console-page" style="color-scheme: dark"><div class="cui-console-card"><a>x</a></div></div>',
      ],
    ],
  );
  assert.deepEqual(
    surfaces.site.map((surface) => [surface.name, on(surface, site)]),
    [
      ["page", '<div class="cui-light"><a>x</a></div>'],
      ["dark", '<div class="cui-dark"><a>x</a></div>'],
    ],
  );
});

test("a page's sheet is each file it links as it ships, its fonts served from the run's origin", () => {
  const moved = (file: string): string =>
    readFileSync(join(root, file), "utf8").replaceAll("url(fonts/", "url(http://fonts.test/");
  assert.equal(readSheet("console", "http://fonts.test/"), moved("dist/console.css"));
  assert.equal(
    readSheet("zola", "http://fonts.test/"),
    [moved("dist/site.css"), moved("zola/static/ciderui-zola.css")].join("\n"),
  );
  assert.match(readSheet("site", "http://fonts.test/"), /url\(http:\/\/fonts\.test\/inter-/);
  assert.equal(readShipped("site"), readFileSync(join(root, "dist", "site.css"), "utf8"));
  assert.equal(
    readShipped("zola").replaceAll("url(fonts/", "url(http://fonts.test/"),
    readSheet("zola", "http://fonts.test/"),
  );
});

test("a sweep's document is its markup on its sheet, its fonts served, a font's url of another form refused", () => {
  assert.equal(
    sweepDocument("@font-face{src:url(fonts/a.woff2)}", "<p>x</p>"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>@font-face{src:url(${fontsOrigin}a.woff2)}</style></head><body><p>x</p></body></html>`,
  );
  for (const form of [
    'url("fonts/a.woff2")',
    "url('../fonts/a.woff2')",
    "url(../../fonts/a.woff2)",
    "url(./fonts/a.woff2)",
    "url('/fonts/a.woff2')",
    "url( fonts/a.woff2)",
  ]) {
    assert.throws(
      () => sweepDocument(`@font-face{src:${form}}`, ""),
      new RegExp(`^Error: a sweep's sheet names its fonts in a form document\\.ts does not move to ${fontsOrigin}$`),
      form,
    );
  }
});

test("an example is written in the page's language, a dark site one inside a cui-dark section, a dark console one under the system's dark", () => {
  const document = html("p{}", { example: "<p>x</p>", dark: true, lang: "zh-Hant" }, "site");
  assert.match(document, /^<!doctype html><html lang="zh-Hant">.*<style>p\{\}<\/style>/);
  assert.match(document, /<body><section class="cui-dark"><p>x<\/p><\/section><\/body><\/html>$/);
  assert.match(
    html("p{}", { example: "<p>x</p>", dark: true, lang: "en" }, "console"),
    /^<!doctype html><html lang="en" style="color-scheme: dark">.*<body><p>x<\/p><\/body>/s,
  );
  assert.match(
    html("p{}", { example: "<p>x</p>", dark: false, lang: "en" }, "console"),
    /<html lang="en"><head>.*<body><p>x<\/p><\/body>/s,
  );
});

test("a check's verdict names the part, the case, the width, the target and the state put on it", () => {
  const want = kit("why", { color: "red" });
  assert.equal(
    checkLabel("pill-button", "default", 1200, { target: ".cui-pill-button", want }),
    "pill-button default at 1200px: .cui-pill-button",
  );
  assert.equal(
    checkLabel("pill-button", "a", 390, { target: ".cui-pill-button", pseudo: "::before", state: "hover", want }),
    "pill-button a at 390px: .cui-pill-button::before hovered",
  );
  assert.equal(
    checkLabel("field", "b", 900, { target: "input", state: "focus", on: "label", want }),
    "field b at 900px: input focused on label",
  );
  assert.equal(
    checkLabel("pill-button", "c", 1200, { target: ".cui-pill-button", state: "press", want }),
    "pill-button c at 1200px: .cui-pill-button pressed",
  );
});

test("a value named at a width the case does not read is refused", () => {
  const values = { 1600: "1600px", 1440: "1440px", 1200: "1200px" };
  const check = { target: ".cui-pill-button", want: kit("why", { "box-width": values }) };
  assert.throws(
    () => look(pillButton, [{ name: "a", example: "default", widths: [1200, 900], checks: [check] }]),
    /pill-button a: \.cui-pill-button names a value at 1600, 1440px, a width the case does not read \(1200, 900\): add it to the case's widths, or leave its value out$/,
  );
});

test("the run's line names its counts, a skip only where one was, and its three slowest files", () => {
  const files = new Map([
    ["a.look.ts", 1000],
    ["b.look.ts", 4000],
    ["c.look.ts", 2000],
    ["d.look.ts", 3000],
  ]);
  const tally: Tally = { passed: 3, failed: 1, skipped: 0, reasons: new Map(), files, ms: 5400 };
  assert.equal(
    summary(tally),
    "pw: 3 passed, 1 failed in 5.4s; slowest: b.look.ts 4.0s, d.look.ts 3.0s, c.look.ts 2.0s",
  );
  assert.match(summary({ ...tally, skipped: 2 }), /^pw: 3 passed, 1 failed, 2 skipped in/);
});

test("a run's report.json is read into its failures, each with its rerun and trace, its errors and its tally by file and describe", () => {
  const result = (duration: number, errors: readonly string[] = [], trace?: string): object => ({
    duration,
    errors: errors.map((message) => ({ message })),
    attachments: trace === undefined ? [] : [{ name: "trace", path: trace }],
  });
  const report = readReport({
    suites: [
      {
        title: "browser/look/look.spec.ts",
        file: "browser/look/look.spec.ts",
        specs: [],
        suites: [
          {
            title: "pill-button",
            file: "browser/look/look.spec.ts",
            specs: [
              {
                title: "pill-button default",
                line: 40,
                tests: [
                  { projectName: "chromium", status: "expected", results: [result(1000)] },
                  {
                    projectName: "webkit",
                    status: "unexpected",
                    results: [result(2000, ["a wrong color\nwant red"], "/tmp/t.zip")],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        title: "browser/axe/axe.spec.ts",
        file: "browser/axe/axe.spec.ts",
        specs: [
          {
            title: "list",
            line: 9,
            tests: [
              {
                projectName: "chromium",
                status: "skipped",
                annotations: [{ type: "skip", description: "read in WebKit alone" }],
                results: [],
              },
            ],
          },
        ],
      },
    ],
    errors: [{ message: "a setup's import failed" }],
    stats: { duration: 5400, expected: 1, unexpected: 1, flaky: 0, skipped: 1 },
  });
  assert.deepEqual(report.failures, [
    {
      file: "browser/look/look.spec.ts",
      line: 40,
      project: "webkit",
      title: "pill-button default",
      messages: ["a wrong color\nwant red"],
      traces: ["/tmp/t.zip"],
    },
  ]);
  assert.deepEqual(report.errors, ["a setup's import failed"]);
  assert.deepEqual(
    { passed: report.tally.passed, failed: report.tally.failed, skipped: report.tally.skipped, ms: report.tally.ms },
    { passed: 1, failed: 1, skipped: 1, ms: 5400 },
  );
  assert.deepEqual([...report.tally.files], [["browser/look/look.spec.ts pill-button", 3000]]);
  assert.deepEqual(reportLines(report), [
    "",
    "✘ [webkit] pill-button default (browser/look/look.spec.ts:40)",
    "↳ a wrong color",
    "↳ want red",
    "↳ rerun: npm run pw -- browser/look/look.spec.ts --project=webkit -g ' pill-button default$'",
    "↳ trace: /tmp/t.zip (the container's; npx playwright show-trace reads it)",
    "",
    "✘ outside any test: a setup's import failed",
    "",
    "pw: 1 skipped: read in WebKit alone",
    "pw: 1 passed, 1 failed, 1 skipped in 5.4s; slowest: browser/look/look.spec.ts pill-button 3.0s",
  ]);
  assert.throws(() => readReport({ suites: {} }), /report\.json: the report's suites is not a list/);
});

test("a run is refused for an error outside any test, a test that failed or passed on a retry alone, and no engine's test that passed", () => {
  const report = (errors: readonly string[], ...ran: readonly (readonly [project: string, status: string])[]): Report =>
    readReport({
      suites: [
        {
          title: "browser/axe/axe.spec.ts",
          specs: ran.map(([projectName, status]) => ({
            title: "list",
            line: 9,
            tests: [{ projectName, status, annotations: [], results: [] }],
          })),
        },
      ],
      errors: errors.map((message) => ({ message })),
      stats: { duration: 1 },
    });
  const passed = ["chromium", "expected"] as const;
  const stale = ["stale", "expected"] as const;
  assert.equal(refusal(report([], stale, passed, ["webkit", "skipped"])), undefined);
  assert.equal(report([], stale, passed).tally.passed, 1);
  assert.equal(refusal(report(["x"], passed)), "1 errors outside any test");
  assert.equal(refusal(report([], passed, ["webkit", "unexpected"])), "1 tests failed");
  assert.equal(refusal(report([], passed, ["webkit", "flaky"])), "1 tests failed");
  assert.equal(refusal(report([], stale, ["webkit", "skipped"])), "no test of an engine's project passed");
});

test("a test every engine's project skipped is refused by its place, its title and its reasons", () => {
  const report = (reasons: Readonly<Record<string, string>>): Report =>
    readReport({
      suites: [
        {
          title: "browser/touch/touch.spec.ts",
          specs: [
            {
              title: "a control is 44px",
              line: 12,
              tests: Object.entries(reasons).map(([projectName, description]) => ({
                projectName,
                status: description === "" ? "expected" : "skipped",
                annotations: description === "" ? [] : [{ type: "skip", description }],
                results: [],
              })),
            },
            {
              title: "another",
              line: 30,
              tests: [{ projectName: "chromium", status: "expected", annotations: [], results: [] }],
            },
          ],
        },
      ],
      errors: [],
      stats: { duration: 1 },
    });
  const everywhere = report({ chromium: "read in WebKit", webkit: "read in Chromium", firefox: "read in Chromium" });
  assert.equal(refusal(everywhere), "1 tests ran in no engine: run each in one, or take it out");
  assert.deepEqual(reportLines(everywhere), [
    "",
    '✘ browser/touch/touch.spec.ts:12 "a control is 44px": skipped in every engine: read in WebKit; read in Chromium',
    "",
    "pw: 2 skipped: read in Chromium",
    "pw: 1 skipped: read in WebKit",
    "pw: 1 passed, 0 failed, 3 skipped in 0.0s; slowest: ",
  ]);
  assert.equal(refusal(report({ chromium: "read in WebKit", webkit: "", firefox: "read in WebKit" })), undefined);
  const never = readReport({
    suites: [
      {
        title: "browser/touch/touch.spec.ts",
        specs: [
          {
            title: "a control is 44px",
            line: 12,
            tests: ["chromium", "webkit", "firefox"].map((projectName) => ({
              projectName,
              status: "skipped",
              annotations: [],
              results: [],
            })),
          },
        ],
      },
    ],
    errors: [],
    stats: { duration: 1 },
  });
  assert.deepEqual(never.ranInNone, [], "a run that ended before its tests began names its failure, not each of them");
  assert.deepEqual(
    [...never.tally.reasons],
    [["not run: the run ended, or a project it depends on failed, before it began", 3]],
  );
  // a run of fewer engines, as npm run pw's without Firefox, may leave out the one that reads it
  assert.equal(refusal(report({ chromium: "read in Firefox", webkit: "read in Firefox" })), undefined);
});

test("a sweep's exception lets off the fault it names in its example alone, and is refused once it lets none off", () => {
  const finding = { rule: "color-contrast", undecided: "bgOverlap", target: "p", said: "overlapped" };
  const letOff = {
    place: "some.ts's list",
    said: ({ target }: { target: string }): string => `<${target}>`,
    entries: [{ example: "a/b", rule: "color-contrast", target: "p", undecided: "bgOverlap", reason: "why" }],
  };
  const fix = ": draw it so that axe can read it, or list it in some.ts's list with the reason";
  const found = [{ at: "page at 390px", finding }];
  assert.deepEqual(undecidedVerdict("a/b", found, letOff), []);
  assert.deepEqual(undecidedVerdict("a/c", found, letOff), [
    `on the page at 390px: color-contrast (undecided: bgOverlap) p: overlapped${fix}`,
  ]);
  const colors = { fg: "#ffffff", bg: "#ffffff" };
  assert.deepEqual(
    undecidedVerdict("a/b", [{ at: "card", finding: { ...finding, undecided: "equalRatio", colors } }], letOff),
    [
      `on the card: color-contrast (undecided: equalRatio) p: overlapped (#ffffff on #ffffff)${fix}`,
      "<p> of a/b is let off and no such fault is read: take its entry out of some.ts's list, or correct it where it names another",
    ],
  );
  const { undecided, ...broken } = finding;
  assert.equal(undecided, "bgOverlap");
  assert.deepEqual(undecidedVerdict("a/b", [...found, { at: "card", finding: broken }], letOff), [
    "on the card: color-contrast p: overlapped",
  ]);
  assert.deepEqual(
    undecidedVerdict("a/b", [...found, { at: "card", finding: { ...finding, rule: "link-in-text-block" } }], letOff),
    [`on the card: link-in-text-block (undecided: bgOverlap) p: overlapped${fix}`],
  );
  assert.throws(() => {
    refuseUnknownExamples(letOff, [{ part: "a", id: "c" }]);
  }, /^Error: p of a\/b is let off, and there is no such example: name one, or take the entry out of some\.ts's list$/);
});

test("a failure's rerun names its file, its project and its title, escaped for -g and the shell", () => {
  assert.equal(
    rerun("browser/look/look.spec.ts", "chromium", "pill-button touch press"),
    "npm run pw -- browser/look/look.spec.ts --project=chromium -g ' pill-button touch press$'",
  );
  assert.equal(
    rerun("browser/axe/axe.spec.ts", "webkit", "list (zh) at 390px: it's"),
    `npm run pw -- browser/axe/axe.spec.ts --project=webkit -g ' list \\(zh\\) at 390px: it'\\''s$'`,
  );
  assert.equal(
    rerun("browser/axe/axe.spec.ts", "firefox", "list"),
    "CIDERUI_FIREFOX=1 npm run pw -- browser/axe/axe.spec.ts --project=firefox -g ' list$'",
    "a run without the variable has no project firefox",
  );
  assert.equal(
    rerun("browser/a b.spec.ts", "web kit", "x"),
    "npm run pw -- 'browser/a b.spec.ts' --project='web kit' -g ' x$'",
    "a file or project of more than one word is quoted",
  );
});

interface Rect {
  readonly height: number;
  readonly width: number;
  readonly top: number;
  readonly left: number;
}

interface FakeElement {
  readonly styles: Readonly<Record<string, string>>;
  readonly pseudoStyles?: Readonly<Record<string, string>>;
  readonly parentElement: FakeElement | null;
  getBoundingClientRect: () => Rect & { readonly right: number };
  getAttribute: (name: string) => string | null;
}

class FakeShape {
  readonly styles: Readonly<Record<string, string>> = {};
  readonly parentElement: FakeElement | FakeShape;
  readonly bbox: Rect & { readonly x: number; readonly y: number };
  readonly ctm: Readonly<Record<"a" | "b" | "c" | "d" | "e" | "f", number>>;
  readonly drawn: boolean;
  constructor(
    bbox: FakeShape["bbox"],
    ctm: FakeShape["ctm"],
    parentElement: FakeElement | FakeShape = fake({}),
    drawn = true,
  ) {
    this.bbox = bbox;
    this.ctm = ctm;
    this.parentElement = parentElement;
    this.drawn = drawn;
  }
  getBBox(): FakeShape["bbox"] {
    if (!this.drawn) {
      throw new Error("getBBox of a shape not drawn, as Firefox refuses it");
    }
    return this.bbox;
  }
  getScreenCTM(): FakeShape["ctm"] {
    return this.ctm;
  }
  getClientRects(): readonly unknown[] {
    return this.drawn ? [{}] : [];
  }
  // a stroke's box, which a drawn shape's read must not take
  getBoundingClientRect(): Rect & { readonly right: number } {
    return { top: -99, left: -99, width: 999, height: 999, right: 900 };
  }
}

class FakeSvg extends FakeShape {}

interface Found {
  readonly tagName: string;
  readonly classList: readonly string[];
}

interface FakePage {
  readonly activeElement?: unknown;
  readonly elementFromPoint?: (x: number, y: number) => Found | null;
}

function readFake(
  target: FakeElement | FakeShape | null,
  props: readonly string[],
  pseudo: string | null = null,
  around: FakePage = {},
): unknown {
  const known = new Set(["-webkit-user-select", "color", "content"]);
  const context = createContext({
    document: {
      querySelector: () => target,
      activeElement: around.activeElement ?? null,
      elementFromPoint: around.elementFromPoint ?? (() => null),
    },
    getComputedStyle: (el: FakeElement, of: string | null = null) => ({
      getPropertyValue: (prop: string) => (of === null ? el.styles : (el.pseudoStyles ?? el.styles))[prop] ?? "",
    }),
    CSS: { supports: (prop: string) => known.has(prop) },
    SVGGraphicsElement: FakeShape,
    SVGSVGElement: FakeSvg,
    args: { selector: "p", pseudo, props },
  });
  return runInContext(`(${readValues.toString()})(args)`, context);
}

function fake(
  styles: Readonly<Record<string, string>>,
  parentElement: FakeElement | null = null,
  attributes: Readonly<Record<string, string>> = {},
  pseudoStyles?: Readonly<Record<string, string>>,
): FakeElement {
  return {
    styles,
    ...(pseudoStyles === undefined ? {} : { pseudoStyles }),
    parentElement,
    getBoundingClientRect: () => ({ height: 0, width: 0, top: 0, left: 0, right: 0 }),
    getAttribute: (name) => attributes[name] ?? null,
  };
}

// a value made in the context is of its realm
function plain(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

test("a property the engine knows only by its -webkit- name is read under it, and one it knows by neither refused", () => {
  const el = fake({ "-webkit-user-select": "none", color: "rgb(0, 0, 0)" });
  assert.deepEqual(plain(readFake(el, ["user-select", "color"])), { "user-select": "none", color: "rgb(0, 0, 0)" });
  assert.throws(() => readFake(el, ["colr"]), /unknown property colr/);
});

test("a content of attr() is the attribute's value as CSS writes a string, and an attribute missing refused", () => {
  const read = (label: string): unknown =>
    plain(readFake(fake({ content: "attr(data-label)" }, null, { "data-label": label }), ["content"], "::before"));
  assert.deepEqual(read("Schedule"), { content: '"Schedule"' });
  assert.deepEqual(read('a "b" \\ c\nd'), { content: '"a \\"b\\" \\\\ c\\a d"' });
  assert.deepEqual(plain(readFake(fake({ content: "none" }), ["content"], "::before")), { content: "none" });
  assert.throws(
    () => readFake(fake({ content: "attr(data-label)" }), ["content"], "::before"),
    /p has no data-label for its content's attr\(data-label\)/,
  );
});

test("a user-select of auto is its nearest ancestor's not auto, as Chromium and WebKit compute it", () => {
  const read = (grandparent: string): unknown => {
    const auto = { "-webkit-user-select": "auto" };
    return plain(readFake(fake(auto, fake(auto, fake({ "-webkit-user-select": grandparent }))), ["user-select"]));
  };
  assert.deepEqual(read("none"), { "user-select": "none" });
  assert.deepEqual(read("text"), { "user-select": "text" });
  assert.deepEqual(read("auto"), { "user-select": "auto" });
});

test("a pseudo-element's user-select of auto is its element's, then its ancestors'", () => {
  const parent = fake({ "-webkit-user-select": "text" });
  const el = fake({ "-webkit-user-select": "none" }, parent, {}, { "-webkit-user-select": "auto" });
  assert.deepEqual(plain(readFake(el, ["user-select"], "::before")), { "user-select": "none" });
});

test("a read of a selector that finds nothing is refused, naming the selector", () => {
  assert.throws(() => readFake(null, ["color"]), /^Error: no element for p$/);
});

test("focused is whether the target has the focus", () => {
  const el = fake({});
  assert.deepEqual(plain(readFake(el, ["focused"], null, { activeElement: el })), { focused: "true" });
  assert.deepEqual(plain(readFake(el, ["focused"], null, { activeElement: fake({}) })), { focused: "false" });
});

test("hit is what the pointer finds at the box's four corners, a tenth in, and its center", () => {
  const el = {
    ...fake({}),
    getBoundingClientRect: () => ({ top: 100, left: 200, width: 50, height: 10, right: 250 }),
  };
  const points: string[] = [];
  const elementFromPoint = (x: number, y: number): Found | null => {
    points.push(`${String(x)},${String(y)}`);
    return x === 225 ? { tagName: "A", classList: ["cui-pill-button", "x"] } : null;
  };
  assert.deepEqual(plain(readFake(el, ["hit"], null, { elementFromPoint })), {
    hit: "none none none none a.cui-pill-button.x",
  });
  assert.deepEqual(points, ["205,101", "245,101", "205,109", "245,109", "225,105"]);
});

test("an SVG shape's box is its geometry's through its transforms, not a box holding its stroke", () => {
  const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const line = new FakeShape({ x: 0, y: 70, width: 576, height: 0, top: 70, left: 0 }, identity);
  assert.deepEqual(plain(readFake(line, ["box-y", "box-height", "box-width"])), {
    "box-y": "70px",
    "box-height": "0px",
    "box-width": "576px",
  });
  const half = Math.SQRT1_2;
  const turned = new FakeShape(
    { x: 0, y: 0, width: 14, height: 0, top: 0, left: 0 },
    { a: half, b: half, c: -half, d: half, e: 10, f: 20 },
  );
  const side = `${String(10 + 14 * half - 10)}px`;
  assert.deepEqual(plain(readFake(turned, ["box-left", "box-top", "box-width", "box-height"])), {
    "box-left": "10px",
    "box-top": "20px",
    "box-width": side,
    "box-height": side,
  });
  const group = new FakeShape({ x: 0, y: 60, width: 576, height: 10, top: 60, left: 0 }, identity);
  const grouped = new FakeShape({ x: 0, y: 70, width: 576, height: 0, top: 70, left: 0 }, identity, group);
  assert.deepEqual(plain(readFake(grouped, ["box-y"])), { "box-y": "10px" });
  const hidden = new FakeShape({ x: 0, y: 70, width: 576, height: 0, top: 70, left: 0 }, identity, fake({}), false);
  assert.deepEqual(plain(readFake(hidden, ["box-height"])), { "box-height": "999px" });
  const square = new FakeShape(
    { x: 0, y: 0, width: 10, height: 10, top: 0, left: 0 },
    { a: 0, b: 1, c: -1, d: 0, e: 100, f: 0 },
  );
  assert.deepEqual(plain(readFake(square, ["box-left", "box-top", "box-width", "box-height", "box-right"])), {
    "box-left": "90px",
    "box-top": "0px",
    "box-width": "10px",
    "box-height": "10px",
    "box-right": "100px",
  });
  const column = new FakeShape({ x: 40, y: 0, width: 10, height: 10, top: 0, left: 40 }, identity);
  const cell = new FakeShape({ x: 50, y: 0, width: 4, height: 4, top: 0, left: 50 }, identity, column);
  assert.deepEqual(plain(readFake(cell, ["box-x"])), { "box-x": "10px" });
});

test("an <svg> is read as a CSS box, its box the element's", () => {
  const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const svg = new FakeSvg({ x: 0, y: 0, width: 10, height: 10, top: 0, left: 0 }, identity);
  assert.deepEqual(plain(readFake(svg, ["box-height"])), { "box-height": "999px" });
});

// each value of `live` at rest and hovered beside the one `recorded` holds in its place, "none" where it holds none
function restAndHover(live: ApplePage, recorded: ApplePage): { live: string[]; recorded: string[] } {
  const rows = Object.entries(live.probes).flatMap(([probe, byWidth]) =>
    Object.entries(byWidth).flatMap(([width, read]) => {
      const old = recorded.probes[probe]?.[Number(width)];
      return [
        { state: "rest", styles: read?.styles, theirs: old?.styles },
        { state: "hover", styles: read?.states["hover"], theirs: old?.states["hover"] },
      ].flatMap(({ state, styles, theirs }) => {
        const at = `${live.name}:${probe} ${state} at ${width}px`;
        assert.ok(Object.keys(styles ?? {}).length > 0, `${at}: ${live.file} holds no property: read the page again`);
        return Object.entries(styles ?? {}).map(([prop, value]) => ({
          live: `${at}: ${prop} ${value}`,
          recorded: `${at}: ${prop} ${theirs?.[prop] ?? "none"}`,
        }));
      });
    }),
  );
  assert.ok(rows.length > 0, `${live.file} holds no probe of ${live.name}`);
  return { live: rows.map((row) => row.live), recorded: rows.map((row) => row.recorded) };
}

test("the press record's rest and hover are the 2026-10-19 records', each of its values held there", () => {
  for (const [press, live] of [
    [storePress, store],
    [homePress, home],
  ] as const) {
    const read = restAndHover(press, live);
    assert.deepEqual(read.live, read.recorded);
  }
});

test("a press record's probe, width or property that the other record lacks is a difference, and a probe of nothing is refused", () => {
  const styles = { color: "red" };
  const recordOf = (probes: ApplePage["probes"]): ApplePage => ({ ...page, probes });
  const read = { styles, states: { hover: styles } };
  const live = recordOf({ button: { 1200: read } });
  for (const lacking of [
    recordOf({ link: { 1200: read } }),
    recordOf({ button: { 900: read } }),
    recordOf({ button: { 1200: { styles: { width: "1px" }, states: { hover: { width: "1px" } } } } }),
  ]) {
    assert.deepEqual(restAndHover(live, lacking).recorded, [
      "test:button rest at 1200px: color none",
      "test:button hover at 1200px: color none",
    ]);
  }
  assert.throws(() => restAndHover(recordOf({}), live), /fixture\.ts holds no probe of test/);
  assert.throws(
    () => restAndHover(recordOf({ button: { 1200: { styles, states: {} } } }), live),
    /test:button hover at 1200px: fixture\.ts holds no property/,
  );
});

test("a list of lengths is its want length by length, within a thirty-second of a pixel", () => {
  takesAsWant("grid-template-columns", "76.828125px 1115.171875px", "76.8281px 1115.17px");
  refusesAsWant("grid-template-columns", "77px 1115px", "76.8281px 1115.17px");
  refusesAsWant("grid-template-columns", "76.8281px", "76.8281px 1115.17px");
  takesAsWant("padding", "8px 16px", "8px 16.01px");
  refusesAsWant("padding", "8px 16px", "8px 16.1px");
  refusesAsWant("transform", "matrix(1, 0, 0, 1, -25.5, -22)", "matrix(1, 0, 0, 1, -25.875, -22)");
});

const ascPage = {
  file: "asc.ts",
  name: "button",
  path: "/apps/<app>",
  browser: "Chrome/154.0.0.0",
  date: "2026-10-24T03:56:03.339Z",
  width: 1920,
  readBy: {},
  probes: { button: { styles: { color: "oklch(0 0 0 / 0.85)" }, box: { width: 60, height: 28 } } },
} as const satisfies AscPage;

const ascTokens = {
  file: "tokens.ts",
  browser: "Chrome/154.0.0.0",
  date: "2026-10-24T09:08:51.595Z",
  tokens: { "space-pageMarginSm": "1rem" },
} as const satisfies AscTokens;

test("an App Store Connect want names its page, probe and window, at every width alike, and reads no width", () => {
  const wants = asc(ascPage, "button", ["color", "box-height"]);
  assert.deepEqual(wants.at(390), wants.at(1200));
  assert.deepEqual(wants.at(390).get("box-height"), {
    value: "28px",
    source: "asc.ts button:button box-height at 1920px (Chrome/154.0.0.0, 2026-10-24)",
  });
  assert.throws(
    () => asc(ascPage, "button", ["box-width"]),
    /^Error: asc\(button, "button"\): a record reads no width \(box-width\): it is the text's: write it kit\(reason, \{ … \}\)$/,
  );
});

test("an App Store Connect want fails, naming its file, on a probe or property it does not hold", () => {
  // widened, so tsc does not hold the probe's name to a literal
  const read: AscPage = ascPage;
  assert.throws(
    () => asc(read, "link", ["color"]).at(1200),
    /^Error: asc\.ts has no link: name a probe it holds \(button\), read the page again with link among its spec's probes \(reference\/asc\/pages\.ts, then node reference\/asc\/probe\.ts --run button\), or write the value kit\(reason, \{ … \}\)$/,
  );
  assert.throws(
    () => asc(ascPage, "button", ["padding"]).at(1200),
    /^Error: asc\.ts has no padding in button:button: name a property it holds, read the page again with padding among the probe's \(reference\/asc\/pages\.ts, then node reference\/asc\/probe\.ts --run button\), or write the value kit\(reason, \{ … \}\)$/,
  );
  const boxless: AscPage = { ...ascPage, probes: { button: { styles: {} } } };
  assert.throws(() => asc(boxless, "button", ["box-height"]).at(1200), /has no box-height in button:button/);
});

test("an App Store Connect want read at a narrower window holds between the console's steps around it alone", () => {
  const narrow = { ...ascPage, width: 390 } as const satisfies AscPage;
  assert.equal(asc(narrow, "button", ["color"]).at(640).get("color")?.value, "oklch(0 0 0 / 0.85)");
  assert.throws(
    () => asc(narrow, "button", ["color"]).at(641),
    /read in a window 390px wide, a layout the console draws from 0px to 640px alone, not at 641px/,
  );
  const tablet = { ...ascPage, width: 1024 } as const satisfies AscPage;
  assert.equal(asc(tablet, "button", ["color"]).at(1024).get("color")?.value, "oklch(0 0 0 / 0.85)");
  assert.throws(() => asc(tablet, "button", ["color"]).at(1023), /draws at 1024px alone, not at 1023px/);
  assert.throws(() => asc(tablet, "button", ["color"]).at(1025), /not at 1025px/);
  const wide = { ...ascPage, width: 1025 } as const satisfies AscPage;
  assert.equal(asc(wide, "button", ["color"]).at(1600).get("color")?.value, "oklch(0 0 0 / 0.85)");
  assert.throws(() => asc(wide, "button", ["color"]).at(390), /draws from 1025px alone, not at 390px: move the check/);
});

test("a token's want is computed in the page on its property, a box's on height or width", () => {
  const props = ["box-top", "box-left", "box-right", "box-x", "box-y", "box-width", "box-height", "padding-top"];
  const wants = tb(ascTokens, Object.fromEntries(props.map((prop) => [prop, "space-pageMarginSm"]))).at(1200);
  assert.deepEqual(wants.get("box-top"), {
    value: "1rem",
    source: "tokens.ts --tb-space-pageMarginSm: 1rem (Chrome/154.0.0.0, 2026-10-24)",
    computed: "width",
  });
  assert.deepEqual(
    props.map((prop) => [prop, wants.get(prop)?.computed]),
    [
      ["box-top", "width"],
      ["box-left", "width"],
      ["box-right", "width"],
      ["box-x", "width"],
      ["box-y", "width"],
      ["box-width", "width"],
      ["box-height", "height"],
      ["padding-top", "padding-top"],
    ],
  );
  assert.equal(
    tb(ascTokens, { "box-shadow": "space-pageMarginSm" }).at(1200).get("box-shadow")?.computed,
    "box-shadow",
  );
});

test("a token the record does not hold fails, naming its file and the token", () => {
  const read: AscTokens = ascTokens;
  assert.throws(
    () => tb(read, { color: "color-label" }).at(1200),
    /^Error: tokens\.ts has no --tb-color-label: name a token it holds, read the tokens again, which writes every token a tb\(\) call names \(node reference\/asc\/probe\.ts --run tokens\), or write the value kit\(reason, \{ … \}\)$/,
  );
});

test("a first frame needs an input to start it", () => {
  const check = { target: ".cui-pill-button", want: kit("why", { color: "red" }) };
  assert.throws(
    () => look(pillButton, [{ name: "a", example: "default", firstFrame: true, checks: [check] }]),
    /pill-button a: a first frame is what an input started, and the case gives none: give it inputs, or leave firstFrame out$/,
  );
});

test("a check that wants nothing is refused as its table loads, whichever call wrote its want", () => {
  for (const want of [kit("why", {}), record(page, "button", []), asc(ascPage, "button", []), tb(ascTokens, {})]) {
    assert.throws(
      () =>
        look(pillButton, [
          { name: "a", example: "default", widths: [1200], checks: [{ target: ".cui-pill-button", want }] },
        ]),
      /^Error: pill-button a: \.cui-pill-button: the check names no property: write what it wants, or take the check out$/,
    );
  }
});

test("a check that names where its state goes needs a state", () => {
  assert.throws(
    () =>
      look(pillButton, [
        {
          name: "a",
          example: "default",
          checks: [{ target: ".cui-pill-button", on: "a", want: kit("why", { color: "red" }) }],
        },
      ]),
    /pill-button a: \.cui-pill-button names where its state goes \(on\) and no state: give the check its state, or leave on out$/,
  );
});

test("Chromium runs with the records' font rendering, and the other engines as they come", () => {
  const projects = engineProjects(true);
  assert.deepEqual(
    projects.map((project) => project.name),
    ["chromium", "webkit", "firefox"],
  );
  assert.deepEqual(
    engineProjects(false).map((project) => project.name),
    ["chromium", "webkit"],
  );
  assert.deepEqual(
    projects.map((project) => project.use?.launchOptions?.args),
    [chromiumArgs, undefined, undefined],
  );
  assert.deepEqual(chromiumArgs, ["--font-render-hinting=none"]);
});

test("every engine's project depends on the stale project, so a run of any project, file or -g refuses stale stylesheets", () => {
  for (const project of engineProjects(true)) {
    assert.deepEqual(project.dependencies, [staleProject.name], project.name);
  }
  assert.equal(staleProject.testMatch, "browser/harness/stale.setup.ts");
  assert.ok(existsSync(join(root, staleProject.testMatch)), "the stale project's file is gone");
});

test("a run with no output directory of its own is refused, naming npm run pw", () => {
  assert.equal(runDirOf("/tmp/ciderui-run-1"), "/tmp/ciderui-run-1");
  for (const unset of [undefined, ""]) {
    assert.throws(
      () => runDirOf(unset),
      /^Error: CIDERUI_RUN_DIR is not set: Playwright is launched by npm run pw -- <playwright test's arguments>, which gives each run its own output directory; npx playwright test is refused$/,
    );
  }
});

test("a text-align of start is its side on a left-to-right page", () => {
  takesAsWant("text-align", "left", "start");
  refusesAsWant("text-align", "right", "start");
  refusesAsWant("text-align", "center", "start");
});

test("a run reads the parts named, every part with none, and refuses a name of no part", () => {
  assert.deepEqual(readLookFiles(["console-table"]), [
    join(root, "components", "console", "console-table", "console-table.look.ts"),
  ]);
  assert.equal(readLookFiles("every part").length, readParts().length + readThemeParts().length);
  assert.deepEqual(readLookFiles(["list"]), [join(root, "browser", "zola", "list", "list.look.ts")]);
  assert.throws(() => readLookFiles(["console-tabel"]), /^Error: no part console-tabel: a part is a directory of/);
  assert.throws(() => readLookFiles(["pill-button", "bnt", "lsit"]), /^Error: no part bnt, lsit: /);
});

test("a table is its look file's export, the value look() plans, read with no browser", async (context) => {
  const [table] = await tables(["console-table"]);
  assert.equal(table?.part, "console-table");
  assert.equal(table.css, "components/console/console-table/console-table.css");
  assert.ok(table.cases.length > 10, `console-table plans ${String(table.cases.length)} cases, want more than 10`);
  const other = join(scratchDirectory(context, "ciderui-table-"), "other.look.ts");
  writeFileSync(other, "export const table = { part: 'other', cases: [] };\n");
  await assert.rejects(
    tableOf(other),
    /other\.look\.ts exports no table: write export const table = look\(import\.meta\.dirname, \[\.\.\.\]\)$/,
  );
});

test("parts named select their cases alone, and a name of no part is refused before any browser", async () => {
  const all = await tables("every part");
  const lines = all.flatMap((table) =>
    table.cases.map((testCase) => ({
      part: table.part,
      line: ` chromium browser/look/look.spec.ts ${table.part} ${caseTitle(table, testCase)}`,
    })),
  );
  assert.equal(
    partsPattern(["pill-button", "console-button"]),
    String.raw`look\.spec\.ts (pill-button|console-button) `,
  );
  const both = new RegExp(partsPattern(["pill-button", "console-button"]));
  assert.deepEqual([...new Set(lines.filter(({ line }) => both.test(line)).map(({ part }) => part))].toSorted(), [
    "console-button",
    "pill-button",
  ]);
  assert.throws(() => partsPattern(["bnt"]), /^Error: no part bnt: a part is a directory of/);
});

test("a case's rerun runs it alone, and a part's narrow run its cases alone, among every case of every table", async () => {
  const all = await tables("every part");
  // -g matches the project, the spec's file, its describe and the test's title, joined
  const lines = all.flatMap((table) =>
    table.cases.map((testCase) => ({
      part: table.part,
      line: ` chromium browser/look/look.spec.ts ${table.part} ${caseTitle(table, testCase)}`,
    })),
  );
  for (const table of all) {
    for (const testCase of table.cases) {
      const pattern = new RegExp(alone(caseTitle(table, testCase)));
      assert.equal(lines.filter(({ line }) => pattern.test(line)).length, 1, caseTitle(table, testCase));
    }
    const narrow = new RegExp(partsPattern([table.part]));
    assert.deepEqual(
      lines.filter(({ line }) => narrow.test(line)).map(({ part }) => part),
      table.cases.map(() => table.part),
    );
  }
});
