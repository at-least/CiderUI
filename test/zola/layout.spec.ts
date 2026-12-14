// served at its base_url: at another origin a page was drawn unstyled (a code line ran it 645px wide at 320px), so
// each page's two stylesheets are counted
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { expect, test } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { pages, readSiteOrigin, readTestSitePublicDir } from "./site.ts";
import { defaultHeight } from "../harness/plan.ts";
import { newsroomArticle } from "../../reference/apple.com/records/newsroom-article.ts";
import { same } from "../harness/normalize.ts";
import type { Width } from "../harness/want.ts";
import { record } from "../harness/want.ts";

const types: Readonly<Record<string, string>> = {
  ".html": "text/html",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

async function openSite(browser: Browser, width: number): Promise<Page> {
  const publicDir = readTestSitePublicDir();
  const origin = readSiteOrigin();
  const context = await browser.newContext({ viewport: { width, height: defaultHeight } });
  await context.route("**/*", async (route) => {
    const [url = ""] = route.request().url().split("?");
    if (!url.startsWith(origin)) {
      await route.abort();
      return;
    }
    const path =
      url.slice(origin.length) === "" || url.endsWith("/")
        ? `${url.slice(origin.length)}index.html`
        : url.slice(origin.length);
    const type = types[extname(path)];
    if (type === undefined) {
      throw new Error(`${path}: no content type for its extension`);
    }
    await route.fulfill({ contentType: type, body: readFileSync(join(publicDir, path)) });
  });
  return context.newPage();
}

const paths = [...pages(readTestSitePublicDir()).keys()].map((path) => path.replace(/index\.html$/, ""));

for (const width of [320, 390, 834, 1600]) {
  test(`no page scrolls sideways at ${String(width)}px, its band starting where the footer's text does`, async ({
    browser,
  }) => {
    const page = await openSite(browser, width);
    for (const path of paths) {
      await page.goto(readSiteOrigin() + path);
      const got = await page.evaluate(() => {
        const left = (el: Element | null): number | null => (el ? Math.round(el.getBoundingClientRect().left) : null);
        const read = (sheet: CSSStyleSheet): boolean => {
          try {
            return sheet.cssRules.length > 0;
          } catch {
            return false;
          }
        };
        return {
          sheets: [...document.styleSheets].filter(read).length,
          scroll: document.documentElement.scrollWidth,
          // the band's edge: an article's column stands centered in it
          band: (() => {
            const main = document.querySelector("main");
            return main
              ? Math.round(main.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(main).paddingLeft))
              : null;
          })(),
          footer: left(document.querySelector(".cui-footer-copyright")),
        };
      });
      expect(got.sheets, `/${path}: dist/site.css and the theme's read`).toBe(2);
      expect(got.scroll, `/${path} scrolls no wider than the window`).toBeLessThanOrEqual(width);
      expect(got.band, `/${path}: its band starts where the footer's text does`).toBe(got.footer);
    }
    await page.context().close();
  });
}

test("the theme draws its header and the room over its list as its stylesheet says", async ({ browser }) => {
  const page = await openSite(browser, 1600);
  const secondary = "rgb(110, 110, 115)";
  let shown = "";
  for (const [path, selector, property, want] of [
    ["writing/", ".cz-title", "font-size", "48px"],
    ["writing/", ".cz-title", "line-height", "52px"],
    ["writing/", ".cz-description", "color", secondary],
    ["writing/", ".cz-description", "margin-top", "12px"],
    ["writing/", ".cz-date", "color", secondary],
    ["news/", ".cz-pages-heading", "margin-top", "52px"],
    ["news/", ".cz-pages-heading + .cui-list", "margin-top", "12px"],
  ] as const) {
    if (path !== shown) {
      await page.goto(readSiteOrigin() + path);
      shown = path;
    }
    const got = await page
      .locator(selector)
      .first()
      .evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);
    expect(got, `/${path}: ${selector}'s ${property}`).toBe(want);
  }
  await page.context().close();
});

// apple.com's press release: its header and its text in one column, centered in the band (980, 692, 414px at most);
// read by its edges, the band's and not its text's, as a record reads no width
const articleWidths: readonly Width[] = [1600, 1200, 1069, 1068, 900, 735, 734, 390];

test("a page's header and markdown stand in the Newsroom article's text column, centered, at each width", async ({
  browser,
}) => {
  const off: string[] = [];
  for (const width of articleWidths) {
    const page = await openSite(browser, width);
    await page.goto(readSiteOrigin() + "writing/");
    for (const [selector, want] of [
      [".cz-header", record(newsroomArticle, "column.header", ["box-left", "box-right"])],
      [".cz-prose", record(newsroomArticle, "column.text", ["box-left", "box-right"])],
    ] as const) {
      const box = await page
        .locator(selector)
        .first()
        .evaluate((el) => el.getBoundingClientRect());
      for (const [prop, got] of [
        ["box-left", box.left],
        ["box-right", box.right],
      ] as const) {
        const wanted = want.at(width).get(prop);
        if (!same(prop, `${String(got)}px`, wanted?.value ?? "")) {
          off.push(
            `${selector} ${prop} at ${String(width)}px: ${String(got)}px (want ${wanted?.value ?? "?"}, ${wanted?.source ?? ""})`,
          );
        }
      }
    }
    await page.context().close();
  }
  expect(off, off.join("\n")).toEqual([]);
});
