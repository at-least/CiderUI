import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "../../browser/harness/parts.ts";
import { scratchDirectory } from "../../browser/harness/scratch.ts";
import { imageRefusal, inImage } from "../image.ts";
import { ident, isObject, readByOther, readsIn } from "../records.ts";
import { pageRecord, readBy, readingOf, recordsDir } from "./apple.ts";
import { inPage } from "./page.ts";
import { specs } from "./pages.ts";
import {
  type Action,
  actionAt,
  actionOf,
  commandOf,
  domNode,
  find,
  lacks,
  lines,
  save,
  specOf,
  strip,
  widthsOf,
} from "./probe.ts";
import { at, attr, defaultWidths, given, type Page, type Probe, pick, touched } from "./spec.ts";

test("every spec builds, names a url and probes, and reads each probe at one of its widths", () => {
  for (const [name, build] of Object.entries(specs)) {
    const page = build();
    assert.ok(page.url !== "" && page.probes.length > 0, `${name}: no url or no probes`);
    const widths = widthsOf(page);
    for (const probe of page.probes) {
      assert.ok(
        probe.widths === undefined || probe.widths.some((width) => widths.includes(width)),
        `${name}: probe ${probe.name} is read at none of the page's widths: its ${String(probe.widths)}, the page's ${String(widths)}`,
      );
    }
  }
});

// the same text of the two alone, as a spec is read here with no page: another selector of the control, or of what is in
// it, is known in the page, where probe.ts compares the elements and refuses the reading (its CLICKED lines)
function readAfterClick(name: string, page: Page): string[] {
  // each holds whatever is clicked
  const wholePage = ["html", "body"];
  const widths = widthsOf(page);
  return page.probes.flatMap((clicking, i) => {
    const first = widths.findIndex((width) => clicking.widths?.includes(width) ?? true);
    return page.probes
      .slice(0, i)
      .filter(
        (probe) =>
          (clicking.click ?? clicking.clickAt ?? clicking.tap) !== undefined &&
          probe.select !== undefined &&
          [clicking.click, clicking.tap, ...wholePage].includes(probe.select) &&
          probe.afterClickOf?.includes(clicking.name) !== true,
      )
      .flatMap((probe) => {
        const after = widths.slice(first + 1).filter((width) => probe.widths?.includes(width) ?? true);
        return after.length === 0
          ? []
          : [
              `${name}: ${probe.name} is read at ${after.join(", ")}px, after ${clicking.name} clicked it or what is in it`,
            ];
      });
  });
}

test("no probe reads the very selector a later one clicks or taps, or the whole page around it, at a width after it", () => {
  assert.deepEqual(
    Object.entries(specs).flatMap(([name, build]) => readAfterClick(name, build())),
    [],
  );
  for (const does of [{ click: ".b" }, { tap: ".b" }] satisfies Partial<Probe>[]) {
    const probes: Probe[] = [
      { name: "itself", select: ".b" },
      { name: "page", select: "body" },
      { name: "other", select: ".c" },
      { name: "before", select: ".b", widths: [900] },
      { name: "opener", select: ".c", ...does },
    ];
    assert.deepEqual(readAfterClick("own", { url: "https://a.test/", widths: [900, 390], probes }), [
      "own: itself is read at 390px, after opener clicked it or what is in it",
      "own: page is read at 390px, after opener clicked it or what is in it",
    ]);
  }
});

test("a probe read as a later one's click left it names a probe after it that clicks or taps", () => {
  const wrong = Object.entries(specs).flatMap(([name, build]) => {
    const { probes } = build();
    return probes.flatMap(({ name: probe, afterClickOf = [] }, i) => {
      const clicking = probes
        .slice(i + 1)
        .filter((one) => (one.click ?? one.clickAt ?? one.tap) !== undefined)
        .map((one) => one.name);
      return afterClickOf
        .filter((by) => !clicking.includes(by))
        .map((by) => `${name}: ${probe}: afterClickOf: "${by}"`);
    });
  });
  assert.deepEqual(wrong, []);
});

test("a state or a pseudo-element of another name does not compile, as each would read the element at rest", () => {
  // tsc's to hold, as the next test's
  const state: { name: string; select: string; states: ["focus-visble"] } extends Probe ? "compiles" : "refused" =
    "refused";
  const pseudo: { name: string; select: string; pseudo: ":befor" } extends Probe ? "compiles" : "refused" = "refused";
  assert.deepEqual([state, pseudo], ["refused", "refused"]);
});

test("a probe with neither an element to select nor markup to add does not compile", () => {
  // tsc's to hold: with such a probe let through, this line is its error
  const named: { readonly name: string } extends Probe ? "compiles" : "refused" = "refused";
  assert.equal(named, "refused");
});

async function recorded(file: string, id: string): Promise<unknown> {
  const module: unknown = await import(pathToFileURL(join(recordsDir, file)).href);
  assert.ok(typeof module === "object" && module !== null, `records/${file} loads as no module`);
  return Object.entries(module).find(([key]) => key === id)?.[1];
}

test("every record is what its readers read, of its spec's url and widths, and read by what its spec says now", async () => {
  const reads = readsIn(root);
  const files = readdirSync(recordsDir).filter((file) => file.endsWith(".ts"));
  const names = files.map((file) => file.replace(/\.ts$/, ""));
  assert.deepEqual(
    new Set(names.map(ident)),
    new Set(reads.apple.keys()),
    "a record no reader imports, or a page read with no record",
  );
  for (const name of names) {
    const id = ident(name);
    const page = await recorded(`${name}.ts`, id);
    assert.ok(
      typeof page === "object" && page !== null && "probes" in page && "url" in page,
      `records/${name}.ts exports no ${id} with its probes and its url`,
    );
    const spec = specs[name]?.();
    assert.ok(spec !== undefined, `records/${name}.ts: pages.ts has no spec ${name}`);
    assert.equal(page.url, spec.url, `records/${name}.ts: read on another url than its spec's`);
    const probes = page.probes;
    assert.ok(typeof probes === "object" && probes !== null, `records/${name}.ts: its probes are no object`);
    assert.deepEqual(
      new Set(Object.keys(probes)),
      reads.apple.get(id),
      `records/${name}.ts: node reference/apple.com/probe.ts ${name}`,
    );
    assert.ok("readBy" in page && isObject(page.readBy), `records/${name}.ts: no readBy`);
    const digests = Object.fromEntries(Object.entries(page.readBy).map(([probe, digest]) => [probe, String(digest)]));
    assert.deepEqual(Object.keys(digests), Object.keys(probes), `records/${name}.ts: a digest beside each probe`);
    assert.deepEqual(
      readByOther(digests, readBy(spec)).map(
        (other) => `records/${name}.ts: ${other}, by pages/${name}.ts: node reference/apple.com/probe.ts ${name}`,
      ),
      [],
    );
    const widths = new Set(Object.values(probes).flatMap((byWidth: object) => Object.keys(byWidth).map(Number)));
    for (const width of widths) {
      assert.ok(
        (spec.widths ?? defaultWidths).includes(width),
        `records/${name}.ts: read at ${String(width)}px, not a width of its spec`,
      );
    }
  }
});

test("a record was read by its spec's browser in the image, on Linux, but the one whose spec says why", async () => {
  // reference/apple.com/pages/forums-list.ts says why
  const readOnTheMac = "forums-list";
  const names = readdirSync(recordsDir).map((file) => file.replace(/\.ts$/, ""));
  assert.ok(names.includes(readOnTheMac), `no record is named ${readOnTheMac}: take the exception out`);
  for (const name of names) {
    const file = `${name}.ts`;
    const page = await recorded(file, ident(name));
    const browser = isObject(page) ? page["browser"] : undefined;
    assert.match(
      String(browser),
      new RegExp(`^${specs[name]?.().browser ?? "chromium"} [\\d.]+ on ${name === readOnTheMac ? "darwin" : "linux"}$`),
      `records/${file}: read it in the image: node reference/apple.com/probe.ts ${name}, which outside it says the command`,
    );
  }
});

test("a record is, to the character, what the probe writes of its values, so a page read again changes those alone", async () => {
  for (const file of readdirSync(recordsDir)) {
    const name = file.replace(/\.ts$/, "");
    const page = await recorded(file, ident(name));
    assert.ok(isObject(page) && isObject(page["probes"]), `records/${file}: no page with probes`);
    const widths: Record<string, Record<string, unknown>> = {};
    for (const [probe, byWidth] of Object.entries(page["probes"])) {
      for (const [width, entry] of Object.entries(isObject(byWidth) ? byWidth : {})) {
        (widths[width] ??= {})[probe] = entry;
      }
    }
    const spec = specs[name]?.();
    assert.ok(spec !== undefined, `records/${file}: pages.ts has no spec ${name}`);
    const probes = new Set(Object.keys(page["probes"]));
    const written = pageRecord(readingOf(name, { ...page, widths }), probes, readBy(spec)).split("\n");
    const held = readFileSync(join(recordsDir, file), "utf8").split("\n");
    const other = written.findIndex((line, i) => line !== held[i]);
    assert.equal(written[other], held[other], `records/${file}:${String(other + 1)}`);
    assert.equal(written.length, held.length, `records/${file}: its lines`);
  }
});

test("a record holds each probe's properties in the order its spec reads them, so a page read again moves no line", async () => {
  const moved: string[] = [];
  for (const file of readdirSync(recordsDir)) {
    const name = file.replace(/\.ts$/, "");
    const page = await recorded(file, ident(name));
    assert.ok(isObject(page) && isObject(page["probes"]), `records/${file}: no page with probes`);
    const spec = specs[name]?.();
    for (const [probe, byWidth] of Object.entries(page["probes"])) {
      const reads = spec?.probes.find((one) => one.name === probe);
      const order = [...(reads?.props ?? []), ...(reads?.vars ?? [])];
      for (const [width, entry] of Object.entries(isObject(byWidth) ? byWidth : {})) {
        assert.ok(isObject(entry) && isObject(entry["states"]), `records/${file}: ${probe} at ${width}px`);
        for (const [state, styles] of Object.entries({ rest: entry["styles"], ...entry["states"] })) {
          const held = Object.keys(isObject(styles) ? styles : {});
          if (held.join() !== order.join()) {
            moved.push(`${name}:${probe} at ${width}px, ${state}: held ${held.join(", ")}; read ${order.join(", ")}`);
          }
        }
      }
    }
  }
  assert.deepEqual(moved, []);
});

test("a reading's record holds each probe read at every width it was read at, and refuses one never read", () => {
  const reading = readingOf("buy-tw", {
    url: "https://www.apple.com/tw/",
    finalUrl: "https://www.apple.com/tw/",
    browser: "chromium 151 on linux",
    date: "2026-10-19T00:00:00.000Z",
    widths: {
      "900": { button: { html: "<a>", styles: { color: "red" }, box: { width: 10, height: 20 } }, gone: null },
      "390": {
        button: {
          html: "<a>",
          styles: { color: "blue", "background-image": { viewBox: "0 0 1 1", shapes: [] } },
          states: { hover: { color: "navy" } },
          box: { width: 1.5, height: 2, top: 3, left: 4 },
        },
      },
    },
  });
  const text = pageRecord(reading, new Set(["button"]), { button: "0a" });
  assert.ok(text.includes("export const buyTw = {"), text);
  const [first = ""] = text.split("\n");
  assert.ok(
    first.startsWith("// Code generated by node reference/apple.com/probe.ts ") && first.endsWith(" DO NOT EDIT."),
    `the record's first line marks it generated, so OneGate's standard neither lays it out nor lints it: ${first}`,
  );
  assert.ok(
    text.includes(
      `    button: {\n      390: {\n        styles: {\n          color: "blue",\n        },\n        states: {\n          hover: {\n            color: "navy",\n          },\n        },\n        box: { width: 1.5, height: 2, top: 3, left: 4 },\n      },\n      900: {`,
    ),
    text,
  );
  assert.ok(text.includes("        box: { width: 10, height: 20 },\n"), "a box read with no place is its size alone");
  assert.throws(() => pageRecord(reading, new Set(["gone"]), {}), {
    message: `record(buyTw, "gone"): the buy-tw page's reading has no such probe`,
  });
});

test("a probe's digest changes with its own fields and with what acts before it reads, and with nothing else", () => {
  const base: Page = {
    url: "https://a.test/",
    widths: [900, 390],
    probes: [
      { name: "opener", click: ".menu", select: ".menu", widths: [900] },
      { name: "nav", select: "nav", props: ["color"] },
      { name: "wide", select: "nav", props: ["color"], widths: [900] },
      { name: "late", select: "p", props: ["color"] },
    ],
  };
  const changed = (index: number, more: Partial<Probe>, page: Partial<Page> = {}): string[] => {
    const probes = base.probes.map((probe, i) => (i === index ? { ...probe, ...more } : probe));
    const now = readBy({ ...base, ...page, probes });
    return Object.entries(readBy(base)).flatMap(([name, digest]) => (now[name] === digest ? [] : [name]));
  };
  assert.deepEqual(changed(1, {}), []);
  assert.deepEqual(changed(1, { afterClickOf: ["late"], box: false, vars: [] }), []);
  // written out, a default is what is read where it is left out
  assert.deepEqual(changed(1, { scroll: 0, hoveredMs: 1500, typedMs: 2500, blur: false, type: [], set: [] }), []);
  assert.deepEqual(changed(1, {}, { browser: "chromium", touch: false, waitMs: 0, settleMs: 800 }), []);
  assert.deepEqual(changed(1, { select: "nav.bar" }), ["nav"]);
  assert.deepEqual(changed(1, { states: ["hover"] }), ["nav"]);
  assert.deepEqual(changed(1, { widths: [390] }), ["nav"]);
  assert.deepEqual(changed(0, { click: ".other" }), ["opener", "nav", "wide", "late"]);
  assert.deepEqual(changed(0, { props: ["color"] }), ["opener"]);
  // a click after a probe is before what it reads at a later width alone
  assert.deepEqual(changed(3, { click: "p" }), ["nav", "late"]);
  assert.deepEqual(changed(1, { scroll: 40 }), ["nav"]);
  assert.deepEqual(changed(1, {}, { colorScheme: "dark" }), ["opener", "nav", "wide", "late"]);
  // each thing a probe does to the page is before what the probes after it read
  for (const does of [
    { blur: true },
    { set: [attr("p", "hidden", "")] },
    { hover: "p" },
    { hoverAt: at(1, 1) },
    { tap: "p" },
    { type: ["a"] },
    { click: "p" },
    { clickAt: at(1, 1) },
  ] satisfies Partial<Probe>[]) {
    assert.deepEqual(changed(1, does), ["nav", "wide", "late"], Object.keys(does)[0]);
  }
  const pointed = (field: "clickAt" | "hoverAt" | "pointer", x: number): Record<string, string> =>
    readBy({ ...base, probes: [{ name: "p", select: "p", [field]: at(x, 1) }] });
  for (const field of ["clickAt", "hoverAt", "pointer"] as const) {
    assert.deepEqual(pointed(field, 1), pointed(field, 1));
    assert.notDeepEqual(pointed(field, 1), pointed(field, 2), field);
  }
  assert.deepEqual(readByOther({ nav: "0a", gone: "0b", same: "0c" }, { nav: "1a", same: "0c" }), [
    "nav was read by 0a, and is read by 1a now",
    "gone was read by 0b, and is read by no probe now",
  ]);
});

test("a reading of another shape than the page functions hand back is refused, naming where it is wrong", () => {
  const head = { url: "u", browser: "b", date: "d" };
  const atWidth = (probes: unknown): unknown => ({ ...head, widths: { "390": probes } });
  const cases: [unknown, string][] = [
    [null, "p: no reading with widths"],
    [{ ...head, widths: [] }, "p: no reading with widths"],
    [atWidth([]), "p at 390px is not an object"],
    [atWidth({ a: "x" }), "p at 390px, a is not an object"],
    [atWidth({ a: { styles: [] } }), "p at 390px, a: styles is not an object"],
    [atWidth({ a: { styles: { color: 1 } } }), "p at 390px, a: color is neither a string nor a picture"],
    [
      atWidth({ a: { styles: { mask: { viewBox: "0 0 1 1" } } } }),
      "p at 390px, a: mask is neither a string nor a picture",
    ],
    [atWidth({ a: { styles: {}, states: { hover: null } } }), "p at 390px, a: hover: styles is not an object"],
    [atWidth({ a: { styles: {}, box: [] } }), "p at 390px, a: box is not an object"],
    [atWidth({ a: { styles: {}, box: { width: "1", height: 2 } } }), "p at 390px, a: box's width is not a number"],
    [atWidth({ a: { styles: {}, box: { width: 1, height: null } } }), "p at 390px, a: box's height is not a number"],
    [atWidth({ a: { styles: {}, box: { width: 1, height: 2, left: 4 } } }), "p at 390px, a: box's top is not a number"],
    [atWidth({ a: { styles: {}, box: { width: 1, height: 2, top: 3 } } }), "p at 390px, a: box's left is not a number"],
    [{ ...head, url: 1, widths: {} }, "p: url is not a string"],
    [{ ...head, browser: null, widths: {} }, "p: browser is not a string"],
    [{ ...head, date: undefined, widths: {} }, "p: date is not a string"],
  ];
  for (const [raw, message] of cases) {
    assert.throws(() => readingOf("p", raw), { message }, message);
  }
});

test("a reading keeps its widths ascending, a probe that matched nothing null, a picture's viewBox or none", () => {
  const reading = readingOf("p", {
    url: "u",
    browser: "b",
    date: "d",
    widths: {
      "1200": { a: null },
      "390": { a: { styles: { mask: { shapes: [1] }, icon: { viewBox: 7, shapes: [] } }, states: "none" } },
    },
  });
  assert.deepEqual([...reading.widths.keys()], [390, 1200]);
  assert.equal(reading.widths.get(1200)?.get("a"), null);
  const entry = reading.widths.get(390)?.get("a");
  assert.deepEqual(entry?.styles.get("mask"), { viewBox: null, shapes: [1] });
  assert.deepEqual(entry.styles.get("icon"), { viewBox: null, shapes: [] });
  assert.equal(entry.states.size, 0, "states of another shape read as none");
  assert.equal(entry.box, undefined);
});

test("a reading tells an element by its markup, with none of the text the page says", () => {
  assert.equal(strip(`<nav id="g" aria-label="Global">x</nav>`), `<nav id="g" aria-label="…"></nav>`);
  assert.equal(
    strip(`<a title="Hi there" alt="A">b</a><img placeholder="cut`),
    `<a title="…" alt="…"></a><img placeholder="…`,
  );
  assert.equal(strip(`<p class="x">text<span aria-label="">y`), `<p class="x"><span aria-label="">`);
});

function saying(action: Action): string {
  const pointed = action.kind === "hover" || action.kind === "click" ? action.at : undefined;
  const point = pointed === undefined ? "-" : JSON.stringify(pointed(390));
  let target = "";
  if (action.kind === "hover" || action.kind === "click") {
    target = action.target ?? "";
  } else if (action.kind === "tap") {
    target = action.target;
  }
  return `${action.kind} "${target}" ${point} ${"keys" in action ? action.keys.join(",") : ""}`;
}

test("a probe's action is the one kind it names; two kinds are refused, a hover on a touch screen, a tap off it", () => {
  const point = at(120, 44);
  const cases: [Probe, boolean, string][] = [
    [{ name: "p", select: ".p" }, false, `none "" - `],
    [{ name: "p", select: ".p", hover: ".a" }, false, `hover ".a" - `],
    [{ name: "p", select: ".p", hover: ".a", hoverAt: point }, false, `hover ".a" [120,44] `],
    [{ name: "p", select: ".p", hoverAt: point }, false, `hover "" [120,44] `],
    [{ name: "p", select: ".p", tap: ".b" }, true, `tap ".b" - `],
    [{ name: "p", select: ".p", type: ["m", "a"] }, false, `type "" - m,a`],
    [{ name: "p", select: ".p", click: ".c" }, false, `click ".c" - `],
    [{ name: "p", select: ".p", click: ".c", clickAt: point }, false, `click ".c" [120,44] `],
    [{ name: "p", select: ".p", clickAt: point }, false, `click "" [120,44] `],
  ];
  for (const [probe, touch, want] of cases) {
    assert.equal(saying(actionOf(probe, touch)), want, JSON.stringify(probe));
  }
  assert.throws(() => actionOf({ name: "p", select: ".p", hover: ".a" }, true), {
    message: "a hover on a touch spec",
  });
  assert.throws(() => actionOf({ name: "p", select: ".p", tap: ".b" }, false), {
    message: "a tap on a spec that is not touch",
  });
  for (const [probe, kinds] of [
    [{ name: "p", select: ".p", hover: ".a", click: ".c" }, "hover and click"],
    [{ name: "p", select: ".p", tap: ".b", type: ["m", "a"] }, "tap and type"],
    [{ name: "p", select: ".p", type: ["m"], click: ".c" }, "type and click"],
  ] as const) {
    assert.throws(() => actionOf(probe, false), {
      message: `${kinds} on one probe: give it one action, and each its own probe`,
    });
  }
});

test("an action is taken at its probe's first width, and only a hover at a later one", () => {
  const hover: Action = { kind: "hover", target: ".a" };
  for (const action of [
    hover,
    { kind: "tap", target: ".b" },
    { kind: "type", keys: ["m"] },
    { kind: "click", target: ".c" },
  ] as const) {
    assert.deepEqual(actionAt(action, true), action);
  }
  assert.deepEqual(actionAt(hover, false), hover);
  assert.deepEqual(actionAt({ kind: "tap", target: ".b" }, false), { kind: "none" });
  assert.deepEqual(actionAt({ kind: "type", keys: ["m"] }, false), { kind: "none" });
  assert.deepEqual(actionAt({ kind: "click", target: ".c" }, false), { kind: "none" });
});

test("a keyframes rule and a property the page lacks are named, each in its order, a state's where rest has it", () => {
  const frames = [{ at: "0" }];
  const styles = { color: "red", "--bar": "1px", content: '""' };
  assert.deepEqual(lacks({ html: "<a>", styles, states: { hover: styles } }), []);
  assert.deepEqual(lacks({ keyframes: { spin: frames, rise: frames } }), []);
  assert.deepEqual(lacks({ keyframes: { rise: null, spin: frames, fall: null } }), [
    "@keyframes rise not found",
    "@keyframes fall not found",
  ]);
  assert.deepEqual(lacks({ keyframes: "none" }), []);
  assert.deepEqual(lacks({ styles: { "--gone": "", color: "red" }, states: { hover: { "--gone": "", color: "" } } }), [
    "--gone is empty: the page sets no such property",
    "color in hover is empty: the page sets no such property",
  ]);
});

test("the tagged node is found by its attribute's name, never another's value, down the keys named, through a frame's document", () => {
  const tree = domNode({
    nodeId: 1,
    children: [
      { nodeId: 2, attributes: ["class", "data-cui-state", "id", "data-cui-frame"] },
      { nodeId: 3, shadowRoots: [{ nodeId: 4, children: [{ nodeId: 5, attributes: ["data-cui-state", ""] }] }] },
      { nodeId: 6, attributes: ["data-cui-frame", ""], contentDocument: { nodeId: 7 } },
    ],
  });
  assert.equal(find(tree, "data-cui-state", ["children", "shadowRoots"])?.nodeId, 5);
  assert.equal(find(tree, "data-cui-state", ["children"]), undefined);
  assert.equal(
    find(tree, "data-cui-frame", ["children", "contentDocument", "shadowRoots"])?.contentDocument?.nodeId,
    7,
  );
});

test("the page is handed a probe's data, each field unset left out, and reads no key it is not handed", () => {
  const probe: Probe = {
    name: "p",
    select: ".a",
    props: ["color"],
    box: true,
    vars: [],
    position: false,
    scroll: 0,
    states: ["hover"],
    hover: ".a",
    hoverAt: at(1, 2),
    set: [attr(".a", "hidden", "")],
    widths: [390],
  };
  assert.deepEqual(given(probe), {
    name: "p",
    select: ".a",
    props: ["color"],
    box: true,
    set: [{ kind: "attr", selector: ".a", name: "hidden", value: "" }],
  });
  // every field set, so one given() stops handing on is missed here by the page function that reads it
  const every: Required<Probe> = {
    name: "p",
    select: ".a",
    inject: "<p>",
    into: "body",
    stateOn: ".a",
    frame: "a.example",
    pseudo: "::before",
    props: ["color"],
    vars: ["--a"],
    image: ["background-image"],
    keyframes: true,
    sections: [".a", "id", "li"],
    matches: [":hover"],
    box: true,
    position: true,
    states: ["hover"],
    scroll: 1,
    blur: true,
    set: [attr(".a", "hidden", "")],
    hover: ".a",
    hoverAt: at(1, 2),
    hoveredMs: 1,
    pointer: at(1, 2),
    tap: ".a",
    type: ["a"],
    typedMs: 1,
    click: ".a",
    clickAt: at(1, 2),
    afterClickMs: 1,
    afterClickOf: ["q"],
    animations: ".a",
    widths: [390],
  };
  const handed = new Set(Object.keys(given(every)));
  for (const [, key = ""] of inPage.toString().matchAll(/probe\.(\w+)/g)) {
    assert.ok(handed.has(key), `page.ts reads probe.${key}, which given() does not hand it`);
  }
});

test("touched keeps the probes named, in the spec's order, each forcing the states named alone", () => {
  const base: Page = {
    url: "https://example.com/",
    probes: [
      { name: "first", select: "a", states: ["hover", "focus-visible"] },
      { name: "skipped", select: "a", states: ["hover"] },
      { name: "plain", select: "a" },
      { name: "active-only", select: "a", states: ["active"] },
    ],
  };
  const got = touched(base, ["active-only", "plain", "first"], ["hover"]);
  assert.equal(got.touch, true);
  assert.deepEqual(got.probes, [
    { name: "first", select: "a", states: ["hover"] },
    { name: "plain", select: "a" },
    { name: "active-only", select: "a", states: [] },
  ]);
  assert.throws(() => touched(base, ["first"], []), { message: "touched(https://example.com/): empty states" });
  assert.throws(() => touched(base, ["first", "gone"], ["hover"]), {
    message: "no probe gone in https://example.com/'s spec",
  });
});

test("pick gives the probes named in the probes' order, naming each it lacks", () => {
  const probes: Probe[] = [
    { name: "alpha", select: "a" },
    { name: "beta", select: "a" },
    { name: "gamma", select: "a" },
  ];
  assert.deepEqual(
    pick(probes, "gamma", "alpha").map((probe) => probe.name),
    ["alpha", "gamma"],
  );
  assert.throws(() => pick(probes, "missing-probe", "alpha", "another"), {
    message: "pick: no probe missing-probe another",
  });
});

test("a page is named by its spec, and the report names a keyframes rule the page lacks", () => {
  assert.equal(specOf("home").url, "https://www.apple.com/");
  assert.throws(() => specOf("gone"), /^Error: no page gone: one of airpods, /);
  assert.throws(() => specOf("toString"), /^Error: no page toString: one of airpods, /);
  const page: Page = { url: "https://example.com/", probes: [{ name: "row", select: ".r" }] };
  const raw = { browser: "chromium 151 on linux", finalUrl: "https://example.com/" };
  const missing = [{ width: 390, probe: "row", why: "@keyframes rise not found" }];
  assert.deepEqual(lines("own", page, raw, missing, []), [
    "NULL 390px row: @keyframes rise not found",
    "own: 1 probes at 1600, 1200, 900, 390px, 1 null; chromium 151 on linux; https://example.com/",
  ]);
});

test("a reading that is null or clicked somewhere, or that nothing reads, writes no record, and another writes its own", (context) => {
  const dir = scratchDirectory(context, "ciderui-apple-");
  const page: Page = { url: "https://example.com/", widths: [390], probes: [{ name: "row", select: ".r" }] };
  const raw = {
    url: page.url,
    finalUrl: page.url,
    browser: "chromium 151 on linux",
    date: "2026-10-19T00:00:00.000Z",
    widths: { "390": { row: { styles: { color: "red" } } } },
  };
  const good = { raw, nulls: [], clicked: [] };
  const reads = { apple: new Map([["own", new Set(["row"])]]), asc: new Map(), tokens: new Set<string>() };
  const none = { ...reads, apple: new Map() };
  const nulls = [{ width: 390, probe: "row", why: "gone" }];
  const clicked = [{ width: 390, probe: "row", by: "opener", where: "around" }] as const;
  for (const [measured, read, pass, what] of [
    [{ ...good, nulls }, reads, false, "a probe read null: nothing written"],
    [{ ...good, clicked }, reads, false, "a probe read what a later one had clicked: nothing written"],
    [good, none, true, "no look table or sweep reads it: nothing written"],
  ] as const) {
    const ended = save("own", page, measured, read, dir);
    assert.deepEqual([ended.pass, ended.lines.at(-2), ended.reading], [pass, `own: ${what}`, raw]);
    assert.deepEqual(readdirSync(dir), [], what);
  }
  const path = join(dir, "own.ts");
  const ended = save("own", page, good, reads, dir);
  assert.deepEqual([ended.pass, ended.lines.at(-2)], [true, `own: wrote ${path}`]);
  assert.deepEqual(readdirSync(dir), ["own.ts"]);
  assert.match(readFileSync(path, "utf8"), /export const own = \{[^]*color: "red"/);
});

test("the probe's words name one page, and any others are refused with what it takes", () => {
  assert.deepEqual(commandOf(["home"]), { name: "home" });
  const usage = "usage: node reference/apple.com/probe.ts <page>, one page a run";
  assert.throws(() => commandOf([]), { message: `no command is given: ${usage}` });
  assert.throws(() => commandOf(["home", "store"]), { message: `"home store" is no command: ${usage}` });
});

// in the image the program would read apple.com
test("a page is refused outside the image, before a browser is opened", { skip: inImage() }, () => {
  const run = (name: string): unknown[] => {
    const ran = spawnSync(process.execPath, [join(import.meta.dirname, "probe.ts"), name], { encoding: "utf8" });
    return [ran.status, ran.stdout, ran.stderr];
  };
  for (const [name, isChrome] of [
    ["home", false],
    ["tv-player", true],
  ] as const) {
    const refusal = imageRefusal(`apple.com: ${name}`, `node reference/apple.com/probe.ts ${name}`, false, isChrome);
    assert.deepEqual(run(name), [1, "", `${refusal ?? ""}\n`]);
  }
});

test("an empty list of widths is refused, a page's and a probe's alike, and none read is every one", () => {
  const page: Page = { url: "https://example.com/", probes: [{ name: "a", select: "a" }] };
  assert.deepEqual(widthsOf(page), defaultWidths);
  assert.deepEqual(widthsOf({ ...page, widths: [390] }), [390]);
  assert.throws(
    () => widthsOf({ ...page, widths: [] }),
    /^Error: https:\/\/example\.com\/: widths: \[\] reads at no width/,
  );
  assert.throws(
    () => widthsOf({ ...page, probes: [{ name: "a", select: "a", widths: [] }] }),
    /^Error: probe a: widths: \[\] reads at no width/,
  );
});
