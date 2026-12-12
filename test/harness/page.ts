import { join } from "node:path";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { call, matchesMedia } from "./driver.ts";
import type { Driver, Json } from "./driver.ts";
import { fontsOrigin, html, readSheet } from "./document.ts";
import type { Body } from "./document.ts";
import { root } from "./parts.ts";
import type { Sheet } from "./plan.ts";
import { ready } from "./run.ts";

// Chromium on Linux hints each glyph to a whole pixel without it; apple.com's records were taken with it
// (reference/tracking/)
export const chromiumArgs: readonly string[] = ["--font-render-hinting=none"];

export function engineProjects(firefox: boolean) {
  const engines = firefox ? (["chromium", "webkit", "firefox"] as const) : (["chromium", "webkit"] as const);
  return engines.map((browserName) => ({
    name: browserName,
    use: browserName === "chromium" ? { browserName, launchOptions: { args: [...chromiumArgs] } } : { browserName },
  }));
}

export function playwrightDriver(page: Page): Driver {
  return {
    evaluate: <A extends Json | undefined, R>(fn: (arg: A) => R | Promise<R>, arg: A) =>
      page.evaluate<R>(call(fn, arg)),
    stickyHover: false,
    hover: (selector) => page.locator(selector).first().hover(),
    click: (selector) => page.locator(selector).first().click(),
    down: () => page.mouse.down(),
    up: () => page.mouse.up(),
    move: (x, y) => page.mouse.move(x, y),
    key: (key) => page.keyboard.press(key),
    resize: (width, height) => page.setViewportSize({ width, height }),
  };
}

export interface PageOptions {
  readonly width: number;
  readonly height: number;
  readonly touch: boolean;
  readonly forcedColors: boolean;
  readonly reducedMotion: boolean;
}

async function routeFonts(context: BrowserContext, fonts: string): Promise<void> {
  await context.route(`${fontsOrigin}*`, (route) =>
    route.fulfill({
      path: join(fonts, route.request().url().slice(fontsOrigin.length)),
      contentType: "font/woff2",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
}

// Reduce Transparency is not here: it is a browser's launch flag (test/settings/)
export interface Settings {
  readonly systemDark: boolean;
  readonly moreContrast: boolean;
}

const asSet: Settings = { systemDark: false, moreContrast: false };

export async function open(browser: Browser, set: Sheet, body: Body, options: PageOptions): Promise<Page> {
  return openDocument(browser, html(readSheet(set, fontsOrigin), body, set), options);
}

export async function openDocument(
  browser: Browser,
  shown: string,
  options: PageOptions,
  settings: Settings = asSet,
  fonts: string = join(root, "fonts"),
): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    hasTouch: options.touch,
    forcedColors: options.forcedColors ? "active" : "none",
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
    colorScheme: settings.systemDark ? "dark" : "light",
    contrast: settings.moreContrast ? "more" : "no-preference",
  });
  await routeFonts(context, fonts);
  const page = await context.newPage();
  await page.setContent(shown);
  const driver = playwrightDriver(page);
  await ready(driver, options);
  const dark = await driver.evaluate(matchesMedia, "(prefers-color-scheme: dark)");
  const moreContrast = await driver.evaluate(matchesMedia, "(prefers-contrast: more)");
  if (dark !== settings.systemDark || moreContrast !== settings.moreContrast) {
    throw new Error(
      `a page asked for ${JSON.stringify(settings)} matches dark ${String(dark)}, more contrast ${String(moreContrast)}`,
    );
  }
  return page;
}
