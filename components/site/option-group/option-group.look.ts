import { kit, look, record } from "../../../browser/harness/look.ts";
import { buy } from "../../../reference/apple.com/records/buy.ts";
import { buyTw } from "../../../reference/apple.com/records/buy-tw.ts";

const input = ".cui-option-group-input";
const label = ".cui-option-group-label";
const size = ["font-size", "line-height", "font-weight"];
const padding = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
const edge = [
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-color",
  "border-top-left-radius",
];

export const table = look(import.meta.dirname, [
  {
    name: "zh-hant",
    example: "option",
    lang: "zh-Hant",
    checks: [
      { target: ".cui-option-group-title", want: record(buyTw, "option.title", ["line-height", "letter-spacing"]) },
    ],
  },
  {
    name: "option",
    example: "option",
    widths: [1600, 1200, 900, 390],
    checks: [
      {
        target: label,
        want: record(buy, "option", [
          ...size,
          "color",
          ...padding,
          ...edge,
          "background-color",
          "min-height",
          "transition-property",
          "transition-duration",
        ]),
      },
      {
        target: label,
        state: "hover",
        // the radio lies over the tile and takes the pointer (the pointer case)
        on: input,
        want: record(buy, "option", ["background-color", "border-top-color", "color"], { state: "hover" }),
      },
      {
        target: label,
        state: "focus",
        on: input,
        want: record(buy, "option.focus", ["outline-style", "outline-width", "outline-color", "outline-offset"], {
          state: "focus-visible",
        }),
      },
      {
        target: input,
        want: record(buy, "option.input", [
          "position",
          "top",
          "left",
          "opacity",
          "margin-top",
          "margin-left",
          "display",
        ]),
      },
      { target: ".cui-option-group-title", want: record(buy, "option.title", size) },
      {
        target: ".cui-option-group-title",
        want: kit("at the tile's start, 16px in (its edge and padding), the system font's letter-spacing", {
          "letter-spacing": "0.0493px",
          "box-x": "16px",
        }),
      },
      {
        target: ".cui-option-group",
        want: kit(
          "its own light ground, the label's corners, as a field's; no margin above (apple.com's 14px, the form's spacing, buy:option.box)",
          { "background-color": "rgb(255, 255, 255)", "border-top-left-radius": "12px", "margin-top": "0px" },
        ),
      },
      {
        target: label,
        want: kit("its title centered down the tile (apple.com's a flex column holding the row)", {
          display: "flex",
          "flex-direction": "row",
          "align-items": "center",
        }),
      },
    ],
  },
  {
    name: "checked",
    example: "checked",
    widths: [1600, 1200, 900, 390],
    checks: [
      {
        target: label,
        want: record(buy, "option.checked", [
          ...size,
          "color",
          ...padding,
          ...edge,
          "background-color",
          "min-height",
          "box-height",
        ]),
      },
      { target: ".cui-option-group-detail", want: record(buy, "option.detail", [...size, "display", "margin-top"]) },
      {
        target: ".cui-option-group-title",
        want: kit("the rest of the row: nothing beside it", {
          "box-width": { 1600: "1568px", 1200: "1168px", 900: "868px", 390: "358px" },
        }),
      },
    ],
  },
  {
    name: "dark",
    example: "option",
    dark: true,
    checks: [
      {
        target: label,
        want: kit("light in a dark block, as a field (apple.com shows options on light pages alone)", {
          color: "rgb(29, 29, 31)",
          "background-color": "rgba(255, 255, 255, 0.8)",
          "border-top-color": "rgb(134, 134, 139)",
        }),
      },
    ],
  },
  {
    name: "disabled",
    example: "disabled",
    widths: [1200],
    checks: [
      {
        target: label,
        want: kit(
          "disabled, dimmed to 0.42 with its rest edge: apple.com's buy page, read 2026-10-31 (its disabled tiles 0.42, the base rule; a whole disabled step keeps 1, the page's choice)",
          { opacity: "0.42", "border-top-color": "rgb(134, 134, 139)" },
        ),
      },
      {
        target: input,
        want: kit("disabled, the arrow (apple.com's disabled tiles' labels default)", { cursor: "default" }),
      },
    ],
  },
  {
    name: "disabled checked",
    example: "disabled-checked",
    widths: [1200],
    checks: [
      {
        target: label,
        want: kit(
          "chosen and disabled, dimmed, its 2px edge the rest one's gray: the disabled rule after the checked one, as apple.com's are ordered",
          { opacity: "0.42", "border-top-color": "rgb(134, 134, 139)", "border-top-width": "2px" },
        ),
      },
    ],
  },
  {
    name: "pointer",
    example: "option",
    widths: [1200],
    checks: [
      {
        target: ".cui-option-group",
        want: kit("relative: the ground its input is placed against", { position: "relative" }),
      },
      {
        target: input,
        want: kit(
          "the pointer over a tile, apple.com's (its enabled tiles' labels and inputs pointer, read 2026-10-31); the input over the tile takes it",
          { cursor: "pointer" },
        ),
      },
      {
        target: label,
        want: kit(
          "the radio over the whole tile: the pointer finds it at the tile's corners and middle, so it takes the click",
          {
            hit: "input.cui-option-group-input input.cui-option-group-input input.cui-option-group-input input.cui-option-group-input input.cui-option-group-input",
          },
        ),
      },
    ],
  },
]);
