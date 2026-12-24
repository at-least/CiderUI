import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { openDocument } from "../harness/page.ts";
import { defaultHeight } from "../harness/plan.ts";
import { sweepSheet } from "../harness/sheets.ts";
import { one } from "../harness/sweep.ts";

const desktop = { width: 1200, height: defaultHeight, touch: false, forcedColors: false, reducedMotion: false };

test("a second stylesheet's utilities win over a part's, at the kit's breakpoints", async ({ browser }) => {
  const page = await openDocument(
    browser,
    sweepDocument(
      readShipped("site"),
      `<h1 id="headline" class="cui-headline">a</h1><a id="plain" class="cui-pill-button">a</a><a id="own" class="cui-pill-button px-8">a</a><a id="fixed" class="cui-pill-button md:px-8">a</a>`,
    ),
    desktop,
  );
  await page.addStyleTag({ content: sweepSheet("padding") });
  expect(await one(page, "#headline", "font-size"), "the control: the kit's sheet draws its type").toBe("48px");
  expect(await one(page, "#plain", "padding-left"), "the control: the kit's sheet draws its part").toBe("15px");
  expect(await one(page, "#own", "padding-left"), "a utility of the second stylesheet beats a part").toBe("32px");
  expect(await one(page, "#fixed", "padding-left"), "a breakpoint of the second stylesheet is the kit's").toBe("32px");
  await page.setViewportSize({ width: 734, height: defaultHeight });
  expect(await one(page, "#fixed", "padding-left"), "and steps at the kit's width").toBe("15px");
  await page.context().close();
});
