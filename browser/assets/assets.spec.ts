import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { openDocument } from "../harness/page.ts";
import { defaultHeight } from "../harness/plan.ts";
import { sweepSheet } from "../harness/sheets.ts";
import { one } from "../harness/sweep.ts";

const desktop = { width: 1200, height: defaultHeight, touch: false, forcedColors: false, reducedMotion: false };

test("a site's sheet ships every class of the type and every part, and its own sheet's utilities win over a part at the kit's breakpoints", async ({
  browser,
}) => {
  const page = await openDocument(
    browser,
    sweepDocument(
      readShipped("site"),
      `<h1 id="headline" class="cui-headline">a</h1><a id="plain" class="cui-pill-button">a</a><a id="own" class="cui-pill-button px-8">a</a><a id="fixed" class="cui-pill-button md:px-8">a</a>`,
    ),
    desktop,
  );
  await page.addStyleTag({ content: sweepSheet("padding") });
  expect(await one(page, "#headline", "font-size"), "every class of the type ships: cui-headline").toBe("48px");
  expect(await one(page, "#plain", "padding-left"), "a part ships: cui-pill-button").toBe("15px");
  expect(await one(page, "#own", "padding-left"), "a utility of the second stylesheet beats a part").toBe("32px");
  expect(await one(page, "#fixed", "padding-left"), "a breakpoint of the second stylesheet is the kit's").toBe("32px");
  await page.setViewportSize({ width: 734, height: defaultHeight });
  expect(await one(page, "#fixed", "padding-left"), "and steps at the kit's width").toBe("15px");
  await page.context().close();
});

test("a console sheet ships its parts and their own type", async ({ browser }) => {
  const page = await openDocument(
    browser,
    sweepDocument(
      readShipped("console"),
      `<h2 id="h" class="cui-console-h2">a</h2><a id="btn" class="cui-console-button">a</a>`,
    ),
    desktop,
  );
  expect(await one(page, "#h", "font-size"), "a part's own type ships: cui-console-h2").toBe("26px");
  expect(await one(page, "#btn", "display"), "a part ships: cui-console-button").not.toBe("inline");
  await page.context().close();
});
