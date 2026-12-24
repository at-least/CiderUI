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
  WindowRefused,
} from "./driver.ts";
import { focus, give, release, rest } from "./input.ts";
import { judge, type Verdict } from "./judge.ts";
import { root } from "./parts.ts";
import { type Case, look } from "./plan.ts";
import { computeTokens, readValues } from "./read.ts";
import { openCase, ready, runCase } from "./run.ts";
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
  // the clock a press is timed by: it stands still but where a test has a step take time, so no test waits on the
  // machine or fails on a slow one
  clock = 0;
  // the ms the pointer takes to reach a target, and a finger to lift
  hoverTakes = 0;
  liftTakes = 0;
  // the ms each finger takes to land, the first press's first, and none once the list is empty
  readonly landings: number[] = [];
  // the widths of a window the screen does not hold
  readonly refuses = new Set<number>();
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
    this.standIn(computeTokens, ({ tokens }) => tokens.map(({ prop }) => `${prop} computed`));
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
    this.clock += this.hoverTakes;
    return this.logged(`hover ${selector}`);
  }
  async click(selector: string): Promise<void> {
    return this.logged(`click ${selector}`);
  }
  now(): number {
    return this.clock;
  }
  async down(): Promise<void> {
    this.clock += this.landings.shift() ?? 0;
    return this.logged("down");
  }
  async up(): Promise<void> {
    this.clock += this.liftTakes;
    return this.logged("up");
  }
  async move(x: number, y: number): Promise<void> {
    return this.logged(`move ${String(x)} ${String(y)}`);
  }
  async key(key: "Tab" | "Escape"): Promise<void> {
    return this.logged(`key ${key}`);
  }
  async resize(width: number, height: number): Promise<void> {
    if (this.refuses.has(width)) {
      throw new WindowRefused(`no window ${String(width)}px wide`);
    }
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
    'computeTokens {"selector":".cui-pill-button","tokens":[{"prop":"padding-top","value":"1rem","source":"tokens.ts --tb-space: 1rem"}]}',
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
  refused?: (refusal: WindowRefused) => void,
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
    refused,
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

test("a later width whose window is refused is told and passed over, the widths after it read", async () => {
  const driver = new LoggedDriver();
  driver.refuses.add(900);
  const checked = { widths: [390, 900, 1200], checks: [{ target: "td", want }] } as const;
  const refusals: string[] = [];
  const verdicts = await runOn(driver, "chromium", checked, ({ message }) => {
    refusals.push(message);
  });
  assert.deepEqual(refusals, ["no window 900px wide"]);
  assert.deepEqual(
    verdicts.map(({ message }) => message.split(":")[0]),
    ["console-table fixture at 390px", "console-table fixture at 1200px"],
  );
  await assert.rejects(runOn(driver, "chromium", checked), /^Error: no window 900px wide$/, "with nobody to tell");
});

test("a case opens at the first width whose window is held, each refused one before it told, and is read from there", async () => {
  const opens = async (
    refuses: readonly number[],
    given: Pick<Case, "inputs"> = {},
  ): Promise<readonly [readonly number[] | undefined, string[]]> => {
    const driver = new LoggedDriver();
    for (const width of refuses) {
      driver.refuses.add(width);
    }
    const checks = [{ target: "td", want }] as const;
    const [planned] = look(dir, [
      { name: "fixture", example: "table", widths: [1600, 1200, 390], checks, ...given },
    ]).cases;
    if (planned === undefined) {
      throw new Error("look planned no case");
    }
    const selection = select(planned, "chromium");
    if ("skip" in selection) {
      throw new Error(selection.skip);
    }
    const refusals: string[] = [];
    const opened = await openCase(driver, planned, selection.steps, ({ message }) => {
      refusals.push(message);
    });
    return [opened === undefined ? undefined : [opened.width, ...opened.steps.keys()], refusals];
  };
  assert.deepEqual(await opens([]), [[1600, 1600, 1200, 390], []]);
  assert.deepEqual(await opens([1600]), [[1200, 1200, 390], ["no window 1600px wide"]]);
  assert.deepEqual(await opens([1600, 1200]), [
    [390, 390],
    ["no window 1600px wide", "no window 1200px wide"],
  ]);
  assert.deepEqual(await opens([1600, 1200, 390]), [
    undefined,
    ["no window 1600px wide", "no window 1200px wide", "no window 390px wide"],
  ]);
  const elsewhere = "the case's inputs are given at 1600px, its first width: no window 1600px wide";
  assert.deepEqual(
    await opens([1600], { inputs: [{ key: "Tab" }] }),
    [undefined, ["no window 1600px wide", elsewhere, elsewhere]],
    "an input given at another width is another case",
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

async function pressed(driver: LoggedDriver): Promise<Verdict[]> {
  return runOn(driver, "chromium", { widths: [1200], checks: [{ target: "td", state: "press", want }] });
}

function pointers(driver: LoggedDriver): string[] {
  return driver.log.filter((line) => line === "hover td" || line === "down" || line === "up");
}

test("a held press read at the bound's last millisecond is judged, the pointer's way there and the lift not counted", async () => {
  const driver = new LoggedDriver();
  driver.pressBound = { ms: 300 };
  driver.hoverTakes = 1000;
  driver.liftTakes = 1000;
  driver.landings.push(300);
  const verdicts = await pressed(driver);
  assert.deepEqual(
    verdicts.map((verdict) => verdict.message),
    ["console-table fixture at 1200px: td pressed: every property is its want"],
  );
  assert.deepEqual(pointers(driver), ["hover td", "down", "up"]);
});

test("a held press read past the bound is lifted and taken again, and the read that came within it alone is judged", async (context) => {
  const said = context.mock.method(console, "error", () => undefined);
  const driver = new LoggedDriver();
  driver.pressBound = { ms: 300 };
  driver.landings.push(301, 120);
  let reads = 0;
  driver.standIn(readValues, () => {
    reads++;
    return { display: reads === 1 ? "a long press's" : "table" };
  });
  const verdicts = await pressed(driver);
  assert.deepEqual(
    verdicts.map((verdict) => verdict.message),
    ["console-table fixture at 1200px: td pressed: every property is its want"],
  );
  assert.deepEqual(
    said.mock.calls.map((call) => call.arguments),
    [
      [
        "console-table fixture at 1200px: td pressed: press 1 of at most 3 was down 301 ms before its read, past the 300 ms the press record was: not judged, taken again",
      ],
    ],
    "the press not judged is said",
  );
  const press = ["hover td", "down", "up"];
  assert.deepEqual(pointers(driver), [...press, ...press]);
});

test("a held press read past the bound three times is the failure, naming each span, each finger lifted", async () => {
  const driver = new LoggedDriver();
  driver.pressBound = { ms: 300 };
  driver.landings.push(360, 433, 357);
  await assert.rejects(
    pressed(driver),
    /td pressed: each press was down 360, 433, 357 ms before its read, past the 300 ms the press record was/,
  );
  const press = ["hover td", "down", "up"];
  assert.deepEqual(pointers(driver), [...press, ...press, ...press]);
});

test("a held press's span holds the time its read took", async () => {
  const driver = new LoggedDriver();
  driver.pressBound = { ms: 300 };
  driver.landings.push(200, 200, 200);
  driver.standIn(readValues, () => {
    driver.clock += 150;
    return { display: "table" };
  });
  await assert.rejects(pressed(driver), /td pressed: each press was down 350, 350, 350 ms before its read/);
});

test("a press is judged within the record's span, and where the record holds none it is refused, naming how to record it", async () => {
  const unrecorded = new LoggedDriver();
  unrecorded.pressBound = { missing: "no span: record it" };
  await assert.rejects(pressed(unrecorded), /td pressed: no span: record it$/);
  assert.equal(unrecorded.log.includes("down"), false, "no finger goes down to read what cannot be judged");
});
