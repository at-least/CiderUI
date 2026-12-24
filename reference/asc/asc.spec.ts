import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { isObject } from "../records.ts";
import { pageCall, recordOf, verify } from "./asc.ts";
import type { Spec } from "./pages.ts";

test.skip(({ browserName }) => browserName !== "chromium", "App Store Connect is read in Chrome");

const path = "/teams/<team>/apps/<app>/testflight/ios";
// ids whose digits run six long, as an id's mask must not take a part of the other's, one with letters of each case
const address =
  "https://appstoreconnect.apple.com/teams/111111AB-2222-3333-4444-5555555555ab/apps/1234567/testflight/ios";

// a page of our own at App Store Connect's address, answered here: nothing leaves the browser
async function open(page: Page, brand = "Google Chrome"): Promise<void> {
  await page.setViewportSize({ width: 1920, height: 907 });
  await page.route("**/*", async (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><style>
        :root { --tb-color-bg: rgb(1, 2, 3); --tb-space-0: 4px }
        body { margin: 0 }
        h1 { font-size: 24px; width: 120px; height: 29.5px; margin: 0 }
      </style><h1 class="title" hidden>no</h1><h1 class="title">Title</h1>`,
    }),
  );
  // Playwright's Chromium names no Google Chrome, which a record's browser is
  await page.addInitScript((name) => {
    const read = { platform: "Linux", fullVersionList: [{ brand: name, version: "158.0.8127.88" }] };
    Object.defineProperty(navigator, "userAgentData", {
      value: { getHighEntropyValues: async () => await Promise.resolve(read) },
    });
  }, brand);
  await page.goto(address);
}

test("what the page hands back of a spec's probes is a result as it is, its path's ids masked", async ({ page }) => {
  await open(page);
  const spec: Spec = {
    path,
    width: 1920,
    probes: [{ name: "title", select: "h1", props: ["font-size"], box: true }],
  };
  const handed: unknown = await page.evaluate(pageCall("builds", spec));
  expect(handed).toMatchObject({
    path,
    browser: "chrome 158.0.8127.88 on linux",
    probes: { title: { html: "h1 {title}", styles: { "font-size": "24px" }, box: { width: 120, height: 29.5 } } },
  });
  const reads = { apple: new Map(), asc: new Map([["builds", new Set(["title"])]]), tokens: new Set<string>() };
  const { pass, lines, record } = recordOf("builds", spec, handed, reads, "dir");
  expect({ pass, lines }).toMatchObject({ pass: true, lines: [expect.stringMatching(/^ok builds: 1 probes, /)] });
  expect(record?.text).toContain('"font-size": "24px"');
});

test("the file the page downloads of the tokens is a result as it is, its path's ids masked", async ({ page }) => {
  await open(page);
  const spec: Spec = { path, width: 1920, tokens: { prefixes: ["--tb-color-"], exclude: [] } };
  const [download] = await Promise.all([page.waitForEvent("download"), page.evaluate(pageCall("tokens", spec))]);
  expect(download.suggestedFilename()).toBe("tokens.json");
  const handed: unknown = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(handed).toMatchObject({ path, tokens: { "--tb-color-bg": "rgb(1, 2, 3)" } });
  expect(verify("tokens", spec, isObject(handed) ? handed : {})).toMatchObject({ ok: expect.stringMatching(/^ok /) });
});

test("a browser that is not Google Chrome is told to open the page in it", async ({ page }) => {
  await open(page, "Chromium");
  const spec: Spec = { path, width: 1920, probes: [{ name: "title", select: "h1", props: ["font-size"] }] };
  await expect(page.evaluate(pageCall("builds", spec))).rejects.toThrow(
    "the records are read in Google Chrome, and this browser is another: open the page in Google Chrome",
  );
});
