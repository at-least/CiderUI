import { join } from "node:path";
import type {
  Browser,
  BrowserContext,
  Page,
  PlaywrightTestOptions,
  PlaywrightWorkerOptions,
  Project,
} from "@playwright/test";
import { type Body, fontsOrigin, html, readSheet } from "./document.ts";
import { call, type Driver, type Json, matchesMedia } from "./driver.ts";
import { root } from "./parts.ts";
import type { Sheet } from "./plan.ts";
import { ready } from "./run.ts";

// Chromium on Linux hints each glyph to a whole pixel without it; apple.com's records were taken with it
// (reference/tracking/)
export const chromiumArgs: readonly string[] = ["--font-render-hinting=none"];

// stale.setup.ts, which each engine's project depends on
export const staleProject = { name: "stale", testMatch: "browser/harness/stale.setup.ts" } as const;

export function engineProjects(firefox: boolean): Project<PlaywrightTestOptions, PlaywrightWorkerOptions>[] {
  const engines = firefox ? (["chromium", "webkit", "firefox"] as const) : (["chromium", "webkit"] as const);
  return engines.map((browserName) => ({
    name: browserName,
    dependencies: [staleProject.name],
    use: browserName === "chromium" ? { browserName, launchOptions: { args: [...chromiumArgs] } } : { browserName },
  }));
}

export function playwrightDriver(page: Page): Driver {
  return {
    evaluate: async <A extends Json | undefined, R>(fn: (arg: A) => R | Promise<R>, arg: A) =>
      page.evaluate<R>(call(fn, arg)),
    stickyHover: false,
    pressBound: null,
    now: () => performance.now(),
    hover: async (selector) => page.locator(selector).first().hover(),
    click: async (selector) => page.locator(selector).first().click(),
    down: async () => page.mouse.down(),
    up: async () => page.mouse.up(),
    move: async (x, y) => page.mouse.move(x, y),
    key: async (key) => page.keyboard.press(key),
    resize: async (width, height) => page.setViewportSize({ width, height }),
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
  await context.route(`${fontsOrigin}*`, async (route) =>
    route.fulfill({
      path: join(fonts, route.request().url().slice(fontsOrigin.length)),
      contentType: "font/woff2",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
}

// Reduce Transparency is not here: it is a browser's launch flag (browser/settings/)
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
