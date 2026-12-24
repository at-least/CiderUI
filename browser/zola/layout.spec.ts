// served at its base_url: at another origin a page was drawn unstyled (a code line ran it 645px wide at 320px), so
// each page's two stylesheets are counted
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { newsroomArticle } from "../../reference/apple.com/records/newsroom-article.ts";
import { same } from "../harness/normalize.ts";
import { defaultHeight } from "../harness/plan.ts";
import { record, type Width } from "../harness/want.ts";
import { pages, readSiteOrigin, readTestSitePublicDir, sitePages } from "./site.ts";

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

// each page's stylesheets that could be read, its scroll width, and the left edges of its band and its footer's text
function readEdges(): { sheets: number; scroll: number; band: number; footer: number } {
  const element = (selector: string): Element => {
    const found = document.querySelector(selector);
    if (found === null) {
      throw new Error(`${location.pathname} has no ${selector}: the theme's templates write it on every page`);
    }
    return found;
  };
  const read = (sheet: CSSStyleSheet): boolean => {
    try {
      return sheet.cssRules.length > 0;
    } catch {
      return false;
    }
  };
  const main = element("main");
  return {
    sheets: [...document.styleSheets].filter(read).length,
    scroll: document.documentElement.scrollWidth,
    // the band's edge: an article's column stands centered in it
    band: Math.round(main.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(main).paddingLeft)),
    footer: Math.round(element(".cui-global-footer-copyright").getBoundingClientRect().left),
  };
}

test("a page with no main or no footer's text is refused by the element's name", async ({ page }) => {
  await page.setContent("<p>x</p>");
  await expect(page.evaluate(readEdges)).rejects.toThrow(/ has no main: /);
  await page.setContent("<main>x</main>");
  await expect(page.evaluate(readEdges)).rejects.toThrow(/ has no \.cui-global-footer-copyright: /);
});

for (const width of [320, 390, 834, 1600]) {
  test(`no page scrolls sideways at ${String(width)}px, its band starting where the footer's text does`, async ({
    browser,
  }) => {
    expect(paths.length, "the test site's pages").toBe(sitePages);
    const page = await openSite(browser, width);
    for (const path of paths) {
      await page.goto(readSiteOrigin() + path);
      const got = await page.evaluate(readEdges);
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
