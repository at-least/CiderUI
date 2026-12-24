import type { Browser, Page } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { settle } from "../harness/input.ts";
import { openDocument, type PageOptions, playwrightDriver, type Settings } from "../harness/page.ts";
import { type Example, framed, readSweptExamples, type Sheet } from "../harness/parts.ts";
import { defaultHeight } from "../harness/plan.ts";

export const chromiumAlone = "a setting's emulation is Chromium's: one engine reads every example once";

export const desktop: PageOptions = {
  width: 1200,
  height: defaultHeight,
  touch: false,
  forcedColors: false,
  reducedMotion: false,
};

export const examples = readSweptExamples();

export async function setPage(browser: Browser, sheet: Sheet, settings?: Settings): Promise<Page> {
  return openDocument(browser, sweepDocument(readShipped(sheet), ""), desktop, settings);
}

export async function show(page: Page, example: Example): Promise<void> {
  await page.evaluate((markup) => {
    document.body.innerHTML = markup;
  }, framed(example));
  await settle(playwrightDriver(page));
}

export async function colorOf(page: Page, value: string): Promise<string> {
  return page.evaluate((v) => {
    const probe = document.createElement("i");
    probe.style.color = v;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, value);
}
