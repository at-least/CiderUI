import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { isObject } from "../records.ts";
import { pageCall, recordOf, verify } from "./asc.ts";
import type { Spec } from "./pages.ts";
import { login } from "./probe.ts";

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

test("signing in begins anew over a cookies file that cannot be read, which it says, and writes the file whole", async ({
  browser,
}, info) => {
  const file = info.outputPath("cookies.json");
  for (const [text, fault] of [
    ['[{"name":"a","value":"secr', "is not whole JSON; what it holds is the account's and is not said here"],
    ["{}", "is not a list of cookies"],
  ] as const) {
    writeFileSync(file, text);
    const own = await browser.newContext();
    await own.route("**/*", async (route) =>
      route.fulfill({ contentType: "text/html", headers: { "set-cookie": "s=1; Path=/; Secure" }, body: "<p>Apps" }),
    );
    const said: string[] = [];
    const print = console.error;
    console.error = (line: string): void => {
      said.push(line);
      // signed in, as a person would be, once the program asks for it, and quit once the file is written after that: what
      // was written before, with the first page open, tells of no sign-in
      if (line.startsWith("asc: sign in to ")) {
        void own
          .pages()[0]
          ?.goto("https://appstoreconnect.apple.com/apps")
          .then(() => {
            writeFileSync(file, "");
          })
          .then(async () => expect.poll(() => readFileSync(file, "utf8")).toContain('"name":"s"'))
          .then(async () => own.close());
      }
    };
    const ended = await login(own, file, 50).finally(() => {
      console.error = print;
    });
    expect(ended, text).toMatchObject({
      pass: true,
      lines: [expect.stringMatching(/^asc: kept 1 cookies of 1 domains/)],
    });
    expect(said[0]).toBe(
      `asc: ${file} ${fault}: it is left out, and the sign-in begins with no cookie of it: signing in writes the file anew`,
    );
    expect(readdirSync(join(file, "..")), "a file half written is left").toEqual(["cookies.json"]);
  }
});

test("a sign-in that cannot write its cookies says so at each try, and closes its Chrome where its page does not load", async ({
  browser,
}, info) => {
  const own = await browser.newContext();
  await own.route("**/*", async (route) => route.fulfill({ contentType: "text/html", body: "<p>Apps" }));
  const said: string[] = [];
  const print = console.error;
  console.error = (line: string): void => {
    said.push(line);
    if (said.filter((one) => one.startsWith("asc: the cookies were not kept: ")).length === 2) {
      void own.close();
    }
  };
  const nowhere = info.outputPath("nowhere", "cookies.json");
  const ended = await login(own, nowhere, 50).finally(() => {
    console.error = print;
  });
  expect(ended).toMatchObject({ pass: false, lines: [expect.stringMatching(/^asc: no cookie was kept: /)] });
  expect(said[1]).toContain(
    `asc: the cookies were not kept: ENOENT: no such file or directory, open '${nowhere}.next'`,
  );
  const unloaded = await browser.newContext();
  let closed = false;
  unloaded.once("close", () => {
    closed = true;
  });
  await unloaded.route("**/*", async (route) => route.abort());
  await expect(login(unloaded, nowhere, 50)).rejects.toThrow(/net::ERR_FAILED/);
  expect(closed, "the Chrome of a sign-in that failed is closed").toBe(true);
});
