// decision 64
import { AxeBuilder } from "@axe-core/playwright";
import type { Browser } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { readExamples } from "../harness/parts.ts";

const rules = ["button-name", "link-name", "aria-valid-attr-value"];

const chromiumAlone = "the rules a DOM answers: one engine reads every example once";

// no kit sheet and everything opened: axe passes over what is hidden, and the kit hides a control until it is opened or
// at a width (the global nav's close button); a popover shown as manual closes no other; a details' name dropped, so
// its group opens whole
async function found(browser: Browser, markup: string): Promise<string[]> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.setContent(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>audit</title></head><body>${markup}</body></html>`,
    );
    await page.evaluate(() => {
      for (const shown of document.querySelectorAll<HTMLElement>("[popover]")) {
        shown.popover = "manual";
        shown.showPopover();
      }
      for (const dialog of document.querySelectorAll("dialog")) {
        if (!dialog.open) {
          dialog.show();
        }
      }
      for (const details of document.querySelectorAll("details")) {
        details.removeAttribute("name");
        details.open = true;
      }
    });
    const { violations } = await new AxeBuilder({ page }).withRules(rules).analyze();
    return violations.flatMap((violation) =>
      violation.nodes.map(
        (node) => `${violation.id} ${node.target.join(" ")}: ${(node.failureSummary ?? "").replaceAll(/\s+/g, " ")}`,
      ),
    );
  } finally {
    await context.close();
  }
}

test("axe finds a nameless button in every closed popover, dialog and details", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const hidden = [
    `<div popover id="one"><button type="button"></button></div><div popover id="two"><button type="button"></button></div>`,
    `<dialog id="three"><button type="button"></button></dialog><dialog id="four"><button type="button"></button></dialog>`,
    `<details name="g" id="five"><summary>a</summary><button type="button"></button></details>`,
    `<details name="g" id="six"><summary>b</summary><button type="button"></button></details>`,
  ].join("");
  const targets = (await found(browser, hidden)).map((line) => /^button-name (#\w+)\b/.exec(line)?.[1]);
  expect(targets.toSorted()).toEqual(["#five", "#four", "#one", "#six", "#three", "#two"]);
});

// the control: an audit that reads no page answers every page with nothing found
test("axe finds a button with no name", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  expect((await found(browser, `<button type="button"></button>`)).join(" | ")).toMatch(/^button-name button: /);
});

for (const example of readExamples()) {
  test(`${example.part}/${example.id}: its buttons and links have names and its ARIA values are valid`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    expect(await found(browser, example.markup)).toEqual([]);
  });
}
