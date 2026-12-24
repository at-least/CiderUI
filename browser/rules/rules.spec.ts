// rules 9 and 10 read off every example, so a new part is held with no line of its own
import { type Browser, expect, test } from "@playwright/test";
import { home } from "../../reference/apple.com/records/home.ts";
import { tracking } from "../../reference/tracking/table.ts";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { type Example, framed, readSweptExamples } from "../harness/parts.ts";
import { passName } from "../harness/passes.ts";
import { defaultHeight } from "../harness/plan.ts";
import { style } from "../harness/sweep.ts";
import { record } from "../harness/want.ts";
import { focusVerdict, idleExceptions, insideAt, noRing, outline, type Ring, ringInside } from "./verdict.ts";
import { markOutlined, neverFocused, type Unread, walkEveryPass } from "./walk.ts";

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

// what the kit moves as the page comes, a closed part's among it: a place, a turn and a label's size. No color, nor a
// shorthand that holds one (border, box-shadow). What an opened menu moves as it opens is its look table's.
const moving = ["transform", "top", "font-size", "line-height", "letter-spacing"];

// every function it calls is inside it: page.evaluate sends its source alone
function readTextAndMotion({
  set,
  fitted,
  moves,
}: {
  set: string;
  fitted: Record<string, number>;
  moves: readonly string[];
}): {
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
    for (const pseudo of [null, "::before", "::after", "::placeholder"]) {
      const { transitionDuration, transitionProperty } = getComputedStyle(e, pseudo);
      const durations = transitionDuration.split(", ");
      transitionProperty.split(", ").forEach((prop, i) => {
        if (Number.parseFloat(durations[i % durations.length] ?? "0") > 0 && !moves.includes(prop)) {
          motion.push(`${label(e)}${pseudo ?? ""}: ${prop}`);
        }
      });
    }
    const cs = getComputedStyle(e);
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

// `planted` is a control's: a rule over the shipped sheet's
async function readExample(browser: Browser, example: Example, planted = ""): Promise<Read> {
  const page = await openDocument(browser, sweepDocument(readShipped(example.sheet) + planted, framed(example)), {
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
    const found = await page.evaluate(readTextAndMotion, { set: example.set, fitted, moves: moving });
    texts += found.texts;
    const at = `at ${String(width)}px`;
    off.push(
      ...found.motion.map(
        (line) =>
          `${at}: what rule 10 keeps still moves, a color or what may hold one (what moves by design is in rules.spec.ts's \`moving\`): ${line}`,
      ),
    );
    const what =
      example.set === "console" ? "the font tracks itself" : "each size its fitted letter-spacing (tokens.css)";
    off.push(...found.spacing.map((line) => `${at}: ${what}: ${line}`));
  }
  const used = new Set<string>();
  const { stops, unread, reachedUnnamed } = await walkEveryPass(playwrightDriver(page), async (stop, pass) => {
    await page.evaluate(markOutlined, stop.index);
    const read = await style(page, "[data-cui-outlined]", outline);
    const inside = await page.evaluate(
      (selectors) =>
        selectors.find((one) => document.querySelector("[data-cui-outlined]")?.matches(one) === true) ?? "",
      insideAt(pass.width),
    );
    const verdict = focusVerdict({ own: stop.own, inside, focused: ringOf((prop) => read[prop]) }, ring);
    for (const name of verdict.used) {
      used.add(name);
    }
    if (verdict.off.length > 0) {
      off.push(
        `at ${passName(pass)}: ${stop.name}'s focus is base.css's one ring, apple.com's (rule 9): ${verdict.off.join(" ")}`,
      );
    }
  });
  await page.context().close();
  return { off, used, texts, stops, unread, reachedUnnamed };
}

const examples = readSweptExamples();

// the control: a sweep that reads no text and no stop passes every example having held nothing
test("the rules read a button's text and its stop", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const button = examples.find((example) => example.part === "pill-button" && example.id === "default");
  expect(
    button,
    "components/site/pill-button/examples/default.html is gone: name another example with a button",
  ).toBeDefined();
  if (button !== undefined) {
    const read = await readExample(browser, button);
    expect(read.texts).toBeGreaterThan(0);
    expect(read.stops).toBeGreaterThan(0);
  }
});

test("a color that moves by itself, in a shorthand or on a pseudo-element is found", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const button = examples.find((example) => example.part === "pill-button" && example.id === "default");
  if (button === undefined) {
    throw new Error("no example pill-button/default: name another with a button");
  }
  for (const { selector, moves, found } of [
    { selector: ".cui-pill-button", moves: "color", found: "a.cui-pill-button: color" },
    { selector: ".cui-pill-button", moves: "border", found: "a.cui-pill-button: border" },
    { selector: ".cui-pill-button", moves: "box-shadow", found: "a.cui-pill-button: box-shadow" },
    {
      selector: ".cui-pill-button::after",
      moves: "background-color",
      found: "a.cui-pill-button::after: background-color",
    },
  ]) {
    const { off } = await readExample(browser, button, `${selector}{transition:${moves} .2s}`);
    expect(off.join("\n"), `${selector} moving its ${moves}`).toContain(`: ${found}`);
  }
});

test("a ring taken away at a phone's width alone, of a disclosure closed or open alone, or from what shows an unseen input's focus, is found", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  for (const { part, id, planted, stop, at } of [
    {
      part: "pill-button",
      id: "default",
      planted: "@media (width <= 640px){.cui-pill-button:focus-visible{outline-width:0}}",
      stop: "a.cui-pill-button",
      at: ["390px as the page comes"],
    },
    {
      part: "console-disclosure",
      id: "disclosure",
      planted: "@media (width <= 640px){details:not([open])>summary:focus-visible{outline:none!important}}",
      stop: "summary.cui-console-disclosure-summary",
      at: ["390px as the page comes"],
    },
    {
      part: "console-disclosure",
      id: "disclosure",
      planted: "details[open]>summary:focus-visible{outline:none!important}",
      stop: "summary.cui-console-disclosure-summary",
      at: ["1200px with everything opened", "390px with everything opened"],
    },
    {
      part: "option-group",
      id: "option",
      planted: ".cui-option-group-label{outline:none!important}",
      stop: "input.cui-option-group-input",
      at: ["1200px as the page comes", "390px as the page comes"],
    },
    {
      part: "directory",
      id: "directory",
      planted: ".cui-global-footer-title label{outline:none!important}",
      stop: "input.cui-global-footer-toggle",
      at: ["390px as the page comes", "390px with everything opened"],
    },
  ]) {
    const example = examples.find((one) => one.part === part && one.id === id);
    if (example === undefined) {
      throw new Error(`no example ${part}/${id}: name another that draws ${stop}`);
    }
    const { off } = await readExample(browser, example, planted);
    const found = off.filter((line) => line.includes(`${stop}'s focus is base.css's one ring`));
    expect([...new Set(found.map((line) => line.slice(0, line.indexOf(":"))))], `${stop} under ${planted}`).toEqual(
      at.map((pass) => `at ${pass}`),
    );
  }
});

for (const example of examples) {
  test(`${example.part}/${example.id}: as the page comes no transition moves but the kit's own, its text tracks as fitted and its stops draw the one ring`, async ({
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
      "a stop no walk focused, at 1200px or 390px, as the page comes or with everything opened: read its ring another way",
    ).toEqual([]);
  });
}

test("every part that sets the ring aside or draws it inside is still read in an example", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const used = new Set<string>();
  const named = [...noRing, ...ringInside.map((one) => one.selector)].flatMap(
    (selector) => selector.match(/cui-[\w-]+/g) ?? [],
  );
  const naming = examples.filter((one) => named.some((name) => one.markup.includes(name)));
  for (const example of naming) {
    for (const name of (await readExample(browser, example)).used) {
      used.add(name);
    }
  }
  expect(idleExceptions(used)).toEqual([]);
});
