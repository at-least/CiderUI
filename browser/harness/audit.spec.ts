import { expect, test } from "@playwright/test";
import { auditTexts } from "./audit.ts";
import { readShipped, sweepDocument } from "./document.ts";
import { exampleName } from "./letoff.ts";
import { framed, readExamples } from "./parts.ts";

test("a faint text of one character that the kit's script writes into the confirm dialog is decided", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "the rules layout answers: one engine reads every example once");
  const confirm = readExamples().find((one) => exampleName(one) === "console-dialog/confirm");
  if (confirm === undefined) {
    throw new Error("no example console-dialog/confirm: name another whose dialog the kit's script fills");
  }
  const markup = confirm.markup.replace(/data-confirm-action="[^"]*"/, 'data-confirm-action="刪"');
  expect(markup, "the example's data-confirm-action is replaced").toContain('data-confirm-action="刪"');
  const example = { ...confirm, markup };
  const page = await browser.newPage();
  const faint = ".cui-console-button[value=ok][data-color=error]{color:#f99}";
  await page.setContent(sweepDocument(readShipped("console") + faint, ""));
  const { found, unread } = await auditTexts(
    page,
    example,
    [{ name: "page", markup: framed(example) }],
    ["color-contrast"],
  );
  await page.close();
  expect(unread).toEqual([]);
  expect(found.map(({ at }) => at)).toEqual([
    "page at 1200px with everything opened",
    "page at 390px with everything opened",
  ]);
  expect(found.map(({ finding }) => finding.undecided ?? "decided")).toEqual(["decided", "decided"]);
});
