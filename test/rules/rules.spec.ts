// rules 9 and 10 read off every example, so a new part is held with no line of its own
import type { Browser } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { home } from "../../reference/apple.com/records/home.ts";
import { tracking } from "../../reference/tracking/table.ts";
import { settle } from "../harness/input.ts";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { everyExample, framed } from "../harness/parts.ts";
import type { Example } from "../harness/parts.ts";
import { style } from "../harness/sweep.ts";
import { record } from "../harness/want.ts";
import type { Ring } from "./verdict.ts";
import { focusVerdict, idleExceptions, noRing, outline, ringInside } from "./verdict.ts";
import type { Stop, Unread } from "./walk.ts";
import { neverFocused, openEverything, walk } from "./walk.ts";
import { defaultHeight } from "../harness/plan.ts";
import { shipped, sweepDocument } from "../harness/document.ts";

const chromiumAlone = "the rules are the kit's, read once: Chromium reads every example";

const widths = [390, 900, 1200];

const appleRing = record(home, "button", [...outline], { state: "focus-visible" }).at(1200);
const ringOf = (read: (prop: string) => string | undefined): Ring => ({
  "outline-style": read("outline-style") ?? "",
  "outline-color": read("outline-color") ?? "",
  "outline-width": read("outline-width") ?? "",
  "outline-offset": read("outline-offset") ?? "",
});
const ring = ringOf((prop) => appleRing.get(prop)?.value);

// every function it calls is inside it: page.evaluate sends its source alone
function readTextAndMotion({ set, fitted }: { set: string; fitted: Record<string, number> }): {
  motion: string[];
  spacing: string[];
  texts: number;
} {
  const label = (e: Element): string =>
    e.tagName.toLowerCase() +
    (typeof e.className === "string" && e.className !== "" ? `.${e.className.trim().split(/\s+/).join(".")}` : "");
  const motion: string[] = [];
  const spacing: string[] = [];
  let texts = 0;
  for (const e of document.body.querySelectorAll("*")) {
    const cs = getComputedStyle(e);
    const durations = cs.transitionDuration.split(", ");
    cs.transitionProperty.split(", ").forEach((prop, i) => {
      if (
        Number.parseFloat(durations[i % durations.length] ?? "0") > 0 &&
        /(^|-)color$|^background$|^all$|^fill$|^stroke$/.test(prop)
      ) {
        motion.push(`${label(e)}: ${prop}`);
      }
    });
    if (
      !e.matches("input:not([type=checkbox], [type=radio]), textarea, select") &&
      ![...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "")
    ) {
      continue;
    }
    texts++;
    if (set === "console") {
      if (cs.letterSpacing !== "normal") {
        spacing.push(`${label(e)}: ${cs.letterSpacing}`);
      }
    } else if (/monospace\s*$/.test(cs.fontFamily)) {
      // tokens.css fits the system font's tracking: the mono font keeps its own spacing
      if (cs.letterSpacing !== "normal") {
        spacing.push(`${label(e)}: mono at ${cs.letterSpacing}`);
      }
    } else {
      const size = Number.parseFloat(cs.fontSize);
      // not "more than off": normal parses to NaN, which compares false either way
      if (!(Math.abs(Number.parseFloat(cs.letterSpacing) - size * (fitted[String(size)] ?? Number.NaN)) <= 0.001)) {
        spacing.push(`${label(e)}: ${cs.fontSize} at ${cs.letterSpacing}`);
      }
    }
  }
  return { motion, spacing, texts };
}

const fitted = Object.fromEntries(tracking.map((row) => [String(row.size), row.em]));

interface Read {
  readonly off: string[];
  readonly used: Set<string>;
  readonly texts: number;
  readonly stops: number;
  readonly unread: readonly Unread[];
  readonly reachedUnnamed: readonly string[];
}

async function readExample(browser: Browser, example: Example): Promise<Read> {
  const page = await openDocument(browser, sweepDocument(shipped(example.set), framed(example)), {
    width: 1200,
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
  const off: string[] = [];
  let texts = 0;
  for (const width of widths) {
    await page.setViewportSize({ width, height: defaultHeight });
    const found = await page.evaluate(readTextAndMotion, { set: example.set, fitted });
    texts += found.texts;
    const at = `at ${String(width)}px`;
    off.push(...found.motion.map((line) => `${at}: a color moves (rule 10): ${line}`));
    const what =
      example.set === "console" ? "the font tracks itself" : "each size its fitted letter-spacing (tokens.css)";
    off.push(...found.spacing.map((line) => `${at}: ${what}: ${line}`));
  }
  // a sheet's buttons show at a phone's width alone
  const used = new Set<string>();
  const key = (stop: Stop): string => `${String(stop.index)} ${stop.name}`;
  const done = new Set<string>();
  const reachedUnnamed = new Set<string>();
  let unread: readonly Unread[] = [];
  const readStop = async (stop: Stop): Promise<void> => {
    done.add(key(stop));
    const selector = `[data-cui-stop="${String(stop.index)}"]`;
    const read = await style(page, selector, outline);
    const inside = await page.evaluate(
      ([at, selectors]) => selectors.find((one) => document.querySelector(at)?.matches(one) === true) ?? "",
      [selector, ringInside] as const,
    );
    const verdict = focusVerdict({ own: stop.own, inside, focused: ringOf((prop) => read[prop]) }, ring);
    for (const name of verdict.used) {
      used.add(name);
    }
    if (verdict.off.length > 0) {
      off.push(`${stop.name}'s focus is base.css's one ring, apple.com's (rule 9): ${verdict.off.join(" ")}`);
    }
  };
  for (const [width, opened] of [
    [1200, false],
    [1200, true],
    [390, true],
  ] as const) {
    await page.setViewportSize({ width, height: defaultHeight });
    if (opened) {
      await page.evaluate(openEverything);
      await settle(playwrightDriver(page));
    }
    const pass = await walk(playwrightDriver(page), readStop, (stop) => !done.has(key(stop)));
    unread = pass.unread;
    for (const stop of pass.reachedUnnamed) {
      reachedUnnamed.add(stop.name);
    }
  }
  await page.context().close();
  return { off, used, texts, stops: done.size, unread, reachedUnnamed: [...reachedUnnamed] };
}

const examples = everyExample();

// the control: a sweep that reads no text and no stop passes every example having held nothing
test("the rules read a button's text and its stop", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const button = examples.find((example) => example.part === "btn" && example.id === "default");
  expect(button, "components/site/btn/examples/default.html is gone: name another example with a button").toBeDefined();
  if (button !== undefined) {
    const read = await readExample(browser, button);
    expect(read.texts).toBeGreaterThan(0);
    expect(read.stops).toBeGreaterThan(0);
  }
});

for (const example of examples) {
  test(`${example.part}/${example.id}: no color moves, its text tracks as fitted and its stops draw the one ring`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const read = await readExample(browser, example);
    test
      .info()
      .annotations.push(
        { type: "read", description: `${String(read.texts)} texts, ${String(read.stops)} stops` },
        ...read.unread.map(({ stop, why }) => ({ type: "stop not read", description: `${stop.name}: ${why}` })),
        ...read.reachedUnnamed.map((line) => ({ type: "stop no selector names", description: line })),
      );
    expect(read.off).toEqual([]);
    expect(
      read.unread.filter((one) => !neverFocused(one)).map(({ stop, why }) => `${stop.name}: ${why}`),
      "a stop no walk focused, at 1200px or 390px with everything opened: read its ring another way",
    ).toEqual([]);
  });
}

test("every part that sets the ring aside or draws it inside is still read in an example", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  // 9 s alone, past the default 30 s under the whole gate's load
  test.setTimeout(120_000);
  const used = new Set<string>();
  const named = [...noRing, ...ringInside].flatMap((selector) => selector.match(/cui-[\w-]+/g) ?? []);
  const naming = examples.filter((one) => named.some((name) => one.markup.includes(name)));
  // 8 s alone on the mini; 30 s an example, so a gate beside other checkouts' runs (a load of 16) does not end it
  test.setTimeout(naming.length * 30_000);
  for (const example of naming) {
    for (const name of (await readExample(browser, example)).used) {
      used.add(name);
    }
  }
  expect(idleExceptions(used)).toEqual([]);
});
