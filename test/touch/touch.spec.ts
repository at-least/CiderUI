import type { Browser } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { open } from "../harness/page.ts";
import { readExamples } from "../harness/parts.ts";
import type { Example } from "../harness/parts.ts";
import { fails, verdictOf } from "./verdict.ts";
import { defaultHeight } from "../harness/plan.ts";

interface Reading {
  readonly name: string;
  readonly inText: boolean;
  readonly box: [number, number];
  readonly target: [number, number];
}

// every function it calls is inside it: page.evaluate sends its source alone
function readTargets(): Reading[] {
  const selector =
    'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"])';
  const area = (one: Element): number => one.getBoundingClientRect().width * one.getBoundingClientRect().height;
  const labelsOf = (e: HTMLElement): HTMLLabelElement[] =>
    "labels" in e && e.labels instanceof NodeList
      ? [...e.labels].filter((l): l is HTMLLabelElement => l instanceof HTMLLabelElement)
      : [];
  return (
    [...document.querySelectorAll<HTMLElement>(selector)]
      .filter(
        (e) =>
          e.checkVisibility({ visibilityProperty: true }) &&
          !e.matches(":disabled") &&
          (labelsOf(e).length > 0 || getComputedStyle(e).pointerEvents !== "none"),
      )
      // a scroll box takes tabindex for the keyboard; a finger drags it and presses nothing
      .filter(
        (e) =>
          e.matches("a[href], button, input, select, textarea, summary, [role=button]") ||
          !/auto|scroll/.test(getComputedStyle(e).overflow),
      )
      .map((e) => {
        const r = e.getBoundingClientRect();
        let block: HTMLElement = e.parentElement ?? document.body;
        while (getComputedStyle(block).display === "inline" && block.parentElement !== null) {
          block = block.parentElement;
        }
        const inText =
          e.tagName === "A" &&
          getComputedStyle(e).display === "inline" &&
          block.textContent.replace(e.textContent, "").trim() !== "";
        // a tap on a label acts on its control (a floating label)
        const labels = labelsOf(e).filter((l) => l.checkVisibility());
        const tiny = r.width <= 1 || r.height <= 1;
        const type = e instanceof HTMLInputElement ? e.type : "";
        const label =
          labels.length > 0 && (tiny || type === "checkbox" || type === "radio")
            ? labels.reduce((big, l) => (area(l) > area(big) ? l : big))
            : null;
        const anchor = label ?? e;
        // the skip link, shown, covers the global nav's wordmark: read focused, then blurred
        const focused = label === null && tiny;
        if (focused) {
          e.focus();
        }
        anchor.scrollIntoView({ block: "center", inline: "center" });
        const a = anchor.getBoundingClientRect();
        const x = a.left + a.width / 2;
        const y = a.top + a.height / 2;
        const ours = (px: number, py: number): boolean => {
          if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) {
            return false;
          }
          const hit = document.elementFromPoint(px, py);
          return hit !== null && (e.contains(hit) || labels.some((l) => l.contains(hit)));
        };
        const reach = (dx: number, dy: number): number => {
          let d = 0;
          while (d < 40 && ours(x + dx * (d + 0.5), y + dy * (d + 0.5))) {
            d += 0.5;
          }
          return d;
        };
        const w = ours(x, y) ? reach(-1, 0) + reach(1, 0) : 0;
        const h = ours(x, y) ? reach(0, -1) + reach(0, 1) : 0;
        if (focused) {
          e.blur();
        }
        const first = typeof e.className === "string" ? e.className.trim().split(/\s+/)[0] : undefined;
        const name =
          e.tagName.toLowerCase() +
          (first === undefined || first === "" ? "" : `.${first}`) +
          (e instanceof HTMLInputElement ? `[${type}]` : "");
        return {
          name,
          inText,
          box: [Number(r.width.toFixed(1)), Number(r.height.toFixed(1))],
          target: [w, h],
        };
      })
  );
}

const pair = ([x, y]: readonly [number, number]): string => `${String(x)}x${String(y)}`;

const chromiumAlone = "the HIG's sizes are a layout's: Chromium reads every example once";

// room round the example: a target at the window's edge reads short (a tap there lands nowhere)
async function controlsOf(browser: Browser, example: Example): Promise<{ line: string; fails: boolean }[]> {
  const page = await open(
    browser,
    example.set,
    { example: `<div style="padding: 48px 24px">${example.markup}</div>`, dark: false, lang: "en" },
    { width: 390, height: defaultHeight, touch: true, forcedColors: false, reducedMotion: false },
  );
  const read = await page.evaluate(readTargets);
  await page.context().close();
  return read.map((control) => {
    const verdict = verdictOf(control.target, control.inText);
    return {
      line: `${verdict} ${example.part}/${example.id} ${control.name} box ${pair(control.box)} target ${pair(control.target)}`,
      fails: fails(verdict),
    };
  });
}

const examples = readExamples();

// the control: a sweep that reads no control passes every example having held nothing
test("the sweep reads a button's target", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const button = examples.find((example) => example.part === "btn" && example.id === "default");
  expect(button, "components/site/btn/examples/default.html is gone: name another example with a button").toBeDefined();
  if (button !== undefined) {
    expect(await controlsOf(browser, button)).not.toEqual([]);
  }
});

for (const example of examples) {
  test(`${example.part}/${example.id}: every control is a target of 44pt on a touch screen`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const controls = await controlsOf(browser, example);
    test.info().annotations.push(...controls.map(({ line }) => ({ type: "control", description: line })));
    expect(controls.filter((control) => control.fails).map(({ line }) => `${line}, want a target of 44x44`)).toEqual(
      [],
    );
  });
}
