import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, expect, test } from "@playwright/test";
import { auditTexts, type TextAudit } from "../harness/audit.ts";
import { withoutComments } from "../harness/css.ts";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { exampleName } from "../harness/letoff.ts";
import { openDocument } from "../harness/page.ts";
import { type Example, framed, root, type Set, sets } from "../harness/parts.ts";
import { one } from "../harness/sweep.ts";
import { findingLine, undecidedVerdict } from "../harness/undecided.ts";
import { chromiumAlone, colorOf, desktop, examples, setPage } from "./settings.ts";

// Increase Contrast
const contrast: Readonly<Record<Set, readonly { strong: string; names: readonly string[] }[]>> = {
  site: [
    { strong: "--cui-c-text", names: ["--cui-c-text-2", "--cui-c-text-3", "--cui-c-border", "--cui-c-divider"] },
    { strong: "--cui-c-on-bar-hover", names: ["--cui-c-on-bar"] },
    {
      strong: "--cui-c-on-footer-title",
      names: ["--cui-c-on-footer", "--cui-c-on-footer-link", "--cui-c-footer-separator"],
    },
  ],
  console: [
    {
      strong: "--cui-c-console-neutral-label-primary",
      names: [
        "--cui-c-console-neutral-label-secondary",
        "--cui-c-console-field-border",
        "--cui-c-console-neutral-border-secondary",
        "--cui-c-console-dialog-stroke",
      ],
    },
  ],
};

test("every token tokens.css moves under Increase Contrast is read below", ({ browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const tokens = withoutComments(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
  const block = /@media \(prefers-contrast: more\) \{\s*:root \{([^}]*)\}/.exec(tokens)?.[1] ?? "";
  expect(
    [...block.matchAll(/(--[\w-]+)\s*:/g)].map(([, name = ""]) => name),
    "tokens.css's names, and the list's in `contrast`: add one to the list of its set, or take it off",
  ).toEqual(sets.flatMap((set) => contrast[set].flatMap(({ names }) => names)));
});

for (const set of sets) {
  test(`${set}: secondary text and edges take the text's color under Increase Contrast`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const rest = await setPage(browser, set);
    const more = await setPage(browser, set, { systemDark: false, moreContrast: true });
    for (const slot of contrast[set]) {
      for (const name of slot.names) {
        const atRest = await colorOf(rest, `var(${name})`);
        expect(atRest, `${name} is ${slot.strong} at rest already: the control holds nothing`).not.toBe(
          await colorOf(rest, `var(${slot.strong})`),
        );
        expect(await colorOf(more, `var(${name})`), `${name} is ${slot.strong} under Increase Contrast`).toBe(
          await colorOf(more, `var(${slot.strong})`),
        );
      }
    }
    await rest.context().close();
    await more.context().close();
  });
}

// a hue is an accent's, a link's or a status's, held to 4.5:1 (tokens.css)
function hue(hex: string): boolean {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  if (channels.some(Number.isNaN)) {
    throw new Error(`axe gave ${hex}, no #rrggbb`);
  }
  return Math.max(...channels) - Math.min(...channels) > 16;
}

// axe's color-contrast-enhanced passes a text under AA's 4.5:1, which its color-contrast finds, so both are read: together
// they find what is short of AAA, which a neutral text is held to: 7:1, and 4.5:1 for a large one (24px, or 18.7px bold)
const rules = ["color-contrast", "color-contrast-enhanced"];

// opened under Increase Contrast, so the example starts no contrast-change transition
async function shortOf7(browser: Browser, example: Example, planted = ""): Promise<TextAudit> {
  const page = await setPage(browser, example.sheet, { systemDark: false, moreContrast: true });
  if (planted !== "") {
    await page.addStyleTag({ content: planted });
  }
  const { found, unread } = await auditTexts(page, example, [{ name: "page", markup: framed(example) }], rules);
  await page.context().close();
  return {
    found: found.filter(
      ({ finding: { rule, colors } }) =>
        rule !== "color-contrast-enhanced" || colors === undefined || !(hue(colors.fg) || hue(colors.bg)),
    ),
    unread,
  };
}

test("a neutral text short of AAA's contrast under Increase Contrast is found, under 4.5:1 and in its ground's own color too, and a hue's is not", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const example = examples.find((each) => exampleName(each) === "accordion/accordion");
  if (example === undefined) {
    throw new Error("no example accordion/accordion: name another of neutral text on white");
  }
  for (const [color, want] of [
    ["#666", "color-contrast-enhanced "],
    ["#999", "color-contrast "],
    ["#fff", "color-contrast (undecided: equalRatio) "],
    ["#0066cc", ""],
  ] as const) {
    const { found } = await shortOf7(browser, example, `.cui-accordion-title,.cui-accordion-item *{color:${color}}`);
    const lines = found.map(({ finding }) => findingLine(finding));
    expect(lines.length > 0, `${color} on white is found: ${lines.join("\n")}`).toBe(want !== "");
    expect(lines.filter((line) => !line.startsWith(want))).toEqual([]);
  }
});

for (const example of examples) {
  test(`${exampleName(example)}: its neutral text stands AAA's contrast under Increase Contrast, at a desktop's width and a phone's, with what is closed opened too`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const { found, unread } = await shortOf7(browser, example);
    expect(undecidedVerdict(exampleName(example), found)).toEqual([]);
    expect(unread).toEqual([]);
  });
}

test("the console follows the system's appearance, the site set stays light, and a class sets either", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const [lightGround, darkGround] = ["rgb(255, 255, 255)", "rgb(0, 0, 0)"];
  for (const { what, set, rootClass, systemDark, want } of [
    { what: "the console, the system dark: dark", set: "console", rootClass: "", systemDark: true, want: darkGround },
    {
      what: "the console, the system light: light",
      set: "console",
      rootClass: "",
      systemDark: false,
      want: lightGround,
    },
    {
      what: "the console with cui-light, the system dark: light",
      set: "console",
      rootClass: "cui-light",
      systemDark: true,
      want: lightGround,
    },
    {
      what: "the console with the site set's cui-dark, the system light: light, as the console follows the system",
      set: "console",
      rootClass: "cui-dark",
      systemDark: false,
      want: lightGround,
    },
    { what: "the site set, the system dark: light", set: "site", rootClass: "", systemDark: true, want: lightGround },
    {
      what: "the site set with cui-dark, the system light: dark",
      set: "site",
      rootClass: "cui-dark",
      systemDark: false,
      want: darkGround,
    },
  ] as const) {
    const page = await openDocument(browser, sweepDocument(readShipped(set), "<i></i>"), desktop, {
      systemDark,
      moreContrast: false,
    });
    await page.evaluate((c) => {
      if (c !== "") {
        document.documentElement.classList.add(c);
      }
    }, rootClass);
    expect(await one(page, "body", "background-color"), what).toBe(want);
    await page.context().close();
  }
});
