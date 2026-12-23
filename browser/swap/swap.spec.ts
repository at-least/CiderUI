// decision 124: a reply that swaps a table's rows beside a line of words, in the bytes of ConsoleTable's bodySwap, under
// real htmx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { root } from "../harness/parts.ts";

const origin = "http://ciderui.test";
// each body polls an address of its own, so a request names the body that sent it
const body = (job: string, polls: string, swap: string): string =>
  `<tbody id="jobs" hx-get="${polls}" hx-trigger="every 100ms"${swap}><tr><td>${job}</td></tr></tbody>`;
const files: Readonly<Record<string, string>> = {
  "/": sweepDocument(
    readShipped("console"),
    `<div class="cui-console-page"><button hx-post="/run" hx-target="#result">Run</button><div id="result"></div><table class="cui-console-table" data-stack=""><thead><tr><th scope="col">Job</th></tr></thead>${body("Backup", "/polled-before", "")}</table></div><script src="/htmx.js"></script>`,
  ),
  "/htmx.js": readFileSync(join(root, "node_modules", "htmx.org", "dist", "htmx.min.js"), "utf8"),
  "/run": `<p>1 job queued.</p><table>${body("Report", "/polled-after", ' hx-swap-oob="true"')}</table>`,
  "/polled-before": "<tr><td>Backup</td></tr>",
  "/polled-after": "<tr><td>Report, polled</td></tr>",
};

test("a table's rows are swapped by a reply that holds a line of words too, and its body goes on polling", async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.route(`${origin}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const reply = files[path];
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
  await expect(page.locator("#result")).toHaveText("1 job queued.");
  await expect(page.locator(".cui-console-table > #jobs")).toHaveText("Report, polled");
  // htmx takes the body out of the reply's table and leaves that table, empty, where the reply goes
  await expect(page.locator("#result tr")).toHaveCount(0);
  await context.close();
});
