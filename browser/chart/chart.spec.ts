// decision 117: the words of a chart's scale stand beside its plot, over no bar at any width. A text's width is its
// engine's and its font's, so the places are held to one another here, in every engine, where a look table holds a number
import { type Browser, expect, type Page, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { exampleName } from "../harness/letoff.ts";
import { openDocument } from "../harness/page.ts";
import { type Example, on, readSweptExamples, surfaces } from "../harness/parts.ts";
import { defaultHeight } from "../harness/plan.ts";
import { allWidths } from "../harness/want.ts";

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface Words {
  readonly text: string;
  readonly isHalf: boolean;
  readonly box: Box;
  // one for each line the words are wrapped into
  readonly lines: readonly Box[];
}

interface Chart {
  readonly words: readonly Words[];
  readonly bars: readonly { readonly title: string; readonly box: Box }[];
  readonly plot: Box;
  readonly figure: Box;
  readonly axis: Box;
  readonly gridlines: readonly Box[];
}

// every function it calls is inside it: page.evaluate sends its source alone
function readCharts(): Chart[] {
  const boxOf = ({ left, right, top, bottom }: DOMRect): Box => ({ left, right, top, bottom });
  // its geometry's, as Firefox's getBoundingClientRect holds the stroke
  const shapeOf = (shape: SVGGraphicsElement): Box => {
    const { x, y, width, height } = shape.getBBox();
    const m = shape.getScreenCTM();
    if (m === null) {
      throw new Error("a chart's shape is not drawn");
    }
    return {
      left: m.a * x + m.e,
      right: m.a * (x + width) + m.e,
      top: m.d * y + m.f,
      bottom: m.d * (y + height) + m.f,
    };
  };
  const only = (figure: Element, selector: string): Element => {
    const found = figure.querySelector(selector);
    if (found === null) {
      throw new Error(`a chart has no ${selector}`);
    }
    return found;
  };
  return [...document.querySelectorAll(".cui-console-chart")].map((figure) => ({
    words: [...figure.querySelectorAll<HTMLElement>(".cui-console-chart-scale")].map((scale) => {
      const range = document.createRange();
      range.selectNodeContents(scale);
      return {
        text: scale.textContent,
        isHalf: scale.dataset["at"] === "half",
        box: boxOf(scale.getBoundingClientRect()),
        lines: [...range.getClientRects()].map(boxOf),
      };
    }),
    bars: [...figure.querySelectorAll(".cui-console-chart-bar")].map((bar) => {
      const mark = bar.querySelector("rect");
      if (mark === null) {
        throw new Error("a chart's bar has no rect");
      }
      return { title: bar.querySelector("title")?.textContent ?? "", box: shapeOf(mark) };
    }),
    plot: boxOf(only(figure, ".cui-console-chart-svg").getBoundingClientRect()),
    figure: boxOf(figure.getBoundingClientRect()),
    axis: boxOf(only(figure, ".cui-console-chart-axis").getBoundingClientRect()),
    gridlines: [...figure.querySelectorAll<SVGLineElement>(".cui-console-chart-grid line")].map(shapeOf),
  }));
}

const meet = (a: Box, b: Box): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const said = ({ left, right, top, bottom }: Box): string =>
  `x ${left.toFixed(1)} to ${right.toFixed(1)}, y ${top.toFixed(1)} to ${bottom.toFixed(1)}`;

function covered({ words, bars, plot }: Chart): string[] {
  return words.flatMap(({ text, lines }) =>
    lines.flatMap((line) => [
      ...(meet(line, plot) ? [`"${text}" (${said(line)}) lies over the plot (${said(plot)})`] : []),
      ...bars
        .filter(({ box }) => meet(line, box))
        .map(({ title, box }) => `"${text}" (${said(line)}) lies over the bar "${title}" (${said(box)})`),
    ]),
  );
}

// a layout's lengths are whole 64ths of a pixel (Chromium, WebKit) or 60ths (Firefox)
const same = (a: number, b: number): boolean => Math.abs(a - b) < 0.05;

function misplaced({ words, plot, figure, axis, gridlines }: Chart): string[] {
  const peak = words.find((one) => !one.isHalf);
  const half = words.find((one) => one.isHalf);
  const digits = half?.lines[0];
  const off: string[] = [];
  const wants = (what: string, got: number, want: number): void => {
    if (!same(got, want)) {
      off.push(`${what} is at ${got.toFixed(2)}, want ${want.toFixed(2)}`);
    }
  };
  wants("the plot's left end", plot.left, figure.left);
  wants("the axis' end", axis.right, plot.right);
  for (const line of gridlines) {
    wants("a gridline's end", line.right, plot.right);
  }
  for (const line of peak?.lines ?? []) {
    wants("the end of the peak's words", line.right, plot.right);
  }
  if (half === undefined || digits === undefined) {
    wants("the end of the plot of a chart with no number at its middle line", plot.right, figure.right);
  } else {
    wants("the middle line's number, 4px off the plot,", digits.left, plot.right + 4);
    wants("the end of the middle line's number", digits.right, figure.right);
    wants("the middle of the middle line's number", (half.box.top + half.box.bottom) / 2, (plot.top + plot.bottom) / 2);
  }
  return off;
}

// `planted` is a control's: a rule over the shipped sheet's
async function openOn(browser: Browser, planted = ""): Promise<Page> {
  return openDocument(browser, sweepDocument(readShipped("console") + planted, ""), {
    width: allWidths[0],
    height: defaultHeight,
    touch: false,
    forcedColors: false,
    reducedMotion: false,
  });
}

interface Read {
  readonly at: string;
  readonly chart: Chart;
}

async function readEverywhere(page: Page, example: Example): Promise<Read[]> {
  const reads: Read[] = [];
  for (const surface of surfaces.console) {
    await page.evaluate(
      (markup) => {
        document.body.innerHTML = markup;
      },
      on(surface, example),
    );
    for (const width of allWidths) {
      await page.setViewportSize({ width, height: defaultHeight });
      const charts = await page.evaluate(readCharts);
      reads.push(...charts.map((chart) => ({ at: `on the ${surface.name} at ${String(width)}px`, chart })));
    }
  }
  return reads;
}

const examples = readSweptExamples().filter((example) => example.markup.includes("cui-console-chart-plot"));

const month = (): Example => {
  const found = examples.find((example) => exampleName(example) === "console-chart/month");
  if (found === undefined) {
    throw new Error("no example console-chart/month: name another whose last bars are the highest");
  }
  return found;
};

for (const example of examples) {
  test(`${exampleName(example)}: no words of the scale lie over a bar or the plot, and the gridlines, the axis and the peak's words end where the plot ends, on each surface at each width a look table takes`, async ({
    browser,
  }) => {
    const page = await openOn(browser);
    const reads = await readEverywhere(page, example);
    await page.context().close();
    expect(reads.length).toBeGreaterThanOrEqual(surfaces.console.length * allWidths.length);
    expect(reads.flatMap(({ at, chart }) => covered(chart).map((line) => `${at}: ${line}`))).toEqual([]);
    expect(reads.flatMap(({ at, chart }) => misplaced(chart).map((line) => `${at}: ${line}`))).toEqual([]);
  });
}

// the control: a sweep that reads no words and no bar passes every example having held nothing
test("words of the scale laid over the plot are found, over the bars that they cover too", async ({ browser }) => {
  const page = await openOn(
    browser,
    ".cui-console-chart{position:relative}.cui-console-chart-scale{position:absolute;right:0;top:20px}",
  );
  const lines = (await readEverywhere(page, month())).flatMap(({ at, chart }) =>
    covered(chart).map((line) => `${at}: ${line}`),
  );
  await page.context().close();
  for (const text of ["peak 2293 · Oct 28", "1146"]) {
    expect(lines.join("\n")).toMatch(new RegExp(`on the card dark at 375px: "${text}" .* lies over the plot`));
    expect(lines.join("\n")).toMatch(new RegExp(`on the page at 1920px: "${text}" .* lies over the bar "2293"`));
  }
});

test("a peak's words too long for one line wrap above the plot and lie over nothing", async ({ browser }) => {
  const long = "the most in one day was 2293 events, on Oct 28, the day after the release of the new build of the app";
  const example = { ...month(), markup: month().markup.replace("peak 2293 · Oct 28", long) };
  const page = await openOn(browser);
  const reads = await readEverywhere(page, example);
  await page.context().close();
  const onAPhone = reads.filter(({ at }) => at.endsWith(" at 375px"));
  expect(onAPhone).toHaveLength(surfaces.console.length);
  for (const { chart } of onAPhone) {
    expect(chart.words.find((one) => one.text === long)?.lines.length).toBeGreaterThan(1);
  }
  expect(reads.flatMap(({ at, chart }) => covered(chart).map((line) => `${at}: ${line}`))).toEqual([]);
});
