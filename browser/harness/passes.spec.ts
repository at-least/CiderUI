import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "./document.ts";
import { exampleName } from "./letoff.ts";
import { playwrightDriver } from "./page.ts";
import { readExamples } from "./parts.ts";
import { confirmScript, eachPass, openEverything, openedParts, passName } from "./passes.ts";

test("a box is kept checked where it shows words or a control at a width, one that fades them in too, its label marked with them, and any other is left as it was", async ({
  browser,
}) => {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>
    .shown, .narrow { display: none }
    :checked + label + .shown { display: block }
    @media (width < 834px) { :checked + label + .shown + .narrow { display: block } }
    #mark { visibility: hidden }
    :checked ~ #mark { visibility: visible }
    #lit { opacity: 0; transition: opacity 0.24s }
    :checked ~ #lit { opacity: 1 }
  </style>
  <div><input type="checkbox" id="words"><label for="words" id="words-label">A</label><p class="shown" id="wide">Words</p><p class="narrow" id="narrow">More</p></div>
  <div><input type="checkbox" id="control"><label for="control" id="control-label">B</label><p class="shown" id="wordless"><button aria-label="Close"></button></p></div>
  <div><input type="checkbox" id="off" disabled><label for="off">C</label><p class="shown">Words</p></div>
  <div><input type="checkbox" id="empty"><label for="empty">D</label><i id="mark"></i></div>
  <div><input type="checkbox" id="faded"><label for="faded" id="faded-label">F</label><p id="lit">Words</p></div>
  <div><input type="radio" id="radio"><label for="radio">E</label><p class="shown">Words</p></div>`);
  const read: Record<string, { checked: string[]; opened: string[] }> = {};
  await eachPass(playwrightDriver(page), [1200, 390], async (pass) => {
    read[passName(pass)] = await page.evaluate((parts) => {
      const ids = (selector: string): string[] => [...document.querySelectorAll(selector)].map(({ id }) => id);
      return { checked: ids("input:checked"), opened: ids(parts) };
    }, openedParts);
  });
  await page.close();
  const closed = { checked: [], opened: [] };
  const checked = ["words", "control", "faded"];
  expect(read).toEqual({
    "1200px as the page comes": closed,
    "390px as the page comes": closed,
    "1200px with everything opened": {
      checked,
      opened: ["words-label", "wide", "control-label", "wordless", "faded-label", "lit"],
    },
    "390px with everything opened": {
      checked,
      opened: ["words-label", "wide", "narrow", "control-label", "wordless", "faded-label", "lit"],
    },
  });
});

test("a box that shows its words at a desktop's width alone has no opened pass at a phone's, where it opens nothing", async ({
  browser,
}) => {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>
    .shown { display: none }
    @media (width >= 834px) { :checked + label + .shown { display: block } }
  </style>
  <input type="checkbox" id="box"><label for="box">A</label><p class="shown">Words</p>`);
  const read: string[] = [];
  await eachPass(playwrightDriver(page), [1200, 390], async (pass) => {
    read.push(passName(pass));
    if (pass.opened) {
      expect(await page.locator(openedParts).count(), passName(pass)).toBeGreaterThan(0);
    }
  });
  await page.close();
  expect(read).toEqual(["1200px as the page comes", "390px as the page comes", "1200px with everything opened"]);
});

test("the confirm dialog is opened as the kit's script fills it for the page's first element that asks, with the page beside it still read, and closed by nothing", async ({
  browser,
}) => {
  const confirm = readExamples().find((one) => exampleName(one) === "console-dialog/confirm");
  const page = await browser.newPage();
  await page.setContent(sweepDocument(readShipped("console"), confirm?.markup ?? ""));
  const drawn: Record<string, unknown> = {};
  await eachPass(playwrightDriver(page), [1200, 390], async (pass) => {
    const action = page.locator("[value=ok]");
    drawn[passName(pass)] = {
      shown: await action.isVisible(),
      says: (await page.locator("dialog").innerText()).split(/\s*\n\s*/),
      color: await action.getAttribute("data-color"),
      modal: await page.locator("dialog:modal").count(),
    };
  });
  await page.close();
  const closed = { shown: false, says: ["Cancel"], color: null, modal: 0 };
  const opened = {
    shown: true,
    says: ["Delete job 12?", "Its runs go too.", "Cancel", "Delete"],
    color: "error",
    modal: 0,
  };
  expect(drawn).toEqual({
    "1200px as the page comes": closed,
    "390px as the page comes": closed,
    "1200px with everything opened": opened,
    "390px with everything opened": opened,
  });
});

test("a page with two confirm dialogs is refused as one, and neither is opened", async ({ browser }) => {
  const page = await browser.newPage();
  const dialog = `<dialog data-confirm-dialog><h2 class="cui-console-dialog-title"></h2><p></p><button value="ok" hidden></button></dialog>`;
  await page.setContent(`${dialog}${dialog}<button hx-confirm="Go?" data-confirm-action="Go">Go</button>`);
  await expect(page.evaluate(openEverything, confirmScript)).rejects.toThrow(
    "2 confirm dialogs on one page, whose script opens the first alone (decision 135): write one, by ConsolePage(confirmDialog:)",
  );
  expect(await page.locator("dialog[open]").count()).toBe(0);
  await page.close();
});

test("a confirm dialog that nothing asks through, or that the script does not open, is an error", async ({
  browser,
}) => {
  const page = await browser.newPage();
  const dialog = `<dialog data-confirm-dialog><button value="ok" hidden></button></dialog>`;
  await page.setContent(dialog);
  await expect(page.evaluate(openEverything, "")).rejects.toThrow("a confirm dialog that nothing asks through");
  await page.setContent(`${dialog}<button hx-confirm="Go?" data-confirm-action="Go">Go</button>`);
  await expect(page.evaluate(openEverything, "")).rejects.toThrow("did not open the confirm dialog");
  await page.close();
});
