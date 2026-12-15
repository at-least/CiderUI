import { asc, kit, look } from "../../../browser/harness/look.ts";
import { testflight } from "../../../reference/asc/records/testflight.ts";

const status = ".cui-console-status";
const mark = ".cui-console-status-mark";
const derived = "the dark side derived (tokens.css, decision 18)";

export const table = look(import.meta.dirname, [
  {
    name: "statuses",
    example: "status",
    widths: [1200, 390],
    checks: [
      { target: mark, want: asc(testflight, "status.icon", ["height", "margin-right"]) },
      { target: status, want: asc(testflight, "status.word", ["font-size", "line-height"]) },
      {
        target: status,
        want: kit("the mark and the word on one line, the mark centered on it", {
          display: "inline-flex",
          "align-items": "center",
        }),
      },
      {
        target: status,
        want: kit("the word in the console's label: App Store Connect's older look wrote rgb(51, 51, 51)", {
          color: "oklch(0 0 0 / 0.85)",
        }),
      },
      {
        target: mark,
        want: kit("as wide as App Store Connect's 12px (an asc record reads no width: its text was SF)", {
          "box-width": "12px",
        }),
      },
      {
        target: mark,
        want: kit(
          "the mark in the console's warning label, this example's color: it says look here (tokens.css, fitted to 4.5:1, decision 21; the other colors are the colors case, decision 75), a circle (App Store Connect's glyph's shape is unread)",
          { "background-color": "oklch(0.486 0.112 61.8)", "border-top-left-radius": "50%" },
        ),
      },
    ],
  },
  {
    name: "status detail",
    example: "detail",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-status-detail",
        want: asc(testflight, "status.line", ["font-size", "line-height", "margin-top"]),
      },
      {
        target: ".cui-console-status-detail",
        want: kit("the secondary label, 18px in: under the word, past the mark and its 6px", {
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "padding-left": "18px",
        }),
      },
    ],
  },
  {
    name: "status colors",
    example: "colors",
    widths: [1200],
    checks: [
      {
        target: `.flex > :nth-child(1) ${mark}`,
        want: kit("success: the console's success label (tokens.css), as the warning's is its role's label", {
          "background-color": "oklch(0.385 0.094 150.1)",
        }),
      },
      {
        target: `.flex > :nth-child(2) ${mark}`,
        want: kit(
          "warning: the console's warning label, the color a status had alone before (tokens.css, fitted to 4.5:1, decision 21)",
          { "background-color": "oklch(0.486 0.112 61.8)" },
        ),
      },
      {
        target: `.flex > :nth-child(3) ${mark}`,
        want: kit("error: the console's error label (tokens.css)", { "background-color": "oklch(0.495 0.19 31.5)" }),
      },
      {
        target: `.flex > :nth-child(4) ${mark}`,
        want: kit("info: the console's info label (tokens.css)", { "background-color": "oklch(0.497 0.209 260.5)" }),
      },
    ],
  },
  {
    name: "statuses forced colors",
    example: "status",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: mark,
        want: kit("CanvasText: forced colors would drop the fill and the mark with it", {
          "background-color": "rgb(0, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "statuses dark",
    example: "status",
    dark: true,
    widths: [1200],
    checks: [{ target: mark, want: kit(derived, { "background-color": "oklch(0.885 0.181 94.8)" }) }],
  },
]);
