// Decision 123: a stand-in answers each function sent to the page, so the loop's order is held with no browser.
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import {
  bareCorner,
  blurFocus,
  cancelClicks,
  type Driver,
  dropTabMark,
  failedFaces,
  focused,
  holdAnimations,
  holdAnimationsOnChange,
  hoveredParts,
  type Json,
  listenForCancelledClicks,
  markTabStart,
  matchesMedia,
  type PressBound,
  setIndeterminate,
  settleFrames,
} from "./driver.ts";
import { focus, give, release, rest } from "./input.ts";
import { judge, type Verdict } from "./judge.ts";
import { root } from "./parts.ts";
import { type Case, look } from "./plan.ts";
import { computeTokens, readValues } from "./read.ts";
import { ready, runCase } from "./run.ts";
import { select, type Target } from "./select.ts";
import { kit, type Want } from "./want.ts";

type PageFunction<A, R> = (arg: A) => R | Promise<R>;

// sound because standIn() is the one way a stand-in is kept
function isStandIn<A, R>(_fn: PageFunction<A, R>, by: unknown): by is PageFunction<A, R> {
  return typeof by === "function";
}

class LoggedDriver implements Driver {
  readonly log: string[] = [];
  stickyHover = false;
  pressBound: PressBound | null = null;
  // a finger that lands this late, as a fresh iPhone's
  downDelay = 0;
  private readonly standIns = new Map<unknown, unknown>();

  constructor() {
    for (const fn of [
      listenForCancelledClicks,
      settleFrames,
      markTabStart,
      dropTabMark,
      blurFocus,
      holdAnimations,
      holdAnimationsOnChange,
      setIndeterminate,
      cancelClicks,
    ]) {
      this.standIns.set(fn, () => undefined);
    }
    this.standIn(failedFaces, () => []);
    this.standIn(matchesMedia, (query) => query === "(hover: hover)");
    this.standIn(focused, () => true);
    this.standIn(bareCorner, () => [0, 0]);
    this.standIn(hoveredParts, () => []);
    this.standIn(readValues, ({ props }) => Object.fromEntries(props.map((prop) => [prop, "table"])));
    this.standIn(computeTokens, ({ pairs }) => pairs.map(([prop]) => `${prop} computed`));
  }

  standIn<A, R>(fn: PageFunction<A, R>, by: PageFunction<A, R>): void {
    this.standIns.set(fn, by);
  }

  async evaluate<A extends Json | undefined, R>(fn: PageFunction<A, R>, arg: A): Promise<R> {
    this.log.push(arg === undefined ? fn.name : `${fn.name} ${JSON.stringify(arg)}`);
    const by = this.standIns.get(fn);
    if (!isStandIn(fn, by)) {
      throw new Error(`the driver has no stand-in for ${fn.name}`);
    }
    return Promise.resolve(by(arg));
  }

  async hover(selector: string): Promise<void> {
    return this.logged(`hover ${selector}`);
  }
  async click(selector: string): Promise<void> {
    return this.logged(`click ${selector}`);
  }
  async down(): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, this.downDelay);
    });
    return this.logged("down");
  }
  async up(): Promise<void> {
    return this.logged("up");
  }
  async move(x: number, y: number): Promise<void> {
    return this.logged(`move ${String(x)} ${String(y)}`);
  }
  async key(key: "Tab" | "Escape"): Promise<void> {
    return this.logged(`key ${key}`);
  }
  async resize(width: number, height: number): Promise<void> {
    return this.logged(`resize ${String(width)}x${String(height)}`);
  }

  private async logged(line: string): Promise<void> {
    this.log.push(line);
    return Promise.resolve();
  }
}

const rested = ["bareCorner", "move 0 0", "settleFrames", "hoveredParts"];

test("a page is ready once its clicks listen, its faces loaded and its media are the case's, then settled", async () => {
  const driver = new LoggedDriver();
  await ready(driver, { touch: false, forcedColors: false });
  assert.deepEqual(driver.log, [
    "listenForCancelledClicks",
    "failedFaces",
    'matchesMedia "(hover: hover)"',
    'matchesMedia "(forced-colors: active)"',
    "settleFrames",
  ]);
});

test("a page is refused where a face failed, or its hover or forced colors are not the case's", async () => {
  const faces = new LoggedDriver();
  faces.standIn(failedFaces, () => ["Inter 400: a network error", "Inter 600: gone"]);
  await assert.rejects(
    ready(faces, { touch: false, forcedColors: false }),
    /^Error: font faces did not load: Inter 400: a network error; Inter 600: gone$/,
  );
  await assert.rejects(
    ready(new LoggedDriver(), { touch: true, forcedColors: false }),
    /^Error: \(hover: hover\) is true on a page of touch true$/,
  );
  await assert.rejects(
    ready(new LoggedDriver(), { touch: false, forcedColors: true }),
    /^Error: \(forced-colors: active\) is false on a page asked for true$/,
  );
});

test("focus presses Tab from a mark at the page's start until the target has it, and refuses one 60 presses miss", async () => {
  const driver = new LoggedDriver();
  let presses = 0;
  driver.standIn(dropTabMark, () => {
    presses++;
  });
  driver.standIn(focused, () => presses === 2);
  assert.equal(await focus(driver, "a"), 2);
  assert.deepEqual(driver.log, [
    "markTabStart",
    "key Tab",
    "dropTabMark",
    'focused "a"',
    "key Tab",
    "dropTabMark",
    'focused "a"',
  ]);
  const never = new LoggedDriver();
  never.standIn(focused, () => false);
  await assert.rejects(
    focus(never, "a"),
    /^Error: a took no focus in 60 presses of Tab: is it a control the keyboard reaches\?$/,
  );
  assert.equal(never.log.filter((line) => line === "key Tab").length, 60);
});

test("a pointer at rest hovering a kit part is refused, unless the driver's hover sticks", async () => {
  const driver = new LoggedDriver();
  driver.standIn(bareCorner, () => [3, 797]);
  driver.standIn(hoveredParts, () => ["div.cui-console-page", "a.cui-pill-button"]);
  await assert.rejects(
    rest(driver),
    /^Error: the pointer at rest \(3, 797\) hovers div\.cui-console-page > a\.cui-pill-button: a later check would read it hovered$/,
  );
  driver.stickyHover = true;
  driver.log.length = 0;
  await rest(driver);
  assert.deepEqual(driver.log, ["bareCorner", "move 3 797", "settleFrames"]);
});

test("a press is released where it was held, its click cancelled and its focus dropped, then the pointer rests", async () => {
  const driver = new LoggedDriver();
  await release(driver, "press");
  assert.deepEqual(driver.log, ["cancelClicks true", "up", "cancelClicks false", "blurFocus", ...rested]);
});

test("a hover is released by the pointer's rest, a focus by its blur, and no state by nothing", async () => {
  const hover = new LoggedDriver();
  await release(hover, "hover");
  assert.deepEqual(hover.log, rested);
  const blurred = new LoggedDriver();
  await release(blurred, "focus");
  assert.deepEqual(blurred.log, ["blurFocus", "settleFrames"]);
  const none = new LoggedDriver();
  await release(none, undefined);
  assert.deepEqual(none.log, []);
});

test("an input lands settled, a click's pointer then at rest, and a first frame held after the last input", async () => {
  const driver = new LoggedDriver();
  await give(driver, [{ click: "summary" }, { key: "Escape" }, { indeterminate: "input" }], false);
  assert.deepEqual(driver.log, [
    "click summary",
    ...rested,
    "key Escape",
    "settleFrames",
    'setIndeterminate "input"',
    "settleFrames",
  ]);
  const held = new LoggedDriver();
  await give(held, [{ key: "Tab" }, { click: "summary" }], true);
  assert.deepEqual(held.log, [
    "key Tab",
    "settleFrames",
    "holdAnimationsOnChange",
    "click summary",
    "holdAnimations",
    ...rested,
  ]);
});

test("a token's want is the value the page computes for it beside the target, its source the record's", async () => {
  const driver = new LoggedDriver();
  const wants = new Map<string, Want>([
    ["color", { value: "red", source: "kit: why" }],
    ["padding-top", { value: "1rem", source: "tokens.ts --tb-space: 1rem", computed: "padding-top" }],
  ]);
  driver.standIn(readValues, () => ({ color: "red", "padding-top": "16px" }));
  driver.standIn(computeTokens, () => ["16px"]);
  const checked = { label: "x", target: ".cui-pill-button", pseudo: "::before", wants, css: "pill-button.css" };
  assert.deepEqual(await judge(driver, checked), { pass: true, message: "x: every property is its want" });
  assert.deepEqual(driver.log, [
    'readValues {"selector":".cui-pill-button","pseudo":"::before","props":["color","padding-top"]}',
    'computeTokens {"selector":".cui-pill-button","pairs":[["padding-top","1rem"]]}',
  ]);
  driver.standIn(computeTokens, () => ["15px"]);
  const failed = await judge(driver, checked);
  assert.match(failed.message, /^ {2}padding-top +16px +15px +tokens\.ts --tb-space: 1rem$/m);
  const plain = new LoggedDriver();
  await judge(plain, { ...checked, wants: new Map([["color", { value: "red", source: "kit: why" }]]) });
  assert.equal(plain.log.length, 1, "a look of no token computes none");
});

const dir = join(root, "components", "console", "console-table");
const want = kit("a fixture", { display: "table" });

async function runOn(
  driver: LoggedDriver,
  target: Target,
  testCase: Omit<Case, "name" | "example">,
): Promise<Verdict[]> {
  const [planned] = look(dir, [{ name: "fixture", example: "table", ...testCase }]).cases;
  if (planned === undefined) {
    throw new Error("look planned no case");
  }
  const selection = select(planned, target);
  if ("skip" in selection) {
    throw new Error(selection.skip);
  }
  const verdicts: Verdict[] = [];
  await runCase(
    driver,
    { part: "console-table", css: "components/console/console-table/console-table.css" },
    planned,
    selection.first,
    selection.steps,
    (verdict) => {
      verdicts.push(verdict);
    },
  );
  return verdicts;
}

test("a case gives its inputs, then at each width, the window resized where it moves, puts each check's state on, judges and releases it", async () => {
  const driver = new LoggedDriver();
  const verdicts = await runOn(driver, "chromium", {
    widths: [1200, 390],
    height: 1400,
    inputs: [{ key: "Tab" }],
    checks: [
      { target: "td", state: "hover", want },
      { target: "input", state: "focus", on: "label", want },
    ],
  });
  const read = (target: string): string => `readValues {"selector":"${target}","pseudo":null,"props":["display"]}`;
  const checks = [
    "hover td",
    "settleFrames",
    read("td"),
    ...rested,
    "markTabStart",
    "key Tab",
    "dropTabMark",
    'focused "label"',
    "settleFrames",
    read("input"),
    "blurFocus",
    "settleFrames",
  ];
  assert.deepEqual(driver.log, ["key Tab", "settleFrames", ...checks, "resize 390x1400", "settleFrames", ...checks]);
  assert.deepEqual(
    verdicts.map((verdict) => verdict.message),
    [
      "console-table fixture at 1200px: td hovered: every property is its want",
      "console-table fixture at 1200px: input focused on label: every property is its want",
      "console-table fixture at 390px: td hovered: every property is its want",
      "console-table fixture at 390px: input focused on label: every property is its want",
    ],
  );
});

test("a check read at rest wants what its target reads before its state is put on, the reason its source", async () => {
  const driver = new LoggedDriver();
  driver.stickyHover = true;
  let reads = 0;
  driver.standIn(readValues, () => {
    reads++;
    return { display: reads === 1 ? "block" : "flex" };
  });
  const [verdict] = await runOn(driver, "ios", {
    widths: [390],
    touch: true,
    checks: [{ target: "td", pseudo: "::before", state: "press", want }],
  });
  assert.equal(verdict?.pass, false);
  assert.match(verdict.message, /^ {2}display +flex +block +reference\/press\/ios-records\.ts: /m);
  const restRead = 'readValues {"selector":"td","pseudo":"::before","props":["display"]}';
  assert.deepEqual(driver.log.slice(0, 3), [restRead, "hover td", "down"]);
  driver.standIn(readValues, () => ({}));
  await assert.rejects(
    runOn(driver, "ios", { widths: [390], touch: true, checks: [{ target: "td", state: "press", want }] }),
    /^Error: td: display read nothing at rest$/,
  );
});

test("on an iPhone a page's first touch lands on a bare corner before any press is timed", async () => {
  const driver = new LoggedDriver();
  driver.pressBound = { ms: 300 };
  driver.standIn(matchesMedia, () => false);
  await ready(driver, { touch: true, forcedColors: false });
  assert.deepEqual(driver.log.slice(-5), ["bareCorner", "move 0 0", "down", "up", "settleFrames"]);
});

test("a held press is judged where its read came within the bound, and taken again where it did not, its spans the failure", async () => {
  const quick = new LoggedDriver();
  quick.pressBound = { ms: 300 };
  const verdicts = await runOn(quick, "chromium", { widths: [1200], checks: [{ target: "td", state: "press", want }] });
  assert.equal(verdicts.length, 1, "a press read within the bound is judged once");
  assert.equal(quick.log.filter((line) => line === "down").length, 1);
  const late = new LoggedDriver();
  late.pressBound = { ms: 300 };
  late.downDelay = 350;
  await assert.rejects(
    runOn(late, "chromium", { widths: [1200], checks: [{ target: "td", state: "press", want }] }),
    /td pressed: each press was down 3\d\d, 3\d\d, 3\d\d ms before its read, past the 300 ms the press record was/,
  );
  assert.equal(late.log.filter((line) => line === "down").length, 3, "the press is taken three times");
  assert.equal(late.log.filter((line) => line === "up").length, 3, "each press is lifted");
});

test("a press is judged within the record's span, and where the record holds none it is refused, naming how to record it", async () => {
  const unrecorded = new LoggedDriver();
  unrecorded.pressBound = { missing: "no span: record it" };
  await assert.rejects(
    runOn(unrecorded, "chromium", { widths: [1200], checks: [{ target: "td", state: "press", want }] }),
    /td pressed: no span: record it$/,
  );
  assert.equal(unrecorded.log.includes("down"), false, "no finger goes down to read what cannot be judged");
});
