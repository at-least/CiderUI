import { asc, kit, look } from "../../../browser/harness/look.ts";
import { analytics } from "../../../reference/asc/records/analytics.ts";

const chart = ".cui-console-chart";
const derived = "the dark side derived (tokens.css, decision 18)";

export const table = look(import.meta.dirname, [
  {
    name: "chart",
    example: "chart",
    widths: [1200, 390],
    checks: [
      { target: `${chart}-grid`, want: asc(analytics, "chart.grid", ["stroke-width"]) },
      { target: `${chart}-scale`, want: asc(analytics, "chart.y", ["font-size", "font-weight"]) },
      { target: `${chart}-axis`, want: asc(analytics, "chart.x", ["font-size", "font-weight"]) },
      {
        target: `${chart}-grid`,
        want: kit("the tertiary hairline, where App Store Connect's is rgb(214, 214, 214)", {
          stroke: "oklch(0.359 0.012 285.8 / 0.13)",
        }),
      },
      {
        target: `${chart}-grid line:nth-child(2)`,
        want: kit(
          "the kit's gridlines where its scale labels them, the plot's top and middle: the middle one under the half scale",
          { "box-y": "70px" },
        ),
      },
      {
        target: `${chart}-scale`,
        want: kit(
          "the fitted secondary label (App Store Connect's rgb(136, 136, 136) is 3.5:1 on white, decision 21) on the ground, at the plot's trailing top (the HIG keeps the leading edge clean)",
          { color: "oklch(0.359 0.012 285.8 / 0.76)", "background-color": "oklch(1 0 0)", right: "0px", top: "0px" },
        ),
      },
      {
        target: `${chart}-scale[data-at="half"]`,
        want: kit("the half scale on the middle gridline", { "box-top": "63.5px" }),
      },
      {
        target: `${chart}-axis`,
        want: kit("the first and last labels at the plot's ends, 6px under it, the fitted secondary label", {
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "margin-top": "6px",
          "justify-content": "space-between",
        }),
      },
      {
        target: `${chart}-mark`,
        want: kit("a 1px line of the ground round each mark: stacked marks stand apart (the HIG's Color)", {
          stroke: "oklch(1 0 0)",
          "stroke-width": "1px",
        }),
      },
      {
        target: `${chart}-mark`,
        want: kit(
          "the class owns its color: the toolkit's theme blue (tokens.css, decision 18), never a fill of the page's — a consumer once filled its bars with the site set's blue",
          { fill: "oklch(0.542 0.162 251.9)" },
        ),
      },
      {
        target: `${chart}-svg`,
        want: kit("its height the kit's, the svg's 140 (decision 117)", { "box-height": "140px", display: "block" }),
      },
      {
        target: `${chart}-svg`,
        want: kit("as wide as its plot", { "box-width": { 1200: "576px", 390: "390px" } }),
      },
      {
        target: `${chart}-svg`,
        want: kit("positioned, after the grid: its marks paint over the gridlines", { position: "relative" }),
      },
      {
        target: `${chart}-grid`,
        want: kit("the top gridline drawn whole: at y 0, half its stroke is above the plot", {
          "overflow-y": "visible",
        }),
      },
    ],
  },
  {
    name: "chart of a small count beside a large one",
    example: "low",
    widths: [1200, 390],
    checks: [
      {
        target: `${chart}-bar:last-of-type ${chart}-mark`,
        want: kit("one unit high, and no line of the ground round it, which would cover it whole", {
          "box-height": "1px",
          stroke: "none",
          fill: "oklch(0.542 0.162 251.9)",
        }),
      },
      {
        target: `${chart}-bar:first-of-type ${chart}-mark`,
        want: kit("the large one's line stays", { "box-height": "136px", stroke: "oklch(1 0 0)" }),
      },
    ],
  },
  {
    name: "chart of many bars",
    example: "dense",
    widths: [1200, 390],
    checks: [
      {
        target: `${chart}-mark`,
        want: kit(
          "four fifths of its slot, the gap a share of it that sets it apart at any width of the plot, where the line of the ground would cover half of it on a phone",
          { "box-width": { 1200: "2.875px", 390: "1.9375px" }, stroke: "none" },
        ),
      },
    ],
  },
  {
    name: "chart hover",
    example: "chart",
    widths: [1200],
    checks: [
      {
        target: `${chart}-bar:last-of-type ${chart}-mark`,
        state: "hover",
        on: `${chart}-bar:last-of-type`,
        want: kit(
          "the only cue naming the bar under the pointer, at once: no date pill to read (ASC's chart hover), no motion (the HIG's feedback)",
          { opacity: "0.85" },
        ),
      },
    ],
  },
  {
    name: "chart in a card",
    example: "card",
    widths: [1200],
    checks: [
      {
        target: `${chart}-svg`,
        want: kit("a mark on the edge of the plot is not clipped", { "overflow-y": "visible" }),
      },
      {
        target: `${chart}-mark`,
        want: kit("in a card, the line round a mark is the card's ground", { stroke: "oklch(0.968 0.001 286.4)" }),
      },
      {
        target: `${chart}-scale`,
        want: kit("in a card, the scale on the card's ground", { "background-color": "oklch(0.968 0.001 286.4)" }),
      },
    ],
  },
  {
    name: "chart empty",
    example: "empty",
    widths: [1200],
    checks: [
      {
        target: `${chart}-empty`,
        want: kit("centered on the plot, 13px, the secondary label", {
          "font-size": "13px",
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "box-top": "0px",
          "box-height": "140px",
          "align-items": "center",
          "justify-content": "center",
        }),
      },
    ],
  },
  {
    name: "chart dark",
    example: "chart",
    dark: true,
    widths: [1200],
    checks: [
      { target: `${chart}-grid`, want: kit(derived, { stroke: "oklch(0.879 0.015 286.1 / 0.13)" }) },
      {
        target: `${chart}-scale`,
        want: kit(derived, { color: "oklch(0.879 0.015 286.1 / 0.63)", "background-color": "oklch(0 0 0)" }),
      },
      { target: `${chart}-mark`, want: kit(derived, { fill: "oklch(0.512 0.203 260.5)" }) },
    ],
  },
  {
    name: "chart of a small count beside a large one, dark",
    example: "low",
    dark: true,
    widths: [1200, 390],
    checks: [
      {
        target: `${chart}-bar:last-of-type ${chart}-mark`,
        want: kit("one unit high, and no line of the ground round it, as in light", {
          "box-height": "1px",
          stroke: "none",
          fill: "oklch(0.512 0.203 260.5)",
        }),
      },
      {
        target: `${chart}-bar:first-of-type ${chart}-mark`,
        want: kit("the large one's line stays, the dark ground's", { "box-height": "136px", stroke: "oklch(0 0 0)" }),
      },
    ],
  },
]);
