// WCAG 2.2's 1.4.11
import { type Browser, expect, type Page, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { type Example, on, readExamples, surfaces } from "../harness/parts.ts";
import { type Pass, passName } from "../harness/passes.ts";
import { defaultHeight } from "../harness/plan.ts";
import { style } from "../harness/sweep.ts";
import {
  contrast,
  exampleOn,
  focusContrast,
  letOffExamples,
  type OutlineRead,
  outline,
  outlineVerdict,
  type Painted,
  shortOnADarkCardsBanner,
} from "./verdict.ts";
import { markOutlined, neverFocused, type Stop, type Unread, walkEveryPass } from "./walk.ts";

const chromiumAlone = "a ground's contrast is the kit's colors', read once: Chromium reads every example";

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

async function readOutline(page: Page, stop: Stop, example: string, pass: Pass): Promise<OutlineRead> {
  await page.evaluate(markOutlined, stop.index);
  const got = await style(page, "[data-cui-outlined]", ["background-color", ...outline]);
  const [style_, lineWidth, outlineColor, fill, offset] = [
    got["outline-style"] ?? "",
    got["outline-width"] ?? "",
    got["outline-color"] ?? "",
    got["background-color"] ?? "",
    got["outline-offset"] ?? "",
  ];
  const draws = style_ !== "none" && lineWidth !== "0px";
  return {
    example,
    pass: passName(pass),
    stop: stop.name,
    style: style_,
    lineWidth,
    painted: draws ? await page.evaluate(paint, { outlineColor, fill, inside: offset.startsWith("-") }) : undefined,
  };
}

interface Outlines {
  readonly reads: readonly OutlineRead[];
  readonly unread: readonly { readonly where: string; readonly one: Unread }[];
}

// `planted` is a control's: a rule over the shipped sheet's
async function outlinesOf(browser: Browser, example: Example, planted = ""): Promise<Outlines> {
  const page = await openDocument(browser, sweepDocument(readShipped("console") + planted, ""), {
    width: 1200,
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
  const reads: OutlineRead[] = [];
  const unread: { where: string; one: Unread }[] = [];
  for (const surface of surfaces.console) {
    await page.evaluate(
      (markup) => {
        document.body.innerHTML = markup;
      },
      on(surface, example),
    );
    const where = exampleOn(example, surface.name);
    const walked = await walkEveryPass(playwrightDriver(page), async (stop, pass) => {
      reads.push(await readOutline(page, stop, where, pass));
    });
    unread.push(...walked.unread.map((one) => ({ where, one })));
  }
  await page.context().close();
  return { reads, unread };
}

const unreadLine = ({ where, one }: Outlines["unread"][number]): string => `${where}: ${one.stop.name}: ${one.why}`;

const consoleExamples = readExamples().filter((example) => example.set === "console");

test("a control inside a closed dialog is read once the dialog is opened, its short outline found", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const dialog = consoleExamples.find((one) => one.part === "console-dialog" && one.id === "dialog");
  if (dialog === undefined) {
    throw new Error("no example console-dialog/dialog: name another with a button inside a closed dialog");
  }
  const { reads } = await outlinesOf(browser, dialog, "dialog[open] button:focus-visible{outline-color:transparent}");
  expect(reads.flatMap((read) => outlineVerdict(read, []).failures).join("\n")).toContain(
    "console-dialog/dialog on page at 390px with everything opened: button.cui-console-button focused draws its outline",
  );
});

for (const example of consoleExamples) {
  test(`${example.part}/${example.id}: each control's focus outline stands 3:1 off its ground`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const { reads, unread } = await outlinesOf(browser, example);
    test.info().annotations.push(
      ...unread.map((one) => ({ type: "stop not read", description: unreadLine(one) })),
      ...reads.flatMap((read) =>
        read.painted === undefined
          ? []
          : [
              {
                type: "outline",
                description: `${read.example} at ${read.pass}: ${read.stop}: outline rgb(${read.painted.outline.join(", ")}) on rgb(${read.painted.ground.join(", ")}), ${contrast(read.painted.outline, read.painted.ground).toFixed(2)}:1`,
              },
            ],
      ),
    );
    expect(reads.flatMap((read) => outlineVerdict(read, shortOnADarkCardsBanner).failures)).toEqual([]);
    expect(
      unread.filter(({ one }) => !neverFocused(one)).map(unreadLine),
      "a stop no walk focused, at 1200px or 390px, as the page comes or with everything opened: read its outline another way",
    ).toEqual([]);
  });
}

test("every outline listed as short is still read under 3:1", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", chromiumAlone);
  const short = new Set<string>();
  for (const example of letOffExamples(shortOnADarkCardsBanner, consoleExamples)) {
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
