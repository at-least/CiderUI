// WCAG 2.2's 1.4.11
import type { Browser, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { readExamples, on, surfaces } from "../harness/parts.ts";
import type { Example } from "../harness/parts.ts";
import { style } from "../harness/sweep.ts";
import type { OutlineRead, Painted } from "./verdict.ts";
import { contrast, focusContrast, outline, outlineVerdict, shortOnADarkCardsBanner } from "./verdict.ts";
import { neverFocused, walk } from "./walk.ts";
import { defaultHeight } from "../harness/plan.ts";
import { readShipped, sweepDocument } from "../harness/document.ts";

const chromiumAlone = "a ground's contrast is the kit's colors', read once: Chromium reads every example";

// a checkbox's input, at opacity 0, shows its focus on the element after it
function markOutlined(stop: string): void {
  const e = document.querySelector(stop);
  if (e === null) {
    throw new Error(`no ${stop}`);
  }
  let seen = true;
  for (let n: Element | null = e; n !== null; n = n.parentElement) {
    seen = seen && getComputedStyle(n).opacity !== "0";
  }
  const drawn = seen ? e : e.nextElementSibling;
  if (drawn === null) {
    throw new Error("a stop no one sees has no element after it to show its focus");
  }
  document.querySelector("[data-cui-outlined]")?.removeAttribute("data-cui-outlined");
  drawn.setAttribute("data-cui-outlined", "");
}

// a canvas lays one color over another as the page does
function paint({ outlineColor, fill, inside }: { outlineColor: string; fill: string; inside: boolean }): Painted {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) {
    throw new Error("no 2d canvas");
  }
  const over = (layers: string[]): [number, number, number] => {
    context.clearRect(0, 0, 1, 1);
    for (const color of layers) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    }
    const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
    if (a !== 255) {
      throw new Error("no opaque ground under [data-cui-outlined]");
    }
    return [r, g, b];
  };
  const under: string[] = [];
  for (let n = document.querySelector("[data-cui-outlined]")?.parentElement ?? null; n !== null; n = n.parentElement) {
    under.unshift(getComputedStyle(n).backgroundColor);
  }
  const ground = inside ? [...under, fill] : under;
  return { ground: over(ground), outline: over([...ground, outlineColor]), fill: over([...under, fill]) };
}

async function readOutlines(
  page: Page,
  example: string,
  width: number,
): Promise<{ reads: OutlineRead[]; unread: string[] }> {
  const reads: OutlineRead[] = [];
  const { unread } = await walk(playwrightDriver(page), async (stop) => {
    await page.evaluate(markOutlined, `[data-cui-stop="${String(stop.index)}"]`);
    const got = await style(page, "[data-cui-outlined]", ["background-color", ...outline]);
    const [style_, lineWidth, outlineColor, fill, offset] = [
      got["outline-style"] ?? "",
      got["outline-width"] ?? "",
      got["outline-color"] ?? "",
      got["background-color"] ?? "",
      got["outline-offset"] ?? "",
    ];
    const draws = style_ !== "none" && lineWidth !== "0px";
    reads.push({
      example,
      width,
      stop: stop.name,
      style: style_,
      lineWidth,
      painted: draws ? await page.evaluate(paint, { outlineColor, fill, inside: offset.startsWith("-") }) : undefined,
    });
  });
  return {
    reads,
    unread: unread.filter((one) => !neverFocused(one)).map(({ stop, why }) => `${stop.name}: ${why}`),
  };
}

async function outlinesOf(browser: Browser, example: Example): Promise<{ reads: OutlineRead[]; unread: string[] }> {
  const page = await openDocument(browser, sweepDocument(readShipped("console"), ""), {
    width: 1200,
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
  const reads: OutlineRead[] = [];
  const unread: string[] = [];
  for (const surface of surfaces.console) {
    await page.evaluate(
      (markup) => {
        document.body.innerHTML = markup;
      },
      on(surface, example),
    );
    // at a phone's width a row of tabs scrolls and the sidebar's button shows
    for (const width of [390, 1200]) {
      await page.setViewportSize({ width, height: defaultHeight });
      const where = `${example.id} on ${surface.name}`;
      const read = await readOutlines(page, where, width);
      reads.push(...read.reads);
      unread.push(...read.unread.map((line) => `${where} at ${String(width)}px: ${line}`));
    }
  }
  await page.context().close();
  return { reads, unread };
}

const consoleExamples = readExamples().filter((example) => example.set === "console");

for (const example of consoleExamples) {
  test(`${example.part}/${example.id}: each control's focus outline stands 3:1 off its ground`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const { reads, unread } = await outlinesOf(browser, example);
    test.info().annotations.push(
      ...unread.map((line) => ({ type: "stop not read", description: line })),
      ...reads.flatMap((read) =>
        read.painted === undefined
          ? []
          : [
              {
                type: "outline",
                description: `${read.example} at ${String(read.width)}px: ${read.stop}: outline rgb(${read.painted.outline.join(", ")}) on rgb(${read.painted.ground.join(", ")}), ${contrast(read.painted.outline, read.painted.ground).toFixed(2)}:1`,
              },
            ],
      ),
    );
    expect(reads.flatMap((read) => outlineVerdict(read, shortOnADarkCardsBanner).failures)).toEqual([]);
  });
}

test("every outline listed as short is still read under 3:1", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const listed = new Set(shortOnADarkCardsBanner.map((known) => known.split(" on ")[0] ?? ""));
  const short = new Set<string>();
  for (const example of consoleExamples.filter((one) => listed.has(one.id))) {
    for (const read of (await outlinesOf(browser, example)).reads) {
      const { letOffAs } = outlineVerdict(read, shortOnADarkCardsBanner);
      if (letOffAs !== "") {
        short.add(letOffAs);
      }
    }
  }
  expect(
    shortOnADarkCardsBanner.filter((known) => !short.has(known)),
    `listed as under ${String(focusContrast)}:1 and read at or over it: take it off the list`,
  ).toEqual([]);
});
