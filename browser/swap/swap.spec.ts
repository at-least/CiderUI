// decision 124: a reply that swaps a table's rows beside a line of words, under real htmx: reply.html, which the acceptance
// test theReplyTheBrowsersSwapIsTheKits holds to the bytes of ConsoleTable's bodySwap
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { root } from "../harness/parts.ts";

const origin = "http://ciderui.test";
// the page's body polls an address of its own, so a request names the body that sent it
const files: Readonly<Record<string, string>> = {
  "/htmx.js": readFileSync(join(root, "node_modules", "htmx.org", "dist", "htmx.min.js"), "utf8"),
  "/run": readFileSync(join(import.meta.dirname, "reply.html"), "utf8"),
  "/polled-before": "<tr><td>Backup</td></tr>",
  "/polled-after": "<tr><td>Report, polled</td></tr>",
};

const pageOf = (allowNestedOobSwaps: boolean): string =>
  sweepDocument(
    readShipped("console"),
    `<meta name="htmx-config" content='{"allowNestedOobSwaps": ${String(allowNestedOobSwaps)}}'><div class="cui-console-page"><button hx-post="/run" hx-target="#result">Run</button><div id="result"></div><table class="cui-console-table" data-stack=""><thead><tr><th scope="col">Job</th></tr></thead><tbody id="jobs" hx-get="/polled-before" hx-trigger="every 100ms"><tr><td>Backup</td></tr></tbody></table></div><script src="/htmx.js"></script>`,
  );

for (const allowNestedOobSwaps of [true, false]) {
  test(`a table's rows are swapped by a reply that holds a line of words too, its body polls on and the line alone is left, with allowNestedOobSwaps ${String(allowNestedOobSwaps)}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await context.route(`${origin}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname;
      const reply = path === "/" ? pageOf(allowNestedOobSwaps) : files[path];
      await (reply === undefined
        ? route.fulfill({ status: 404, body: "" })
        : route.fulfill({
            status: 200,
            contentType: path.endsWith(".js") ? "text/javascript" : "text/html",
            body: reply,
          }));
    });
    const page = await context.newPage();
    await page.goto(`${origin}/`);
    await page.waitForFunction(() => "htmx" in window);
    await expect(page.locator("#jobs")).toHaveText("Backup");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.locator(".cui-console-table > #jobs")).toHaveText("Report, polled");
    expect((await page.locator("#result").innerHTML()).trim()).toBe("<p>1 job queued.</p>");
    await context.close();
  });
}
