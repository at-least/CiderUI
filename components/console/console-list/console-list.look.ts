import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { analytics } from "../../../reference/asc/records/analytics.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const row = ".cui-console-list-row:nth-child(2)";
const derived = "the dark side derived (tokens.css, decision 18)";

export const table = look(import.meta.dirname, [
  {
    name: "list",
    example: "list",
    widths: [1200, 641],
    checks: [
      {
        target: ".cui-console-list-title",
        want: kit("its own line, over what follows it", { display: "block" }),
      },
      {
        target: row,
        want: tb(tokens, {
          "padding-left": "component-DisplayList-groupedGray-contentPaddingInlineDesktop",
          "padding-right": "component-DisplayList-groupedGray-contentPaddingInlineDesktop",
          "min-height": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-minHeight",
          "padding-top": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-paddingBlock",
          "padding-bottom": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-paddingBlock",
        }),
      },
      {
        target: `${row} .cui-console-list-title`,
        want: tb(tokens, {
          "font-size": "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-desktop-textStyle-fontSize",
          "font-weight":
            "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-desktop-textStyle-fontWeight",
          "line-height":
            "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-desktop-textStyle-lineHeight",
          color: "component-DisplayList-anatomy-Item-variant-colorRole-neutral-effect-default-anatomy-Label-color",
        }),
      },
      {
        target: `${row} .cui-console-list-detail`,
        want: kit(
          "the secondary label at 0.76: the toolkit's 0.60 is 3.4:1 on white (tokens.css, decision 21); the body's 13px",
          { color: "oklch(0.359 0.012 285.8 / 0.76)", "font-size": "13px", "line-height": "18px" },
        ),
      },
      {
        target: row,
        pseudo: "::before",
        want: asc(analytics, "table.cell", ["border-bottom-width", "border-bottom-style", "border-bottom-color"]),
      },
      {
        target: row,
        pseudo: "::before",
        want: kit(
          "the line over each row after the first, the table row's (asc analytics:table.cell), from the row's 16px in",
          { left: "16px" },
        ),
      },
      {
        target: ".cui-console-list-row:first-child",
        pseudo: "::before",
        want: kit("no hairline over the first row", { content: "none" }),
      },
      {
        target: ".cui-console-list",
        want: kit("the group the console card's gray and corners", {
          "background-color": "oklch(0.968 0.001 286.4)",
          "border-top-left-radius": "10px",
        }),
      },
      {
        target: row,
        state: "hover",
        want: kit("a row is no link and does not fill", { "background-color": "rgba(0, 0, 0, 0)" }),
      },
    ],
  },
  {
    name: "list phone",
    example: "list",
    widths: [640, 390],
    checks: [
      {
        target: `${row} .cui-console-list-title`,
        want: tb(tokens, {
          "font-size": "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-mobile-textStyle-fontSize",
          "font-weight":
            "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-mobile-textStyle-fontWeight",
          "line-height":
            "component-DisplayList-anatomy-Item-anatomy-Label-variant-pageScale-mobile-textStyle-lineHeight",
        }),
      },
      {
        target: row,
        want: tb(tokens, { "padding-left": "component-DisplayList-groupedGray-contentPaddingInlineMobile" }),
      },
    ],
  },
  {
    name: "list forced colors",
    example: "list",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: ".cui-console-list",
        want: kit("in forced colors, which strip its ground, an outline holds the list's edge", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
      {
        target: row,
        pseudo: "::before",
        want: kit("the line between rows CanvasText: forced colors draws a border in the text's color", {
          "border-bottom-color": "rgb(0, 0, 0)",
          "border-bottom-width": "1px",
        }),
      },
    ],
  },
  {
    name: "list content",
    example: "content",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-list-row",
        want: kit(
          "a row holding the page's own content after its label: a row's 16px in, 7px above, 44px at least, no fill of its own",
          {
            "padding-left": "16px",
            "padding-top": "7px",
            "min-height": "44px",
            "background-color": "rgba(0, 0, 0, 0)",
          },
        ),
      },
    ],
  },
  {
    name: "list parts",
    example: "parts",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-prose pre",
        want: kit("a listing in a row on the page's white, as in a card: gray on the list's gray draws no box", {
          "background-color": "oklch(1 0 0)",
        }),
      },
      {
        target: ".cui-console-prose blockquote",
        want: kit("a quote in a row on the page's white, as in a card", { "background-color": "oklch(1 0 0)" }),
      },
      {
        target: ".cui-console-chart-scale",
        want: kit("a chart's scale in a row on the list, with no ground of its own, as on a card", {
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: ".cui-console-chart-mark",
        want: kit("the line round a mark in a row the list's ground, as a card's", {
          stroke: "oklch(0.968 0.001 286.4)",
        }),
      },
    ],
  },
  {
    name: "list dark",
    example: "list",
    dark: true,
    widths: [1200],
    checks: [
      { target: ".cui-console-list", want: kit(derived, { "background-color": "oklch(0.227 0.004 286.1)" }) },
      { target: `${row} .cui-console-list-title`, want: kit(derived, { color: "oklch(1 0 0 / 0.85)" }) },
      {
        target: row,
        pseudo: "::before",
        want: kit(derived, { "border-bottom-color": "oklch(0.879 0.015 286.1 / 0.13)" }),
      },
    ],
  },
]);
