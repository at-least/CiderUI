// node reference/press/probe.ts: reads what a forced :active cannot, as a mouse press is a hover too: whether the hover's
// rule or the press's draws the edge. It prints the whole reading in JSON on stdout and writes reference/press/records.ts
// of it, in Playwright's image, by the command that a run outside it is refused with.
import { join } from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import { settle } from "../../browser/harness/input.ts";
import { chromiumArgs, playwrightDriver } from "../../browser/harness/page.ts";
import type { ApplePage } from "../../browser/harness/record.ts";
import { refuseWords } from "../../scripts/words.ts";
import { wrongAnswer } from "../answer.ts";
import { imageRefusal, inImage } from "../image.ts";
import { type Ended, tell, tsLiteral, writeRecord } from "../records.ts";
import {
  type Added,
  askedOf,
  darkTile,
  homeUrl,
  readBy,
  storeButtons,
  storeInto,
  storeMarkup,
  storeUrl,
  type Target,
} from "./targets.ts";

export interface Spec {
  readonly ident: string;
  readonly name: string;
  readonly url: string;
  readonly inject?: Added;
  readonly targets: readonly Target[];
}

export const specs: readonly Spec[] = [
  {
    ident: "storePress",
    name: "store",
    url: storeUrl,
    inject: { into: storeInto, html: storeMarkup("") },
    targets: storeButtons,
  },
  { ident: "homePress", name: "home", url: homeUrl, targets: darkTile },
];

export const widths = [1600, 1200, 900, 390] as const;
const height = 900;
export const props = [
  "color",
  "background-color",
  "border-top-color",
  "border-bottom-color",
  "border-top-width",
  "border-bottom-width",
];

type Styles = Record<string, string>;

interface Read {
  readonly styles: Styles;
  readonly states: { readonly hover: Styles; readonly press: Styles };
}

async function styles(page: Page, select: string, hover: boolean, active: boolean): Promise<Styles> {
  const read = await page.evaluate(
    ({ selector, names }) => {
      const el = document.querySelector(selector);
      if (el === null) {
        throw new Error(`no element for ${selector}`);
      }
      const cs = getComputedStyle(el);
      return {
        hover: el.matches(":hover"),
        active: el.matches(":active"),
        styles: Object.fromEntries(names.map((prop) => [prop, cs.getPropertyValue(prop)])),
      };
    },
    { selector: select, names: props },
  );
  if (read.hover !== hover || read.active !== active) {
    throw new Error(
      `${select}: :hover ${String(read.hover)}, :active ${String(read.active)}, where the probe put on hover ${String(hover)}, active ${String(active)}`,
    );
  }
  return read.styles;
}

async function scrollToCenter(page: Page, select: string): Promise<{ x: number; y: number }> {
  return page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (el === null) {
      throw new Error(`no element for ${selector}`);
    }
    el.scrollIntoView({ block: "center" });
    const box = el.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const found = document.elementFromPoint(x, y);
    if (found === null || !el.contains(found)) {
      throw new Error(`${selector}: its middle is covered by ${found?.outerHTML.slice(0, 120) ?? "nothing"}`);
    }
    return { x, y };
  }, select);
}

async function readTarget(page: Page, select: string): Promise<Read> {
  const { x, y } = await scrollToCenter(page, select);
  await page.mouse.move(1, height - 1);
  await settle(playwrightDriver(page));
  const rest = await styles(page, select, false, false);
  await page.mouse.move(x, y);
  await settle(playwrightDriver(page));
  const hover = await styles(page, select, true, false);
  await page.mouse.down();
  await settle(playwrightDriver(page));
  const press = await styles(page, select, true, true);
  await page.mouse.up();
  await page.mouse.move(1, height - 1);
  return { styles: rest, states: { hover, press } };
}

async function readSpec(browser: Browser, spec: Spec): Promise<Record<string, Record<number, Read>>> {
  console.error(`press: ${spec.name}: loading ${spec.url}`);
  const page = await browser.newPage({ viewport: { width: widths[0], height } });
  try {
    const answer = await page.goto(spec.url, { waitUntil: "load", timeout: 120_000 });
    const wrong = wrongAnswer(`press: ${spec.name}`, askedOf(spec.url), {
      status: answer?.status(),
      url: page.url(),
    });
    if (wrong !== undefined) {
      throw new Error(wrong);
    }
    await page.evaluate(() => {
      // a press releases into a click: cancelled, so no link is followed and no script answers it
      addEventListener(
        "click",
        (event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
        },
        { capture: true },
      );
    });
    if (spec.inject !== undefined) {
      await page.evaluate(({ into, html }) => {
        const parent = document.querySelector(into);
        if (parent === null) {
          throw new Error(`no element for ${into}`);
        }
        parent.insertAdjacentHTML("beforeend", html);
      }, spec.inject);
    }
    const probes: Record<string, Record<number, Read>> = {};
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      await settle(playwrightDriver(page));
      for (const { probe, select } of spec.targets) {
        // said before it is read, so a run the page ends names where it was
        console.error(`press: ${spec.name} at ${String(width)}px: reading ${probe}`);
        (probes[probe] ??= {})[width] = await readTarget(page, select);
      }
    }
    return probes;
  } finally {
    await page.close();
  }
}

export function recordsText(pages: readonly { readonly ident: string; readonly page: ApplePage }[]): string {
  return [
    "// Code generated by node reference/press/probe.ts: apple.com's buttons at rest, hovered and pressed by a real mouse. DO NOT EDIT.",
    'import type { ApplePage } from "../../browser/harness/record.ts";',
    "",
    ...pages.map(({ ident, page }) => {
      const head = `export const ${ident} = `;
      return `${head}${tsLiteral(page, "", head.length)} as const satisfies ApplePage;`;
    }),
    "",
  ].join("\n");
}

// reads each page and writes the record of them all into the folder: a page that cannot be read ends it before
export async function run(browser: Browser, read: readonly Spec[], dir: string): Promise<Ended> {
  const pages: { ident: string; page: ApplePage }[] = [];
  for (const spec of read) {
    const probes = await readSpec(browser, spec);
    pages.push({
      ident: spec.ident,
      page: {
        file: "reference/press/records.ts",
        name: spec.name,
        url: spec.url,
        browser: `chromium ${browser.version()} on ${process.platform}`,
        date: new Date().toISOString(),
        readBy: readBy(spec.targets, spec.inject),
        probes,
      },
    });
  }
  const path = join(dir, "records.ts");
  writeRecord(path, recordsText(pages));
  return { pass: true, lines: [`press: wrote ${path}`], reading: pages.map(({ page }) => page) };
}

async function main(args: readonly string[]): Promise<Ended> {
  const command = "node reference/press/probe.ts";
  refuseWords(args, `${command} with none, and it reads every button and writes its record`);
  const refusal = imageRefusal("press: the mouse's press", command, inImage());
  if (refusal !== undefined) {
    throw new Error(refusal);
  }
  const browser = await chromium.launch({ args: [...chromiumArgs] });
  try {
    return await run(browser, specs, import.meta.dirname);
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  try {
    process.exit((await tell(await main(process.argv.slice(2)))) ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
