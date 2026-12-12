import { expect, test } from "@playwright/test";
import { store } from "../../reference/apple.com/records/store.ts";
import { storeTw } from "../../reference/apple.com/records/store-tw.ts";
import { tracking } from "../../reference/tracking/table.ts";
import { same } from "../harness/normalize.ts";
import { openDocument } from "../harness/page.ts";
import type { Page } from "@playwright/test";
import { readTypeClasses, sweepSheet } from "../harness/sheets.ts";
import { style } from "../harness/sweep.ts";
import type { Wanted, Width } from "../harness/want.ts";
import { record, widths } from "../harness/want.ts";
import { defaultHeight } from "../harness/plan.ts";
import { sweepDocument } from "../harness/document.ts";

const stack =
  '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';

const storeProps = ["font-size", "line-height", "font-weight"];
const twProps = ["font-size", "line-height", "letter-spacing"];

// the store defines no t-body: cui-body is the page's body text
const rungs: Readonly<Record<string, { readonly store: Wanted; readonly tw: Wanted }>> = {
  "cui-headline-elevated": {
    store: record(store, "type.t-headline-elevated", storeProps),
    tw: record(storeTw, "type.t-headline-elevated", twProps),
  },
  "cui-headline": {
    store: record(store, "type.t-headline", storeProps),
    tw: record(storeTw, "type.t-headline", twProps),
  },
  "cui-headline-reduced": {
    store: record(store, "type.t-headline-reduced", storeProps),
    tw: record(storeTw, "type.t-headline-reduced", twProps),
  },
  "cui-eyebrow-elevated": {
    store: record(store, "type.t-eyebrow-elevated", storeProps),
    tw: record(storeTw, "type.t-eyebrow-elevated", twProps),
  },
  "cui-eyebrow": {
    store: record(store, "type.t-eyebrow", storeProps),
    tw: record(storeTw, "type.t-eyebrow", twProps),
  },
  "cui-eyebrow-reduced": {
    store: record(store, "type.t-eyebrow-reduced", storeProps),
    tw: record(storeTw, "type.t-eyebrow-reduced", twProps),
  },
  "cui-callout": {
    store: record(store, "type.t-callout", storeProps),
    tw: record(storeTw, "type.t-callout", twProps),
  },
  "cui-label": {
    store: record(store, "type.t-label", storeProps),
    tw: record(storeTw, "type.t-label", twProps),
  },
  "cui-quote": {
    store: record(store, "type.t-quote", storeProps),
    tw: record(storeTw, "type.t-quote", twProps),
  },
  "cui-quote-reduced": {
    store: record(store, "type.t-quote-reduced", storeProps),
    tw: record(storeTw, "type.t-quote-reduced", twProps),
  },
  "cui-manifesto": {
    store: record(store, "type.t-manifesto", storeProps),
    tw: record(storeTw, "type.t-manifesto", twProps),
  },
  "cui-intro-elevated": {
    store: record(store, "type.t-intro-elevated", storeProps),
    tw: record(storeTw, "type.t-intro-elevated", twProps),
  },
  "cui-intro": {
    store: record(store, "type.t-intro", storeProps),
    tw: record(storeTw, "type.t-intro", twProps),
  },
  "cui-tout": {
    store: record(store, "type.t-tout", storeProps),
    tw: record(storeTw, "type.t-tout", twProps),
  },
  "cui-body": {
    store: record(store, "page.body", storeProps),
    tw: record(storeTw, "page.body", twProps),
  },
  "cui-body-tight": {
    store: record(store, "type.t-body-tight", storeProps),
    tw: record(storeTw, "type.t-body-tight", twProps),
  },
  "cui-body-reduced": {
    store: record(store, "type.t-body-reduced", storeProps),
    tw: record(storeTw, "type.t-body-reduced", twProps),
  },
  "cui-body-reduced-tight": {
    store: record(store, "type.t-body-reduced-tight", storeProps),
    tw: record(storeTw, "type.t-body-reduced-tight", twProps),
  },
  "cui-caption": {
    store: record(store, "type.t-caption", storeProps),
    tw: record(storeTw, "type.t-caption", twProps),
  },
};

const wanted = (rung: Wanted, width: Width, prop: string): string => rung.at(width).get(prop)?.value ?? "";

const typeClasses = readTypeClasses();
const markup = [
  ...typeClasses.map((name) => `<p id="${name}" class="${name}">Sample text</p>`),
  `<p id="variant" class="cui-headline lg:cui-headline-elevated">v</p><p id="plain" class="cui-headline text-[20px]">p</p>`,
].join("");

class Checks {
  held = 0;
  readonly off: string[] = [];

  equal(what: string, prop: string, got: string, want: string): void {
    this.hold(same(prop, got, want), `${what}: ${got} (want ${want})`);
  }

  within(what: string, got: string, want: number, most: number): void {
    this.hold(Math.abs(Number.parseFloat(got) - want) <= most, `${what}: ${got} (want ${String(want)}px)`);
  }

  hold(ok: boolean, failure: string): void {
    this.held += 1;
    if (!ok) {
      this.off.push(failure);
    }
  }
}

async function resize(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: defaultHeight });
}

test("every rung is apple.com's at each width, in the kit's stack, stepping at md, in Traditional Chinese apple.com/tw's", async ({
  browser,
}) => {
  expect(Object.keys(rungs), "type.css's classes, each given its record here").toEqual(typeClasses);
  const page = await openDocument(browser, sweepDocument(sweepSheet("type"), markup), {
    width: 1200,
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
  const checks = new Checks();
  for (const width of widths) {
    await resize(page, width);
    for (const [name, rung] of Object.entries(rungs)) {
      const got = await style(page, `#${name}`, [...storeProps, "letter-spacing", "font-family"]);
      for (const prop of storeProps) {
        checks.equal(`${name} ${prop} at ${String(width)}px`, prop, got[prop] ?? "", wanted(rung.store, width, prop));
      }
      // for apple.com's size, not the read one: a wrong size is its own failure
      const size = Number.parseFloat(wanted(rung.store, width, "font-size"));
      const fitted = tracking.find((row) => row.size === size);
      expect(fitted, `reference/tracking/table.ts has no ${String(size)}px`).toBeDefined();
      checks.within(
        `${name} letter-spacing at ${String(width)}px`,
        got["letter-spacing"] ?? "",
        size * (fitted?.em ?? 0),
        0.001,
      );
      checks.equal(`${name} font-family at ${String(width)}px`, "font-family", got["font-family"] ?? "", stack);
    }
  }
  for (const [at, step] of [
    [734, 390],
    [735, 900],
  ] as const) {
    await resize(page, at);
    for (const [name, rung] of Object.entries(rungs)) {
      const got = await style(page, `#${name}`, ["font-size"]);
      checks.equal(
        `${name} font-size at ${String(at)}px is its ${String(step)}px size`,
        "font-size",
        got["font-size"] ?? "",
        wanted(rung.store, step, "font-size"),
      );
    }
  }
  for (const [width, variant] of [
    [390, "32px"],
    [900, "48px"],
    [1068, "48px"],
    [1069, "64px"],
    [1600, "64px"],
  ] as const) {
    await resize(page, width);
    const read = async (id: string): Promise<string> => (await style(page, id, ["font-size"]))["font-size"] ?? "";
    checks.equal(
      `lg:cui-headline-elevated over cui-headline at ${String(width)}px`,
      "font-size",
      await read("#variant"),
      variant,
    );
    checks.equal(`text-[20px] over cui-headline at ${String(width)}px`, "font-size", await read("#plain"), "20px");
  }
  await page.evaluate(() => {
    document.documentElement.lang = "zh-Hant";
  });
  for (const width of widths) {
    await resize(page, width);
    for (const [name, rung] of Object.entries(rungs)) {
      const got = await style(page, `#${name}`, twProps);
      for (const prop of twProps) {
        checks.equal(
          `zh-Hant ${name} ${prop} at ${String(width)}px is apple.com/tw's`,
          prop,
          got[prop] ?? "",
          wanted(rung.tw, width, prop),
        );
      }
    }
    const body = await style(page, "body", ["line-height", "letter-spacing"]);
    for (const prop of ["line-height", "letter-spacing"]) {
      checks.equal(
        `zh-Hant body ${prop} at ${String(width)}px is apple.com/tw's`,
        prop,
        body[prop] ?? "",
        wanted(record(storeTw, "page.body", ["line-height", "letter-spacing"]), width, prop),
      );
    }
  }
  await page.context().close();
  test.info().annotations.push({ type: "checks", description: String(checks.held) });
  expect(checks.off).toEqual([]);
});
