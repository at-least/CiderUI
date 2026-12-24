// decision 135: the kit's confirm script, between a confirming button and the page's confirm dialog, under real htmx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, expect, type Locator, type Page, type Request, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { readExamples, root } from "../harness/parts.ts";

const origin = "http://ciderui.test";
const example = readExamples().find(({ part, id }) => part === "console-dialog" && id === "confirm");
if (example === undefined) {
  throw new Error("no console-dialog example confirm: swift run examples writes it (ConsoleExamples.swift)");
}
// a request no confirm asks about, sent after the dialog closed: a request the dialog sent would come before it; and an
// element that asks with no data of the kit's, which the script leaves to the browser's own confirm
const after = `<button id="after" hx-post="/after">After</button><button id="bare" hx-post="/bare" hx-confirm="Bare?">Bare</button>`;
// each id of the dialog and of what is in it, on an element of the page's own before the dialog, as an id made at run
// time may come to the same text
const dialogMarkup = example.markup.slice(example.markup.indexOf("<dialog"));
const sameIDs = [...dialogMarkup.matchAll(/ id="([^"]+)"/g)].map(([, id = ""]) => id);
const ownElements = sameIDs.map((id) => `<div id="${id}">Own ${id}</div>`).join("");

function pageOf(content: string): string {
  return sweepDocument(
    readShipped("console"),
    `<div class="cui-console-page">${content}</div><script src="/htmx.js"></script><script src="/console-confirm.js" defer></script>`,
  );
}

const files: Readonly<Record<string, string>> = {
  "/": pageOf(`${example.markup}${after}`),
  "/same-ids": pageOf(`${ownElements}${example.markup}`),
  "/htmx.js": readFileSync(join(root, "node_modules", "htmx.org", "dist", "htmx.min.js"), "utf8"),
  "/console-confirm.js": readFileSync(join(root, "dist", "console-confirm.js"), "utf8"),
};

async function open(browser: Browser, at = "/"): Promise<{ page: Page; posts: string[]; ownConfirms: string[] }> {
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const posts: string[] = [];
  await context.route(`${origin}/**`, async (route) => {
    const request: Request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST") {
      posts.push(path);
      await route.fulfill({ status: 200, contentType: "text/html", body: "" });
      return;
    }
    const body = files[path];
    if (body === undefined) {
      await route.fulfill({ status: 404, body: "" });
      return;
    }
    await route.fulfill({ status: 200, contentType: path.endsWith(".js") ? "text/javascript" : "text/html", body });
  });
  // the browser's own confirm is what htmx asks through without the kit's script: dismissed, it fails ask()
  const page = await context.newPage();
  const ownConfirms: string[] = [];
  page.on("dialog", (dialog) => {
    ownConfirms.push(dialog.message());
    void dialog.dismiss();
  });
  await page.goto(`${origin}${at}`);
  await page.waitForFunction(() => "htmx" in window);
  return { page, posts, ownConfirms };
}

async function ask(page: Page, name = "Delete job 12"): Promise<Locator> {
  await page.getByRole("button", { name }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog, "the kit's dialog asks, not the browser's own confirm").toBeVisible();
  return dialog;
}

test("the kit's script fills the confirm dialog from the asking button and sends its request on the action", async ({
  browser,
}) => {
  const { page, posts } = await open(browser);
  const dialog = await ask(page);
  await expect(dialog.getByRole("heading")).toHaveText("Delete job 12?");
  await expect(dialog).toHaveAccessibleName("Delete job 12?");
  await expect(dialog.getByText("Its runs go too.")).toBeVisible();
  const action = dialog.getByRole("button", { name: "Delete", exact: true });
  await expect(action).toHaveAttribute("data-color", "error");
  expect(posts, "nothing is sent while the dialog asks").toEqual([]);
  await action.click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => posts).toEqual(["/jobs/12/delete"]);
  await page.context().close();
});

test("a page's own elements of the dialog's ids leave the question to the dialog, and its request is sent", async ({
  browser,
}) => {
  expect(sameIDs, "the ids the kit writes in its confirm dialog").toHaveLength(3);
  const { page, posts } = await open(browser, "/same-ids");
  const dialog = await ask(page);
  await expect(dialog.getByRole("heading")).toHaveText("Delete job 12?");
  await expect(dialog.locator("p")).toHaveText("Its runs go too.");
  await expect(dialog, "aria-labelledby goes by id, to the first element that has it").toHaveAccessibleName(
    "Own cui-console-confirm-title",
  );
  await expect(dialog, "aria-describedby goes by id too").toHaveAccessibleDescription("Own cui-console-confirm-body");
  for (const id of sameIDs) {
    await expect(page.locator(`div[id="${id}"]`).first(), "the page's own element is left as it was").toHaveText(
      `Own ${id}`,
    );
  }
  expect(posts, "nothing is sent while the dialog asks").toEqual([]);
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect.poll(() => posts).toEqual(["/jobs/12/delete"]);
  await page.context().close();
});

test("a confirm with no detail and no color clears what the last one left in the dialog", async ({ browser }) => {
  const { page, posts } = await open(browser);
  const dialog = await ask(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await ask(page, "Run job 12");
  await expect(dialog.getByRole("heading")).toHaveText("Run job 12 now?");
  await expect(dialog.locator("p")).toBeHidden();
  const action = dialog.getByRole("button", { name: "Run", exact: true });
  await expect(action).not.toHaveAttribute("data-color");
  await action.click();
  await expect.poll(() => posts).toEqual(["/jobs/12/run"]);
  await page.context().close();
});

test("a form that asks sends its request once its dialog's action is chosen", async ({ browser }) => {
  const { page, posts } = await open(browser);
  const dialog = await ask(page, "Archive job 12");
  await expect(dialog.getByRole("heading")).toHaveText("Archive job 12?");
  expect(posts).toEqual([]);
  await dialog.getByRole("button", { name: "Archive", exact: true }).click();
  await expect.poll(() => posts).toEqual(["/jobs/12/archive"]);
  await page.context().close();
});

test("an element that asks with none of the kit's data is left to the browser's own confirm", async ({ browser }) => {
  const { page, ownConfirms } = await open(browser);
  await page.locator("#bare").click();
  await expect.poll(() => ownConfirms).toEqual(["Bare?"]);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.context().close();
});

test("the confirm dialog's cancel sends nothing", async ({ browser }) => {
  const { page, posts } = await open(browser);
  const dialog = await ask(page);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await page.locator("#after").click();
  await expect.poll(() => posts).toEqual(["/after"]);
  await page.context().close();
});

test("Escape closes the confirm dialog and sends nothing", async ({ browser }) => {
  const { page, posts } = await open(browser);
  const dialog = await ask(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.locator("#after").click();
  await expect.poll(() => posts).toEqual(["/after"]);
  await page.context().close();
});
