// every example on every surface, not listed cases: six times a site built on ciderui found a failing pair the cases
// had not listed (decision 64)
import { type Browser, expect, test } from "@playwright/test";
import { auditTexts, type TextAudit } from "../harness/audit.ts";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { exampleName, refuseUnknownExamples } from "../harness/letoff.ts";
import { openDocument } from "../harness/page.ts";
import { type Example, on, readSweptExamples, surfaces } from "../harness/parts.ts";
import { defaultHeight } from "../harness/plan.ts";
import { findingLine, undecidable, undecidedVerdict } from "../harness/undecided.ts";

const chromiumAlone = "the rules layout answers: one engine reads every example once";

const examples = readSweptExamples();
refuseUnknownExamples(undecidable, examples);

// `planted` is a control's: a rule over the shipped sheet's
async function contrastOf(browser: Browser, example: Example, planted = ""): Promise<TextAudit> {
  const page = await openDocument(browser, sweepDocument(readShipped(example.sheet) + planted, ""), {
    width: 1200,
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
  const audited = await auditTexts(
    page,
    example,
    surfaces[example.set].map((surface) => ({ name: surface.name, markup: on(surface, example) })),
    ["color-contrast", "link-in-text-block"],
  );
  await page.context().close();
  return audited;
}

test("a text too faint is found on the surface and in the pass that draw it so, one in its ground's own color, of a mark alone, in a closed dialog on a card, in the phone's menu or in a closed footer section too, and one not drawn is said to be unread", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  for (const { example: name, planted, found, unread } of [
    {
      example: "console-description-list/dl",
      planted: ".cui-console-description-list dt{color:var(--cui-c-console-card)}",
      found: ["on the card at 1200px as the page comes: color-contrast (undecided: equalRatio) "],
    },
    {
      example: "console-table/stack",
      planted:
        ".cui-console-table td{color:color-mix(in srgb,var(--cui-c-console-neutral-label-primary) 20%,transparent)}",
      found: ["on the page at 1200px as the page comes: color-contrast tr:nth-child(1) > td["],
    },
    {
      example: "console-dialog/dialog",
      planted:
        ".cui-console-dialog[open] .cui-console-dialog-title{color:var(--cui-c-console-neutral-background-primary)}",
      found: ["on the card at 390px with everything opened: color-contrast (undecided: equalRatio) "],
    },
    {
      example: "console-dialog/confirm",
      planted: ".cui-console-button[value=ok][data-color=error]{color:var(--cui-c-console-error-accent-primary)}",
      found: ["on the page at 1200px with everything opened: color-contrast "],
    },
    {
      example: "global-nav/globalnav",
      planted: ".cui-global-nav-list:popover-open .cui-global-nav-link{color:#ddd}",
      found: ['on the page at 390px with everything opened: color-contrast a[href$="support"]: '],
    },
    {
      example: "directory/directory",
      planted: "@media (width < 834px){.cui-global-footer-list a{color:#ccc!important}}",
      found: ["on the page at 390px with everything opened: color-contrast "],
    },
    {
      example: "directory/directory",
      planted: ".cui-global-footer-toggle:checked + .cui-global-footer-title label{color:#ddd!important}",
      found: ["on the page at 390px with everything opened: color-contrast "],
    },
    {
      example: "console-field/fields",
      planted: ".cui-console-field-input::placeholder{color:#eee}",
      found: ["on the page at 1200px as the page comes: color-contrast "],
    },
    {
      example: "console-field/fields",
      planted: "@media (width < 834px){.cui-console-field-input::placeholder{color:#eee}}",
      found: ["on the page at 390px as the page comes: color-contrast "],
    },
    {
      // the empty plot's <svg>, which draws nothing, given a ground that covers the words behind it
      example: "console-chart/empty",
      planted: ".cui-console-chart-svg{background:#fff}",
      found: ["on the page at 1200px as the page comes: color-contrast (undecided: "],
    },
    {
      example: "console-chart/empty",
      planted: "@media (width < 834px){.cui-console-chart-svg{background:#fff}}",
      found: ["on the page at 390px as the page comes: color-contrast (undecided: "],
    },
    {
      example: "pill-button/default",
      planted: ".cui-pill-button{font-size:0;padding:20px}",
      found: [],
      unread: "on the page at 1200px as the page comes: axe answered nothing for a.cui-pill-button",
    },
    {
      example: "text-field/field",
      planted: "body{visibility:hidden}",
      found: [],
      unread: "on the page: axe answered for none of the example's ",
    },
    {
      example: "pill-button/default",
      planted: "body{visibility:hidden}",
      found: [],
      unread: "on the page: axe answered for none of the example's ",
    },
  ]) {
    const example = examples.find((one) => exampleName(one) === name);
    if (example === undefined) {
      throw new Error(`no example ${name}: name another that ${planted} draws faint`);
    }
    const read = await contrastOf(browser, example, planted);
    const lines = read.found.map(({ at, finding }) => `on the ${at}: ${findingLine(finding)}`).join("\n");
    for (const want of found) {
      expect(lines, `${name} under ${planted}`).toContain(want);
    }
    if (unread !== undefined) {
      expect(read.unread.join("\n"), `${name} under ${planted}`).toContain(unread);
    }
  }
});

for (const example of examples) {
  test(`${exampleName(example)}: its text stands its contrast and its links stand out on each surface of its set, at a desktop's width and a phone's, with what is closed opened too`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const { found, unread } = await contrastOf(browser, example);
    expect(undecidedVerdict(exampleName(example), found)).toEqual([]);
    expect(unread).toEqual([]);
  });
}
