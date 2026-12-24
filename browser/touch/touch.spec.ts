import { type Browser, expect, test } from "@playwright/test";
import { exampleName } from "../harness/letoff.ts";
import { open, playwrightDriver } from "../harness/page.ts";
import { type Example, readExamples } from "../harness/parts.ts";
import { eachPass, passName } from "../harness/passes.ts";
import { defaultHeight } from "../harness/plan.ts";
import { fails, verdictOf } from "./verdict.ts";

interface Reading {
  readonly name: string;
  readonly inText: boolean;
  readonly box: [number, number];
  readonly target: [number, number];
}

const pressed = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]";

// Each control shown that no read before it took, as an opened sheet lies over the controls already read, where a finger
// presses the sheet, and each that opened something, which may be drawn otherwise since. Every function it calls is inside it: page.evaluate sends its source alone
function readTargets(controls: string): Reading[] {
  const area = (one: Element): number => one.getBoundingClientRect().width * one.getBoundingClientRect().height;
  const labelsOf = (e: HTMLElement): HTMLLabelElement[] =>
    "labels" in e && e.labels instanceof NodeList
      ? [...e.labels].filter((l): l is HTMLLabelElement => l instanceof HTMLLabelElement)
      : [];
  for (const read of document.querySelectorAll<HTMLElement>("[data-cui-read]")) {
    if (read.matches("details[open] > summary, [data-cui-opener]")) {
      read.removeAttribute("data-cui-read");
    }
  }
  // a checkbox or a radio no one sees is drawn by a label of its own or by the box after it; a label beside any other
  // control draws no field
  const isSeen = (e: HTMLElement): boolean =>
    [e, ...(e.matches("[type=checkbox], [type=radio]") ? [...labelsOf(e), e.nextElementSibling] : [])].some(
      (one) => one?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) === true,
    );
  return (
    [...document.querySelectorAll<HTMLElement>(`${controls}, [tabindex]:not([tabindex="-1"])`)]
      .filter(
        (e) =>
          !e.hasAttribute("data-cui-read") &&
          e.checkVisibility({ visibilityProperty: true }) &&
          isSeen(e) &&
          !e.matches(":disabled") &&
          (labelsOf(e).length > 0 || getComputedStyle(e).pointerEvents !== "none"),
      )
      // a scroll box takes tabindex for the keyboard; a finger drags it and presses nothing
      .filter((e) => e.matches(controls) || !/auto|scroll/.test(getComputedStyle(e).overflow))
      .map((e) => {
        e.setAttribute("data-cui-read", "");
        const r = e.getBoundingClientRect();
        let block: HTMLElement = e.parentElement ?? document.body;
        while (getComputedStyle(block).display === "inline" && block.parentElement !== null) {
          block = block.parentElement;
        }
        // a link in a sentence has words beside it in its own block, in no control: a row of links has none, a mark
        // between two or a heading over them being no such word
        const inBlock = (n: Node): boolean => {
          let around = n.parentElement;
          while (around !== null && around !== block && getComputedStyle(around).display === "inline") {
            around = around.matches("a, button, select, textarea") ? null : around.parentElement;
          }
          return around === block;
        };
        const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        let worded = false;
        while (!worded && texts.nextNode() !== null) {
          worded = /[\p{L}\p{N}]/u.test(texts.currentNode.textContent ?? "") && inBlock(texts.currentNode);
        }
        const inText = e.tagName === "A" && getComputedStyle(e).display === "inline" && worded;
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

interface Left {
  readonly name: string;
  // a disabled one takes no press
  readonly disabled: boolean;
}

// each control that no pass read
function leftUnread(controls: string): Left[] {
  return [...document.querySelectorAll(controls)]
    .filter((e) => !e.hasAttribute("data-cui-read"))
    .map((e) => ({ name: [e.tagName.toLowerCase(), ...e.classList].join("."), disabled: e.matches(":disabled") }));
}

const pair = ([x, y]: readonly [number, number]): string => `${String(x)}x${String(y)}`;

const chromiumAlone = "the HIG's sizes are a layout's: Chromium reads every example once";

interface ReadControl {
  readonly name: string;
  readonly line: string;
  readonly fails: boolean;
}

interface Controls {
  readonly read: readonly ReadControl[];
  readonly unread: readonly string[];
  // each disabled control, which no pass read
  readonly disabled: readonly string[];
}

// room round the example: a target at the window's edge reads short (a tap there lands nowhere)
async function controlsOf(browser: Browser, example: Example): Promise<Controls> {
  const page = await open(
    browser,
    example.set,
    { example: `<div style="padding: 48px 24px">${example.markup}</div>`, dark: false, lang: "en" },
    { width: 390, height: defaultHeight, touch: true, forcedColors: false, reducedMotion: false },
  );
  const read: ReadControl[] = [];
  await eachPass(playwrightDriver(page), [390], async (pass) => {
    for (const control of await page.evaluate(readTargets, pressed)) {
      const verdict = verdictOf(control.target, control.inText);
      read.push({
        name: control.name,
        line: `${verdict} ${exampleName(example)} at ${passName(pass)}: ${control.name} box ${pair(control.box)} target ${pair(control.target)}`,
        fails: fails(verdict),
      });
    }
  });
  const left = await page.evaluate(leftUnread, pressed);
  const disabled = left
    .filter((one) => one.disabled)
    .map(({ name }) => `${exampleName(example)} at 390px: ${name}, disabled`);
  const unread = left
    .filter((one) => !one.disabled)
    .map(
      ({ name }) =>
        `${exampleName(example)} at 390px: ${name} takes no finger as the page comes nor with everything opened: draw it where one can press it (look at display, visibility, opacity and pointer-events), write a button or a field disabled, or have openEverything (browser/harness/passes.ts) open what it is in, by the script that shows it where one does`,
    );
  await page.context().close();
  return { read, unread, disabled };
}

const examples = readExamples();

async function controlsWith(browser: Browser, name: string, more: string): Promise<Controls> {
  const example = examples.find((one) => exampleName(one) === name);
  if (example === undefined) {
    throw new Error(`no example ${name}: name another for this control`);
  }
  return controlsOf(browser, { ...example, markup: example.markup + more });
}

async function shortOf(browser: Browser, name: string, more: string): Promise<string[]> {
  const { read } = await controlsWith(browser, name, more);
  return read.filter((control) => control.fails).map(({ line }) => line);
}

// the control: a sweep that reads no control passes every example having held nothing
test("a control drawn is read, and one that no pass draws is said to be unread, one under HTML's hidden too, but for a disabled one", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const drawn = await controlsWith(browser, "pill-button/default", "");
  expect(drawn.read.length).toBeGreaterThan(0);
  expect(drawn.unread).toEqual([]);
  const kept = `<button type="button" disabled>One</button>`;
  for (const unseen of ["visibility:hidden", "opacity:0", "display:none"]) {
    const planted = `${kept}<style>.cui-pill-button,button{${unseen}!important}</style>`;
    const undrawn = await controlsWith(browser, "pill-button/default", planted);
    expect(undrawn.read, unseen).toEqual([]);
    expect(undrawn.unread.length, unseen).toBe(drawn.read.length);
    expect(undrawn.unread[0], unseen).toContain("pill-button/default at 390px: a.cui-pill-button takes no finger ");
    expect(undrawn.disabled, unseen).toEqual(["pill-button/default at 390px: button, disabled"]);
  }
  const hidden = await controlsWith(browser, "pill-button/default", `<button type="button" hidden>Two</button>`);
  expect(hidden.unread.join("\n")).toContain("pill-button/default at 390px: button takes no finger ");
  // its label is drawn beside it and draws no field
  for (const [name, field] of [
    ["text-field/field", "input.cui-text-field-input"],
    ["console-field/fields", "input.cui-console-field-input"],
  ] as const) {
    const undrawn = await controlsWith(browser, name, `<style>${field}{opacity:0!important}</style>`);
    expect(undrawn.unread.join("\n"), name).toContain(`${name} at 390px: ${field} takes no finger `);
  }
});

test("a control inside a closed menu, sheet, dialog or footer section is read once it is opened", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  for (const { name, planted, want } of [
    {
      name: "console-sidebar/sidebar",
      planted: "a.cui-console-sidebar-menu-item{min-height:20px;padding-block:0}",
      want: "SHORT console-sidebar/sidebar at 390px with everything opened: a.cui-console-sidebar-menu-item box ",
    },
    {
      name: "global-nav/globalnav",
      planted: ".cui-global-nav-close{width:30px}",
      want: "MIN global-nav/globalnav at 390px with everything opened: button.cui-global-nav-close box ",
    },
    {
      name: "console-dialog/confirm",
      planted:
        "dialog[open] .cui-console-button{min-height:20px;height:20px}dialog[open] .cui-console-button::after{display:none}",
      want: "SHORT console-dialog/confirm at 390px with everything opened: button.cui-console-button box ",
    },
    {
      name: "console-dialog/confirm",
      planted: "[value=ok]{min-height:20px;height:20px}[value=ok]::after{display:none}",
      want: "SHORT console-dialog/confirm at 390px with everything opened: button.cui-console-button box ",
    },
    {
      name: "global-footer/directory",
      planted: ".cui-global-footer-list a{padding-block:0!important}",
      want: "SHORT global-footer/directory at 390px with everything opened: a box ",
    },
    {
      name: "global-footer/directory",
      planted: ".cui-global-footer-toggle:checked + .cui-global-footer-title label{padding-block:0!important}",
      want: "SHORT global-footer/directory at 390px with everything opened: input.cui-global-footer-toggle[checkbox] box ",
    },
    {
      name: "console-disclosure/disclosure",
      planted: "details[open]>summary{min-height:16px!important;height:16px!important;padding-block:0!important}",
      want: "SHORT console-disclosure/disclosure at 390px with everything opened: summary.cui-console-disclosure-summary box ",
    },
  ]) {
    expect((await shortOf(browser, name, `<style>${planted}</style>`)).join("\n"), planted).toContain(want);
  }
});

test("a link in a row of links is held to its size, a mark between them too, and one in a sentence is not", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  for (const [more, want] of [
    [`<nav><a href="#">One</a> <a href="#">Two</a></nav>`, 2],
    [`<nav><a href="#">One</a> | <a href="#">Two</a></nav>`, 2],
    [`<nav><h2>More</h2><a href="#">One</a> <a href="#">Two</a> <button type="button">Three</button></nav>`, 2],
    [`<p>See <a href="#">One</a> <a href="#">Two</a></p>`, 0],
    [`<p><em>See</em> <a href="#">One</a></p>`, 0],
  ] as const) {
    const short = await shortOf(browser, "pill-button/default", more);
    expect(short.filter((line) => /^SHORT .* a box /.test(line)).length, `${more}: ${short.join("\n")}`).toBe(want);
  }
});

for (const example of examples) {
  test(`${exampleName(example)}: every control is a target of 44pt on a touch screen, with what is closed opened too`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const { read, unread, disabled } = await controlsOf(browser, example);
    test
      .info()
      .annotations.push(
        ...read.map(({ line }) => ({ type: "control", description: line })),
        ...disabled.map((line) => ({ type: "control not read", description: line })),
      );
    expect(read.filter((control) => control.fails).map(({ line }) => `${line}, want a target of 44x44`)).toEqual([]);
    expect(unread).toEqual([]);
  });
}
