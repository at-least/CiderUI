// a file of its own: Playwright's context has no Reduce Transparency option and the harness refuses the DevTools
// protocol, so the browser is launched with Chromium's setting, and a launch option holds a worker
import { expect, type Page, test } from "@playwright/test";
import { exampleName } from "../harness/letoff.ts";
import { chromiumArgs, playwrightDriver } from "../harness/page.ts";
import { type Sheet, sheets } from "../harness/parts.ts";
import { eachPass, passName, sweepWidths } from "../harness/passes.ts";
import { chromiumAlone, colorOf, examples, setPage, show } from "./settings.ts";

// a tint or a dim under this alpha colors what is behind on purpose, and a mark too small to hold text is no ground; a
// field's near-white ground, the bar's translucent white's color, is allowed on a field's own box alone
function throughGround({ field }: { field: string }): string[] {
  const tint = 0.5;
  const mark = 24;
  const fieldOn = ".cui-text-field-input, .cui-option-group-label";
  return [...document.body.querySelectorAll("*")].flatMap((e) =>
    [null, "::before", "::after"].flatMap((pseudo) => {
      const cs = getComputedStyle(e, pseudo);
      const name = `${[e.tagName.toLowerCase(), ...e.classList].join(".")}${pseudo ?? ""}`;
      const alpha = Number(
        /, ([\d.]+)\)$/.exec(cs.backgroundColor)?.[1] ?? /\/ ([\d.]+)\)$/.exec(cs.backgroundColor)?.[1] ?? 1,
      );
      return [
        ...(cs.backdropFilter !== "none" ? [`${name} blurs`] : []),
        ...(alpha > tint &&
        alpha < 1 &&
        e.getBoundingClientRect().height >= mark &&
        !(pseudo === null && e.matches(fieldOn) && cs.backgroundColor === field)
          ? [`${name} on ${cs.backgroundColor}`]
          : []),
      ];
    }),
  );
}

// one --blink-settings is read, the last: headless Playwright passes its mouse's hover and pointer in one, so they are
// passed again with the setting
test.use({
  launchOptions: {
    args: [
      ...chromiumArgs,
      "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4,prefersReducedTransparency=true",
    ],
  },
});

// a Chromium switch: WebKit refuses it at launch, so the file skips the other engines before a browser starts
test.skip(({ browserName }) => browserName !== "chromium", chromiumAlone);

// the control: a sweep that finds nothing passes every example
test("what blurs or shows through is found and named by its tag and classes, an <svg> too", async ({ browser }) => {
  const page = await setPage(browser, "site");
  await page.evaluate(() => {
    document.body.innerHTML = `<svg class="a b" style="backdrop-filter: blur(1px)"></svg><p style="background-color: rgb(0 0 0 / 0.8); height: 24px"></p>`;
  });
  const found = await page.evaluate(throughGround, { field: "" });
  await page.context().close();
  expect(found).toEqual(["svg.a.b blurs", "p on rgba(0, 0, 0, 0.8)"]);
});

// each example drawn by the sheet as it comes and opened, at a desktop's width and a phone's
async function shownThrough(page: Page, sheet: Sheet, only?: string): Promise<{ found: string[]; read: number }> {
  const field = await colorOf(page, "var(--cui-c-field)");
  const found: string[] = [];
  let read = 0;
  for (const example of examples.filter(
    (one) => one.sheet === sheet && (only ?? exampleName(one)) === exampleName(one),
  )) {
    await show(page, example);
    read += 1;
    await eachPass(playwrightDriver(page), sweepWidths, async (pass) => {
      found.push(
        ...(await page.evaluate(throughGround, { field })).map(
          (line) => `${exampleName(example)} at ${passName(pass)}: ${line}`,
        ),
      );
    });
  }
  return { found, read };
}

test("a translucent dialog is found once it is opened", async ({ browser }) => {
  const page = await setPage(browser, "console");
  await page.addStyleTag({ content: ".cui-console-dialog[open]{background-color:rgb(255 255 255 / 0.8)}" });
  const { found } = await shownThrough(page, "console", "console-dialog/dialog");
  await page.context().close();
  expect(found).toEqual(
    ["1200px", "390px"].map(
      (width) =>
        `console-dialog/dialog at ${width} with everything opened: dialog.cui-console-dialog on rgba(255, 255, 255, 0.8)`,
    ),
  );
});

for (const sheet of sheets) {
  test(`nothing shows through any ${sheet} example, as it comes or opened`, async ({ browser }) => {
    const page = await setPage(browser, sheet);
    expect(
      await page.evaluate(() => matchMedia("(prefers-reduced-transparency: reduce)").matches),
      "Chromium's launch setting puts Reduce Transparency on",
    ).toBe(true);
    // the switch repeats Playwright's mouse: a later Playwright that emulates the pointer otherwise fails here
    expect(
      await page.evaluate(() => matchMedia("(pointer: fine)").matches),
      "the switch keeps Playwright's fine pointer",
    ).toBe(true);
    const { found, read } = await shownThrough(page, sheet);
    await page.context().close();
    expect(read, `every ${sheet} example read`).toBeGreaterThan(0);
    test.info().annotations.push({ type: "read", description: String(read) });
    expect(found).toEqual([]);
  });
}
