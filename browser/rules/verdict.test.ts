import assert from "node:assert/strict";
import { test } from "node:test";
import { readExamples } from "../harness/parts.ts";
import {
  contrast,
  exampleOn,
  focusVerdict,
  idleExceptions,
  insideAt,
  letOffExamples,
  noRing,
  type OutlineRead,
  outlineVerdict,
  type Painted,
  type RGB,
  type Ring,
  ringInside,
  shortOnADarkCardsBanner,
  type TabStop,
} from "./verdict.ts";

const white: RGB = [255, 255, 255];
const black: RGB = [0, 0, 0];

test("contrast is the lighter color's luminance over the darker's", () => {
  const gray: RGB = [118, 118, 118];
  // a channel of 10 is on sRGB's linear segment, its value over 12.92
  const nearBlack: RGB = [10, 10, 10];
  for (const [a, b, want] of [
    [white, black, 21],
    [black, white, 21],
    [gray, gray, 1],
    [gray, white, 4.54],
    [[255, 0, 0], white, 4],
    [[0, 0, 255], white, 8.59],
    [nearBlack, white, 19.8],
  ] as const) {
    const got = contrast(a, b);
    assert.ok(
      Math.abs(got - want) <= 0.005,
      `contrast(${String(a)}, ${String(b)}) = ${String(got)}, want ${String(want)}`,
    );
  }
});

const ring: Ring = {
  "outline-style": "solid",
  "outline-color": "rgb(0, 113, 227)",
  "outline-width": "2px",
  "outline-offset": "1px",
};

const stop = (own: string[], inside: string, focused: Partial<Ring>): TabStop => ({
  own,
  inside,
  focused: { ...ring, ...focused },
});

test("a stop at an edge that clips draws the ring its own width inside, using its exception", () => {
  const sidebar = ".cui-console-sidebar-footer .cui-console-button";
  for (const [name, read, off] of [
    ["its own width in", stop([], sidebar, { "outline-offset": "-2px" }), []],
    ["outside", stop([], sidebar, {}), ["outline-offset 1px"]],
  ] as const) {
    assert.deepEqual(focusVerdict(read, ring), { off, used: [sidebar] }, name);
  }
});

test("a console tab draws the ring inside where its row scrolls, to 640px, and a sidebar's footer button at every width", () => {
  const sidebar = ".cui-console-sidebar-footer .cui-console-button";
  const tab = ".cui-console-tabs > .cui-console-tab";
  assert.deepEqual(insideAt(390), [sidebar, tab]);
  assert.deepEqual(insideAt(640), [sidebar, tab]);
  assert.deepEqual(insideAt(641), [sidebar]);
});

test("a site's text field is let off the ring, using its exception only where it draws another", () => {
  const field = "cui-text-field-input";
  for (const [name, read, used] of [
    ["drawing another", stop([field], "", { "outline-style": "none" }), [field]],
    ["drawing the ring", stop([field], "", {}), []],
  ] as const) {
    assert.deepEqual(focusVerdict(read, ring), { off: [], used }, name);
  }
});

test("an exception no stop used is idle", () => {
  const [field = ""] = noRing;
  const inside = ringInside.map(({ selector }) => selector);
  assert.deepEqual(idleExceptions(new Set([field])), inside);
  assert.deepEqual(idleExceptions(new Set([field, ...inside])), []);
});

const accent: RGB = [0, 113, 227];
// a warning banner's tint on a dark card: the accent on it is 2.70:1
const tint: RGB = [60, 50, 20];

const read = (example: string, at: string, style: string, lineWidth: string, painted?: Painted): OutlineRead => ({
  example,
  pass: "1200px as the page comes",
  stop: at,
  style,
  lineWidth,
  painted,
});

test("a focused outline of no line fails", () => {
  const painted = { ground: white, outline: accent, fill: white };
  for (const [name, one, drawn] of [
    ["no style", read("a on page", "a.cui-console-link", "none", "2px", painted), "none 2px"],
    ["no width", read("a on page", "a.cui-console-link", "solid", "0px", painted), "solid 0px"],
    ["nothing painted", read("a on page", "a.cui-console-link", "solid", "2px"), "solid 2px"],
  ] as const) {
    assert.deepEqual(
      outlineVerdict(one, []),
      {
        failures: [
          `a on page at 1200px as the page comes: a.cui-console-link focused draws outline ${drawn}, want a line of some width`,
        ],
        letOffAs: "",
      },
      name,
    );
  }
});

test("a focused outline under 3:1 on its ground fails, one at 3:1 or more passes", () => {
  assert.deepEqual(
    outlineVerdict(
      read("a on card dark", "a.cui-console-link", "solid", "2px", { ground: tint, outline: accent, fill: black }),
      [],
    ),
    {
      failures: [
        "a on card dark at 1200px as the page comes: a.cui-console-link focused draws its outline rgb(0, 113, 227) on rgb(60, 50, 20), 2.70:1, want at least 3:1",
      ],
      letOffAs: "",
    },
  );
  assert.deepEqual(
    outlineVerdict(
      read("a on page", "a.cui-console-link", "solid", "2px", { ground: white, outline: accent, fill: white }),
      [],
    ),
    { failures: [], letOffAs: "" },
  );
});

test("a stop the list lets off is let off only while its outline is under 3:1", () => {
  const letOff = ["banner on card dark: a.cui-console-link"];
  assert.deepEqual(
    outlineVerdict(
      read("banner on card dark", "a.cui-console-link", "solid", "2px", { ground: tint, outline: accent, fill: black }),
      letOff,
    ),
    { failures: [], letOffAs: "banner on card dark: a.cui-console-link" },
    "under 3:1",
  );
  assert.deepEqual(
    outlineVerdict(
      read("banner on card dark", "a.cui-console-link", "solid", "2px", {
        ground: white,
        outline: accent,
        fill: black,
      }),
      letOff,
    ),
    { failures: [], letOffAs: "" },
    "at 3:1 or more",
  );
});

test("a let-off outline is its own part's example's, not that of another part's example of one id", () => {
  const banner = { part: "console-banner", id: "colors" };
  const status = { part: "console-status", id: "colors" };
  const letOff = [`${exampleOn(banner, "card dark")}: a.cui-console-link`];
  assert.deepEqual(letOffExamples(letOff, [banner, status]), [banner]);
  const painted = { ground: tint, outline: accent, fill: black };
  const short = (example: string): OutlineRead => read(example, "a.cui-console-link", "solid", "2px", painted);
  assert.deepEqual(outlineVerdict(short(exampleOn(banner, "card dark")), letOff).failures, []);
  assert.equal(outlineVerdict(short(exampleOn(status, "card dark")), letOff).failures.length, 1);
});

test("every outline listed as short names an example the console has", () => {
  const examples = readExamples();
  for (const known of shortOnADarkCardsBanner) {
    assert.equal(letOffExamples([known], examples).length, 1, known);
  }
});

test("a focused outline in its own fill fails", () => {
  assert.deepEqual(
    outlineVerdict(
      read("a on page", "a.cui-console-button", "solid", "2px", { ground: white, outline: black, fill: black }),
      [],
    ),
    {
      failures: [
        "a on page at 1200px as the page comes: a.cui-console-button focused draws its outline in its own fill, rgb(0, 0, 0), want another color",
      ],
      letOffAs: "",
    },
  );
});
