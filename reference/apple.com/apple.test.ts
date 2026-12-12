import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "../../test/harness/parts.ts";
import { readsIn } from "../records.ts";
import { ident, pageRecord, readingOf, recordsDir } from "./apple.ts";
import { specs } from "./pages.ts";
import {
  actionAt,
  actionOf,
  domNode,
  find,
  keyframeNulls,
  lines,
  pageFunctions,
  specOf,
  strip,
  widthsOf,
} from "./probe.ts";
import type { Action } from "./probe.ts";
import { at, attr, defaultWidths, given, pick, touched } from "./spec.ts";
import type { Page, Probe } from "./spec.ts";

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

async function recorded(file: string, id: string): Promise<unknown> {
  const module: unknown = await import(pathToFileURL(join(recordsDir, file)).href);
  assert.ok(typeof module === "object" && module !== null);
  return Object.entries(module).find(([key]) => key === id)?.[1];
}

test("every record is what its readers read, of its spec's url and widths", async () => {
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
    assert.ok(typeof page === "object" && page !== null && "probes" in page && "url" in page);
    const spec = specs[name]?.();
    assert.ok(spec !== undefined, `records/${name}.ts: pages.ts has no spec ${name}`);
    assert.equal(page.url, spec.url, `records/${name}.ts: read on another url than its spec's`);
    const probes = page.probes;
    assert.ok(typeof probes === "object" && probes !== null);
    assert.deepEqual(
      new Set(Object.keys(probes)),
      reads.apple.get(id),
      `records/${name}.ts: node reference/apple.com/probe.ts ${name}`,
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
  const text = pageRecord(reading, new Set(["button"]));
  assert.ok(text.includes("export const buyTw = {"), text);
  assert.ok(
    text.includes(
      `    "button": {\n      390: {\n        styles: {\n          "color": "blue",\n        },\n        states: {\n          "hover": {\n            "color": "navy",\n          },\n        },\n        box: { width: 1.5, height: 2, top: 3, left: 4 },\n      },\n      900: {`,
    ),
    text,
  );
  assert.ok(text.includes("        box: { width: 10, height: 20 },\n"), "a box read with no place is its size alone");
  assert.throws(() => pageRecord(reading, new Set(["gone"])), {
    message: `record(buyTw, "gone"): the buy-tw page's reading has no such probe`,
  });
});

test("a reading of another shape than the page functions hand back is refused, naming where it is wrong", () => {
  const head = { url: "u", browser: "b", date: "d" };
  const at = (probes: unknown): unknown => ({ ...head, widths: { "390": probes } });
  const cases: [unknown, string][] = [
    [null, "p: no reading with widths"],
    [{ ...head, widths: [] }, "p: no reading with widths"],
    [at([]), "p at 390px: not an object"],
    [at({ a: "x" }), "p at 390px, a: not an object"],
    [at({ a: { styles: [] } }), "p at 390px, a: styles are not an object"],
    [at({ a: { styles: { color: 1 } } }), "p at 390px, a: color: neither a string nor a picture"],
    [at({ a: { styles: { mask: { viewBox: "0 0 1 1" } } } }), "p at 390px, a: mask: neither a string nor a picture"],
    [at({ a: { styles: {}, states: { hover: null } } }), "p at 390px, a: hover: styles are not an object"],
    [at({ a: { styles: {}, box: [] } }), "p at 390px, a: box is not an object"],
    [at({ a: { styles: {}, box: { width: "1", height: 2 } } }), "p at 390px, a: box's width: not a number"],
    [at({ a: { styles: {}, box: { width: 1, height: null } } }), "p at 390px, a: box's height: not a number"],
    [at({ a: { styles: {}, box: { width: 1, height: 2, left: 4 } } }), "p at 390px, a: box's top: not a number"],
    [at({ a: { styles: {}, box: { width: 1, height: 2, top: 3 } } }), "p at 390px, a: box's left: not a number"],
    [{ ...head, url: 1, widths: {} }, "p: url: not a string"],
    [{ ...head, browser: null, widths: {} }, "p: browser: not a string"],
    [{ ...head, date: undefined, widths: {} }, "p: date: not a string"],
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

test("a record names where a value was read, not what the page says", () => {
  assert.equal(strip(`<nav id="g" aria-label="Global">x</nav>`), `<nav id="g" aria-label="…"></nav>`);
  assert.equal(
    strip(`<a title="Hi there" alt="A">b</a><img placeholder="cut`),
    `<a title="…" alt="…"></a><img placeholder="…`,
  );
  assert.equal(strip(`<p class="x">text<span aria-label="">y`), `<p class="x"><span aria-label="">`);
});

function saying(action: Action): string {
  const at = action.kind === "hover" || action.kind === "click" ? action.at : undefined;
  const point = at === undefined ? "-" : JSON.stringify(at(390));
  const target =
    action.kind === "hover" || action.kind === "click"
      ? (action.target ?? "")
      : action.kind === "tap"
        ? action.target
        : "";
  return `${action.kind} "${target}" ${point} ${"keys" in action ? action.keys.join(",") : ""}`;
}

test("a probe's action is the one kind it names; two kinds are refused, a hover on a touch screen, a tap off it", () => {
  const point = at(120, 44);
  const cases: [Probe, boolean, string][] = [
    [{ name: "p" }, false, `none "" - `],
    [{ name: "p", hover: ".a" }, false, `hover ".a" - `],
    [{ name: "p", hover: ".a", hoverAt: point }, false, `hover ".a" [120,44] `],
    [{ name: "p", hoverAt: point }, false, `hover "" [120,44] `],
    [{ name: "p", tap: ".b" }, true, `tap ".b" - `],
    [{ name: "p", type: ["m", "a"] }, false, `type "" - m,a`],
    [{ name: "p", click: ".c" }, false, `click ".c" - `],
    [{ name: "p", click: ".c", clickAt: point }, false, `click ".c" [120,44] `],
    [{ name: "p", clickAt: point }, false, `click "" [120,44] `],
  ];
  for (const [probe, touch, want] of cases) {
    assert.equal(saying(actionOf(probe, touch)), want, JSON.stringify(probe));
  }
  assert.throws(() => actionOf({ name: "p", hover: ".a" }, true), { message: "p: a hover on a touch spec" });
  assert.throws(() => actionOf({ name: "p", tap: ".b" }, false), { message: "p: a tap on a spec that is not touch" });
  for (const [probe, kinds] of [
    [{ name: "p", hover: ".a", click: ".c" }, "hover and click"],
    [{ name: "p", tap: ".b", type: ["m", "a"] }, "tap and type"],
    [{ name: "p", type: ["m"], click: ".c" }, "type and click"],
  ] as const) {
    assert.throws(() => actionOf(probe, false), {
      message: `p: ${kinds} on one probe: give it one action, and each its own probe`,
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

test("a keyframes rule the page lacks is named, each in its order", () => {
  const frames = [{ at: "0" }];
  assert.deepEqual(keyframeNulls({ html: "<a>" }), []);
  assert.deepEqual(keyframeNulls({ keyframes: { spin: frames, rise: frames } }), []);
  assert.deepEqual(keyframeNulls({ keyframes: { rise: null, spin: frames, fall: null } }), ["rise", "fall"]);
  assert.deepEqual(keyframeNulls({ keyframes: "none" }), []);
});

test("the tagged node is found down the keys named, through a frame's document", () => {
  const tree = domNode({
    nodeId: 1,
    children: [
      { nodeId: 2, attributes: ["class", "a"] },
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
    pseudo: "",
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
  const handed = new Set([
    "name",
    "select",
    "inject",
    "into",
    "stateOn",
    "pseudo",
    "props",
    "vars",
    "image",
    "keyframes",
    "sections",
    "matches",
    "box",
    "position",
    "scroll",
    "blur",
    "set",
  ]);
  for (const [fn, source] of Object.entries(pageFunctions)) {
    for (const [, key = ""] of source.matchAll(/probe\.(\w+)/g)) {
      assert.ok(handed.has(key), `${fn} reads probe.${key}, which given() does not hand it`);
    }
  }
});

test("touched keeps the probes named, in the spec's order, each forcing the states named alone", () => {
  const base: Page = {
    url: "https://example.com/",
    probes: [
      { name: "first", states: ["hover", "focus-visible"] },
      { name: "skipped", states: ["hover"] },
      { name: "plain" },
      { name: "active-only", states: ["active"] },
    ],
  };
  const got = touched(base, ["active-only", "plain", "first"], ["hover"]);
  assert.equal(got.touch, true);
  assert.deepEqual(got.probes, [
    { name: "first", states: ["hover"] },
    { name: "plain" },
    { name: "active-only", states: [] },
  ]);
  assert.throws(() => touched(base, ["first"], []), { message: "touched(https://example.com/): empty states" });
  assert.throws(() => touched(base, ["first", "gone"], ["hover"]), {
    message: "no probe gone in https://example.com/'s spec",
  });
});

test("pick gives the probes named in the probes' order, naming each it lacks", () => {
  const probes: Probe[] = [{ name: "alpha" }, { name: "beta" }, { name: "gamma" }];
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
  assert.throws(() => specOf(undefined), /^Error: no page: one of /);
  const page: Page = { url: "https://example.com/", probes: [{ name: "row", select: ".r" }] };
  const raw = { browser: "chromium 151 on linux", finalUrl: "https://example.com/" };
  assert.deepEqual(lines("own", page, raw, [{ width: 390, probe: { name: "row" }, keyframes: "rise" }]), [
    "NULL 390px row: @keyframes rise not found",
    "own: 1 probes at 1600, 1200, 900, 390px, 1 null; chromium 151 on linux; https://example.com/",
  ]);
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
