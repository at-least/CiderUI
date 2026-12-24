import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { focus, give, rest } from "./input.ts";
import type { Verdict } from "./judge.ts";
import { open, playwrightDriver } from "./page.ts";
import { root, type Set } from "./parts.ts";
import { type Check, defaultHeight as height, type PlannedCase } from "./plan.ts";
import { computeTokens } from "./read.ts";
import { runCase } from "./run.ts";
import type { Reading } from "./select.ts";
import { kit } from "./want.ts";

async function example(browser: Browser, set: Set, part: string, id: string): Promise<Page> {
  const markup = readFileSync(join(root, "components", set, part, "examples", `${id}.html`), "utf8");
  return open(
    browser,
    set,
    { example: markup, dark: false, lang: "en" },
    { width: 1200, height, touch: false, forcedColors: false, reducedMotion: false },
  );
}

test("focus presses Tab from the page's start, wherever the focus was, and draws :focus-visible", async ({
  browser,
}) => {
  const page = await example(browser, "console", "console-tabs", "tabs");
  await page.locator('[href="#releases"]').focus();
  expect(await focus(playwrightDriver(page), '[href="#issues"]')).toBe(2);
  const read = await page.evaluate(() => ({
    focused: document.activeElement?.getAttribute("href"),
    visible: document.activeElement?.matches(":focus-visible"),
    mark: document.getElementById("cui-tab-start"),
  }));
  expect(read).toEqual({ focused: "#issues", visible: true, mark: null });
  await expect(focus(playwrightDriver(page), ".cui-console-tabs")).rejects.toThrow(
    ".cui-console-tabs took no focus in 60 presses of Tab: is it a control the keyboard reaches?",
  );
  await page.context().close();
});

test("a click input opens what it clicks, and the pointer then rests on nothing", async ({ browser }) => {
  const page = await example(browser, "console", "console-disclosure", "disclosure");
  await give(playwrightDriver(page), [{ click: ".cui-console-disclosure:last-child > summary" }], false);
  const read = await page.evaluate(() => ({
    open: document.querySelector(".cui-console-disclosure:last-child")?.hasAttribute("open"),
    hovered: [...document.querySelectorAll(":hover")].filter(
      (el) => el !== document.documentElement && el !== document.body,
    ).length,
  }));
  expect(read).toEqual({ open: true, hovered: 0 });
  await page.context().close();
});

test("a token is computed beside the target, an em its parent's", async ({ browser }) => {
  const page = await example(browser, "console", "console-tabs", "tabs");
  await page.evaluate(() => {
    const nav = document.querySelector("nav");
    if (nav !== null) {
      nav.style.fontSize = "40px";
    }
  });
  const [width, color] = await page.evaluate(computeTokens, {
    selector: '[href="#issues"]',
    tokens: [
      { prop: "width", value: "2em", source: "a length" },
      { prop: "color", value: "oklch(0% 0 0 / 0.85)", source: "a color" },
    ],
  });
  expect(width).toBe("80px");
  expect(color).toBe("oklch(0 0 0 / 0.85)");
  expect(await page.evaluate(() => document.querySelector("cui-tb-probe"))).toBeNull();
  await page.context().close();
});

test("a token its property does not take is refused, naming the property, the value and the token's source", async ({
  browser,
}) => {
  const page = await example(browser, "console", "console-tabs", "tabs");
  const tokens = [{ prop: "padding-top", value: "oklch(0 0 0 / 0.1)", source: "tokens.ts --tb-color-border" }];
  await expect(page.evaluate(computeTokens, { selector: '[href="#issues"]', tokens })).rejects.toThrow(
    `[href="#issues"]: padding-top takes no oklch(0 0 0 / 0.1) (tokens.ts --tb-color-border): name a token of the property's kind`,
  );
  await page.context().close();
});

test("a click held at its first frame reads what it started at its start, settled at its end", async ({ browser }) => {
  const chevron = ".cui-accordion-item:nth-child(2) svg";
  const turn = async (firstFrame: boolean): Promise<string> => {
    const page = await example(browser, "site", "accordion", "accordion");
    await give(
      playwrightDriver(page),
      [{ click: ".cui-accordion-item:nth-child(2) > .cui-accordion-title" }],
      firstFrame,
    );
    const transform = await page.evaluate((selector) => {
      const el = document.querySelector(selector);
      return el === null ? "no chevron" : getComputedStyle(el).transform;
    }, chevron);
    await page.context().close();
    return transform;
  };
  expect(await turn(true)).toBe("matrix(1, 0, 0, 1, 0, 0)");
  expect(await turn(false)).toBe("matrix(1, 0, 0, -1, 0, 0)");
});

test("a first frame is held though the input's animation ends before the click returns", async ({ browser }) => {
  const page = await example(browser, "site", "accordion", "accordion");
  const driver = playwrightDriver(page);
  // a page too busy to answer until the chevron's 0.32s turn has ended, as a loaded machine's
  const late = {
    ...driver,
    click: async (selector: string) => {
      await driver.click(selector);
      await new Promise((resolve) => {
        setTimeout(resolve, 600);
      });
    },
  };
  await give(late, [{ click: ".cui-accordion-item:nth-child(2) > .cui-accordion-title" }], true);
  const transform = await page.evaluate(() => {
    const el = document.querySelector(".cui-accordion-item:nth-child(2) svg");
    return el === null ? "no chevron" : getComputedStyle(el).transform;
  });
  expect(transform).toBe("matrix(1, 0, 0, 1, 0, 0)");
  await page.context().close();
});

test("a key input presses it on the page as it is: Tab reaches the first stop", async ({ browser }) => {
  const page = await example(browser, "console", "console-tabs", "tabs");
  await give(playwrightDriver(page), [{ key: "Tab" }], false);
  expect(await page.evaluate(() => document.activeElement?.getAttribute("href"))).toBe("#overview");
  await page.context().close();
});

test("the pointer rests on a bare corner where the footer fills the bottom one, hovering nothing", async ({
  browser,
}) => {
  const page = await example(browser, "site", "global-footer", "footer");
  await rest(playwrightDriver(page));
  const hovered = await page.evaluate(
    () =>
      [...document.querySelectorAll(":hover")].filter((el) => el !== document.documentElement && el !== document.body)
        .length,
  );
  expect(hovered).toBe(0);
  await page.context().close();
});

test("an open modal's backdrop under the resting pointer is no hover a check would read", async ({ browser }) => {
  const page = await example(browser, "console", "console-dialog", "dialog");
  await give(playwrightDriver(page), [{ click: '[command="show-modal"]' }], false);
  expect(await page.evaluate(() => document.querySelector("dialog")?.matches(":modal"))).toBe(true);
  await page.context().close();
});

test("a click on a selector of many lands on the first it finds, as a check reads it", async ({ browser }) => {
  const markup = readFileSync(join(root, "components", "site", "global-footer", "examples", "directory.html"), "utf8");
  const page = await open(
    browser,
    "site",
    { example: markup, dark: false, lang: "en" },
    { width: 390, height, touch: false, forcedColors: false, reducedMotion: false },
  );
  await give(playwrightDriver(page), [{ click: ".cui-global-footer-title label" }], false);
  const checked = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLInputElement>(".cui-global-footer-toggle")].map((toggle) => toggle.checked),
  );
  expect(checked[0]).toBe(true);
  expect(checked.slice(1).every((one) => !one)).toBe(true);
  await page.context().close();
});

test("a case's height and reduced motion reach the page", async ({ browser }) => {
  const markup = readFileSync(join(root, "components", "site", "pill-button", "examples", "default.html"), "utf8");
  const page = await open(
    browser,
    "site",
    { example: markup, dark: false, lang: "en" },
    { width: 390, height: 1400, touch: false, forcedColors: false, reducedMotion: true },
  );
  expect(await page.evaluate(() => [innerHeight, matchMedia("(prefers-reduced-motion: reduce)").matches])).toEqual([
    1400,
    true,
  ]);
  await page.context().close();
});

test("an Escape input closes what it closes: the global nav's opened menu", async ({ browser }) => {
  const page = await example(browser, "site", "global-nav", "globalnav");
  await page.setViewportSize({ width: 390, height });
  await give(playwrightDriver(page), [{ click: ".cui-global-nav-open" }, { key: "Escape" }], false);
  expect(await page.evaluate(() => document.querySelector(".cui-global-nav-list")?.matches(":popover-open"))).toBe(
    false,
  );
  await page.context().close();
});

test("at rest the pointer may lie on the page's own block, which no kit rule reads", async ({ browser }) => {
  const page = await example(browser, "site", "global-nav", "scrolled");
  await give(playwrightDriver(page), [{ click: ".to" }], false);
  const under = await page.evaluate(() => [...document.querySelectorAll(":hover")].map((el) => el.className).join(" "));
  expect(under).toContain("h-[2000px]");
  await page.context().close();
});

test("an indeterminate input sets the property on the first checkbox its selector finds, and refuses another element", async ({
  browser,
}) => {
  const page = await example(browser, "console", "console-checkbox", "checkbox");
  await give(playwrightDriver(page), [{ indeterminate: ".cui-console-checkbox-input" }], false);
  const read = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLInputElement>(".cui-console-checkbox-input")].map((input) =>
      input.matches(":indeterminate"),
    ),
  );
  expect(read.length, "the example's checkboxes").toBeGreaterThan(1);
  expect(read).toEqual(read.map((_, place) => place === 0));
  await expect(give(playwrightDriver(page), [{ indeterminate: ".cui-console-checkbox" }], false)).rejects.toThrow(
    "indeterminate is a checkbox's: the selector found another element",
  );
  await page.context().close();
});

test("the pointer at rest may hover no kit part, but where a finger's hover sticks, as on the iPhone", async ({
  browser,
}) => {
  const page = await example(browser, "site", "pill-button", "default");
  const stays = { ...playwrightDriver(page), move: async () => Promise.resolve() };
  await page.locator(".cui-pill-button").first().hover();
  await expect(rest(stays)).rejects.toThrow(/hovers a\.cui-pill-button: a later check would read it hovered/);
  await rest({ ...stays, stickyHover: true });
  await page.context().close();
});

test("a check wanted at rest wants what its target reads before the press, with the reason as its source", async ({
  browser,
}) => {
  const page = await example(browser, "site", "pill-button", "default");
  const driver = playwrightDriver(page);
  const check: Check = { target: ".cui-pill-button", state: "press", want: kit("any", { "background-color": "red" }) };
  const testCase: PlannedCase = {
    name: "press",
    markup: "",
    forcedColors: false,
    height,
    reducedMotion: false,
    inputs: [],
    firstFrame: false,
    touch: false,
    dark: false,
    lang: "en",
    steps: new Map([[1200, [{ check, wants: check.want.at(1200) }]]]),
  };
  const at = await page.evaluate(
    () => getComputedStyle(document.querySelector(".cui-pill-button") ?? document.body).backgroundColor,
  );
  const wants = check.want.at(1200);
  const verdicts = async (reading: Reading): Promise<Verdict[]> => {
    const seen: Verdict[] = [];
    await runCase(
      driver,
      { part: "pill-button", css: "dist/site.css" },
      testCase,
      1200,
      new Map([[1200, [reading]]]),
      (verdict) => {
        seen.push(verdict);
      },
    );
    return seen;
  };
  const [restful] = await verdicts({ check, wants, atRest: "at rest: a test's reason" });
  expect(restful?.pass).toBe(false);
  expect(restful?.message).toMatch(
    new RegExp(
      `^  background-color .* ${at.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")}  at rest: a test's reason$`,
      "m",
    ),
  );
  const [pressed] = await verdicts({ check, wants });
  expect(pressed?.message).toMatch(/^ {2}background-color .* red +kit: any$/m);
  await page.context().close();
});
