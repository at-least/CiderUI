import { kit, look, record } from "../../../browser/harness/look.ts";
import { giftcard } from "../../../reference/apple.com/records/giftcard.ts";
import { retail } from "../../../reference/apple.com/records/retail.ts";
import { retailDark } from "../../../reference/apple.com/records/retail-dark.ts";

const input = ".cui-text-field-input";
const label = ".cui-text-field-label";
const errorMessage = ".cui-text-field-error";
const mark = `${errorMessage} svg`;
const prefix = ".cui-text-field-prefix";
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
    name: "field",
    example: "field",
    checks: [
      { target: input, want: kit("no line box under it", { display: "block" }) },
      {
        target: ".cui-text-field",
        want: kit("what its label and prefix are placed against, wherever it sits on a page", { position: "relative" }),
      },
      {
        target: input,
        want: record(retail, "field.input", [
          ...size,
          "color",
          ...padding,
          ...edge,
          "background-color",
          "height",
          "box-sizing",
          "box-height",
          "transition-property",
          "transition-duration",
          "outline-style",
        ]),
      },
      {
        target: input,
        state: "hover",
        want: record(retail, "field.input", ["color", "background-color", "border-top-color"], { state: "hover" }),
      },
      { target: input, state: "focus", want: record(retail, "field.input", [...padding, ...edge], { state: "focus" }) },
      // against the rest probe: focused, the 2px edge takes the padding's pixel, the box unchanged
      { target: input, state: "focus", want: record(retail, "field.input", ["box-height"]) },
      {
        target: input,
        state: "focus",
        want: record(retail, "field.input", ["padding-left", "border-top-width", "border-top-color", "outline-style"], {
          state: "focus+focus-visible",
        }),
      },
      {
        target: label,
        want: record(retail, "field.label", [...size, "color", "position", "top", "left", "white-space"]),
      },
      {
        target: label,
        want: kit(
          "what floats (its place, size, line and tracking) moves in apple.com's 0.125s ease-in, its color at once, where apple.com's `all` eases that too (retail:field.label): the invalid red and Increase Contrast's color are there at once (DESIGN.md decision 25)",
          {
            "transition-property": "top, font-size, line-height, letter-spacing",
            "transition-duration": "0.125s",
            "transition-timing-function": "ease-in",
          },
        ),
      },
      {
        target: label,
        state: "focus",
        on: input,
        want: record(retail, "field.label-floated", [...size, "color", "top", "left"]),
      },
      {
        target: ".cui-text-field",
        want: kit(
          "its own light ground under the translucent input, its corners the input's: it reads in a dark block too, where apple.com shows no field",
          { "background-color": "rgb(255, 255, 255)", "border-top-left-radius": "12px" },
        ),
      },
      {
        target: input,
        want: kit(
          "no margin of its own: apple.com's 14px below each field is the form's spacing, the page's (retail:field.input)",
          {
            "margin-bottom": "0px",
          },
        ),
      },
    ],
  },
  {
    name: "help",
    example: "help",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-text-field-help",
        want: kit(
          "the error message's size and place, in the secondary text: the store's form hints (retail: not one measured alone)",
          {
            "font-size": "12px",
            "line-height": "16px",
            "font-weight": "400",
            color: "rgb(110, 110, 115)",
            "letter-spacing": "-0.126px",
            "margin-top": "8px",
          },
        ),
      },
    ],
  },
  {
    name: "long label",
    example: "long",
    widths: [390],
    checks: [
      {
        target: label,
        want: kit(
          "a long label stops 17px short of the field's end, with an ellipsis, and does not run past the field (apple.com's labels are short: not measured)",
          { "box-width": "356px", "overflow-x": "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" },
        ),
      },
    ],
  },
  {
    name: "filled",
    example: "filled",
    checks: [
      {
        target: input,
        want: record(retail, "field.input-filled", [...padding, ...edge, "color", "background-color"]),
      },
      { target: label, want: record(retail, "field.label-floated", [...size, "color", "top", "left"]) },
    ],
  },
  {
    name: "dark",
    example: "field",
    dark: true,
    checks: [
      { target: input, want: record(retailDark, "field.input", ["color", "background-color", "border-top-color"]) },
      { target: label, want: record(retailDark, "field.label", ["color"]) },
    ],
  },
  {
    name: "error",
    example: "error",
    checks: [
      { target: mark, want: kit("a long message does not squeeze its icon", { "flex-shrink": "0" }) },
      {
        target: input,
        want: record(giftcard, "error", [
          ...size,
          "color",
          "height",
          "border-top-width",
          "border-top-color",
          "border-bottom-color",
          "background-color",
        ]),
      },
      {
        target: input,
        state: "focus",
        want: record(giftcard, "error", [...padding, "border-top-width", "border-top-color", "background-color"], {
          state: "focus",
        }),
      },
      { target: label, want: record(giftcard, "error.label", [...size, "color", "top", "left"]) },
      {
        target: label,
        state: "focus",
        on: input,
        want: kit(
          "its label red focused too: apple.com's keeps the class that makes it so (giftcard:error.label), not read focused",
          { color: "rgb(227, 0, 0)" },
        ),
      },
      { target: errorMessage, want: record(giftcard, "error.message", [...size, "color"]) },
      { target: errorMessage, want: record(giftcard, "error.wrapper", ["margin-top", "display"]) },
      {
        target: errorMessage,
        want: kit("no margin below it: apple.com's 12px is the form's spacing, the page's (giftcard:error.wrapper)", {
          "margin-bottom": "0px",
        }),
      },
      {
        target: mark,
        want: record(giftcard, "error.icon", ["margin-right"], { as: { "margin-right": "padding-right" } }),
      },
      {
        target: mark,
        want: kit(
          "apple.com's mark (U+F312) drawn as ciderui's ALERT: its advance by its ink's height at 12px, its ink 2.75px down the row as apple.com's (reference/icons/ (form)), in the message's red",
          {
            "box-width": "14.046875px",
            "box-height": "11.9375px",
            "margin-top": "2.75px",
            color: "rgb(227, 0, 0)",
          },
        ),
      },
    ],
  },
  {
    name: "error-dark",
    example: "error",
    dark: true,
    checks: [
      {
        target: input,
        want: record(retailDark, "field.error", ["color", "background-color", "border-top-color", "border-top-width"]),
      },
      { target: label, want: record(retailDark, "field.error-label", ["color"]) },
      {
        target: errorMessage,
        want: kit(
          "on the dark block, the fitted dark red (tokens.css: apple.com's #e30000 is below 4.5:1 on black; its forms show no message on a dark page)",
          { color: "rgb(255, 69, 58)" },
        ),
      },
    ],
  },
  {
    name: "disabled",
    example: "disabled",
    checks: [
      {
        target: input,
        want: record(retail, "field.disabled", ["color", "background-color", "border-top-color", "cursor"]),
      },
      { target: label, want: record(retail, "field.disabled-label", ["color"]) },
    ],
  },
  {
    // the gift card's page read at 1600px alone (before its choices)
    name: "disabled-page",
    example: "disabled",
    widths: [1600],
    checks: [
      {
        target: input,
        want: record(giftcard, "field.disabled", [
          ...size,
          "color",
          "background-color",
          "border-top-color",
          "border-top-width",
          "cursor",
          "height",
        ]),
      },
      { target: label, want: record(giftcard, "label.disabled", [...size, "color"]) },
    ],
  },
  {
    name: "disabled-dark",
    example: "disabled",
    dark: true,
    checks: [
      {
        target: input,
        want: record(retailDark, "field.disabled", ["color", "background-color", "border-top-color", "cursor"]),
      },
      { target: label, want: record(retailDark, "field.disabled-label", ["color"]) },
    ],
  },
  {
    name: "disabled with an error",
    example: "disabled-error",
    checks: [
      {
        target: input,
        want: record(retail, "field.disabled", ["color", "background-color", "border-top-color", "cursor"]),
      },
      { target: label, want: record(retail, "field.disabled-label", ["color"]) },
      { target: errorMessage, want: record(giftcard, "error.message", [...size, "color"]) },
    ],
  },
  {
    name: "disabled with an error, dark",
    example: "disabled-error",
    dark: true,
    checks: [
      {
        target: input,
        want: record(retailDark, "field.disabled", ["color", "background-color", "border-top-color", "cursor"]),
      },
      { target: label, want: record(retailDark, "field.disabled-label", ["color"]) },
      {
        target: errorMessage,
        want: kit("the fitted dark red, as under an enabled field", { color: "rgb(255, 69, 58)" }),
      },
    ],
  },
  {
    // read at 1600px alone (the gift card's page enables it at its first width)
    name: "prefix",
    example: "prefix",
    widths: [1600],
    checks: [
      { target: prefix, want: kit("a click on it reaches the input under it", { "pointer-events": "none" }) },
      {
        target: input,
        want: record(giftcard, "prefix.input", [...padding, ...edge, "height", "background-color"]),
      },
      {
        target: input,
        state: "focus",
        want: record(giftcard, "prefix.input", ["padding-left", "border-top-width", "border-top-color"], {
          state: "focus",
        }),
      },
      { target: label, want: record(giftcard, "prefix.label", [...size, "color", "top", "left", "padding-left"]) },
      {
        target: prefix,
        want: record(giftcard, "prefix.currency", [
          "font-size",
          "line-height",
          "color",
          "padding-top",
          "padding-left",
          "padding-right",
          "background-color",
          "border-right-width",
          "border-right-style",
          "border-right-color",
          "border-top-left-radius",
          "border-bottom-left-radius",
          "border-top-right-radius",
          "position",
          "top",
          "left",
          "height",
        ]),
      },
      {
        target: prefix,
        chromiumAlone: "its text's width, which WebKit shapes in Inter a fraction wider",
        want: kit("its text's width and 16px either side, as apple.com's (43.34px in SF: giftcard:prefix.currency)", {
          "box-width": "43.890625px",
        }),
      },
      { target: prefix, want: kit("the fitted letter-spacing", { "letter-spacing": "0.0493px" }) },
    ],
  },
  {
    name: "prefix of more than a sign",
    example: "prefix-words",
    widths: [1200, 390],
    checks: [
      {
        target: `#mobile-prefix`,
        want: kit(
          "a calling code ends short of the value and the label, which start at apple.com's place for a sign (giftcard:prefix.input, prefix.label), 69px and 70px in",
          { "box-left": "0px", "box-width": "60px" },
        ),
      },
      {
        target: `#price-prefix`,
        want: kit("a currency's three characters too", { "box-width": "60px" }),
      },
      {
        target: `#mobile-prefix`,
        want: kit(
          "words wider than the box's room between its paddings run out at both sides alike, in the box's middle",
          {
            display: "flex",
            "justify-content": "center",
          },
        ),
      },
    ],
  },
]);
