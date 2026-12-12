import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "./parts.ts";
import { look } from "./plan.ts";
import type { Case, Check, PlannedCase } from "./plan.ts";
import { select } from "./select.ts";
import type { Selection } from "./select.ts";
import { kit } from "./want.ts";

const dir = join(root, "components", "console", "console-table");
const want = kit("a fixture", { display: "table" });
const plain: Check = { target: "table", want };

function planned(testCase: Omit<Case, "name" | "example" | "checks">, checks: Case["checks"] = [plain]): PlannedCase {
  const [one] = look(dir, [{ name: "fixture", example: "table", checks, ...testCase }]).cases;
  if (one === undefined) {
    throw new Error("look planned no case");
  }
  return one;
}

function shown(selection: Selection): string[] {
  if ("skip" in selection) {
    return [`skip: ${selection.skip}`];
  }
  return [
    `first ${String(selection.first)}`,
    ...[...selection.steps].map(
      ([width, readings]) =>
        `${String(width)}: ${readings.map((one) => `${one.check.target}${one.atRest === undefined ? "" : " at rest"}`).join(" ")}`,
    ),
    ...selection.unread.map((one) => `not ${one.target} at ${String(one.width)}: ${one.reason}`),
  ];
}

test("Chromium reads every case at every width, every check of it", () => {
  const checks: Case["checks"] = [plain, { target: "td", chromiumAlone: "a text's box", want }];
  for (const testCase of [
    planned({ widths: [1200, 390] }, checks),
    planned({ widths: [1200, 390], forcedColors: true }, checks),
  ]) {
    assert.deepEqual(shown(select(testCase, "chromium")), ["first 1200", "1200: table td", "390: table td"]);
  }
});

test("WebKit and Firefox skip a forced-colors case, and read a check of Chromium alone at no width, each counted", () => {
  for (const engine of ["webkit", "firefox"] as const) {
    assert.deepEqual(shown(select(planned({ forcedColors: true }), engine)), [
      "skip: forced colors are Chromium's emulation alone (WebKit has none; Firefox's override is a launch preference)",
    ]);
    const checks: Case["checks"] = [
      plain,
      { target: "td", chromiumAlone: "a text's box", want },
      { target: "dl", notInSafari: "SF", want },
    ];
    assert.deepEqual(shown(select(planned({ widths: [1200, 390] }, checks), engine)), [
      "first 1200",
      "1200: table dl",
      "390: table dl",
      "not td at 1200: a text's box",
      "not td at 390: a text's box",
    ]);
  }
});

test("Safari on the Mac reads a case of a mouse at every width, its press held, and no check of Chromium or Safari alone", () => {
  const checks: Case["checks"] = [
    { target: "td", state: "press", want },
    { target: "th", state: "hover", want },
    { target: "a", state: "focus", want },
    { target: "dl", chromiumAlone: "a text's box", want },
    { target: "dd", notInSafari: "SF", want },
  ];
  assert.deepEqual(shown(select(planned({ widths: [1200, 390], height: 1400 }, checks), "mac")), [
    "first 1200",
    "1200: td th a",
    "390: td th a",
    "not dl at 1200: a text's box",
    "not dd at 1200: SF",
    "not dl at 390: a text's box",
    "not dd at 390: SF",
  ]);
});

test("Safari reads no case of forced colors or reduced motion, and the Mac no touch case", () => {
  for (const target of ["mac", "ios"] as const) {
    const touch = target === "ios";
    assert.deepEqual(shown(select(planned({ forcedColors: true, touch }), target)), [
      "skip: forced colors: Safari has no emulation of a high-contrast theme",
    ]);
    assert.deepEqual(shown(select(planned({ reducedMotion: true, touch }), target)), [
      "skip: reduced motion is the system's setting, which a run does not change",
    ]);
  }
  assert.deepEqual(shown(select(planned({ touch: true }), "mac")), [
    "skip: a touch screen: the iOS simulator's (npm run safari -- --ios)",
  ]);
});

test("the iPhone reads a touch case at its 390px alone, each check at another width counted, a press at rest, no hover or Tab", () => {
  const checks: Case["checks"] = [
    plain,
    { target: "td", state: "press", want },
    { target: "th", state: "hover", want },
    { target: "a", state: "focus", want },
    { target: "dl", chromiumAlone: "a text's box", want },
  ];
  const selection = select(planned({ widths: [1200, 390], touch: true }, checks), "ios");
  const other = "the iPhone's window is 390px wide: a touch case's other widths are read in Playwright alone";
  assert.deepEqual(shown(selection), [
    "first 390",
    "390: table td at rest",
    ...["table", "td", "th", "a", "dl"].map((target) => `not ${target} at 1200: ${other}`),
    "not th at 390: a hover: a finger hovers nothing",
    "not a at 390: a Tab: the simulator's iPhone has no keyboard",
    "not dl at 390: a text's box",
  ]);
  const press = "skip" in selection ? undefined : selection.steps.get(390)?.[1]?.atRest;
  assert.match(
    press ?? "",
    /^reference\/press\/ios-records\.ts: Safari on an iPhone drew no :active under a held finger on apple\.com's pills \(Safari [\d.]+ on the iOS [\d.]+ simulator's iPhone, \d{4}-\d\d-\d\d\)/,
  );
});

test("the iPhone reads no case of a mouse, none not at its width and none of a window height of its own", () => {
  assert.deepEqual(shown(select(planned({ widths: [1200, 390] }), "ios")), [
    "skip: the iPhone is a touch screen: a case of a mouse and keyboard is Safari's on the Mac",
  ]);
  assert.deepEqual(shown(select(planned({ widths: [1200], touch: true }), "ios")), [
    "skip: the iPhone's window is 390px wide, a width the case does not read",
  ]);
  assert.deepEqual(shown(select(planned({ widths: [390], touch: true, height: 1400 }), "ios")), [
    "skip: the iPhone's window is its own height, where the case reads 1400px",
  ]);
});

test("a case none of whose checks a target reads is not read there", () => {
  const checks: Case["checks"] = [{ target: "td", chromiumAlone: "a text's box", want }];
  for (const target of ["webkit", "firefox", "mac"] as const) {
    assert.deepEqual(shown(select(planned({ widths: [1200] }, checks), target)), [
      "skip: a case none of whose checks is read here",
    ]);
  }
  assert.deepEqual(shown(select(planned({ widths: [1200] }, checks), "chromium")), ["first 1200", "1200: td"]);
});
