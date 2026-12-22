import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { button } from "../../../reference/asc/records/button.ts";
import { hoverButton } from "../../../reference/asc/records/hover-button.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const gray = ".flex > :nth-child(1)";
const filled = ".flex > :nth-child(2)";
const plain = ".flex > :nth-child(3)";
const red = ".flex > :nth-child(4)";
const redFilled = ".flex > :nth-child(5)";
const redPlain = ".flex > :nth-child(6)";

export const table = look(import.meta.dirname, [
  {
    name: "variants",
    example: "variants",
    widths: [1600, 1200, 390],
    checks: [
      {
        target: gray,
        want: asc(button, "button", [
          "box-height",
          "font-size",
          "line-height",
          "font-weight",
          "letter-spacing",
          "color",
          "background-color",
          "padding-left",
          "padding-right",
          "border-top-left-radius",
          "border-top-width",
          "min-width",
          "column-gap",
          "text-align",
          "text-decoration-line",
          "cursor",
          "transition-duration",
          "box-shadow",
        ]),
      },
      { target: gray, state: "hover", want: asc(hoverButton, "button", ["background-color", "color", "cursor"]) },
      {
        target: gray,
        state: "press",
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-neutral-effect-press-variant-gray-backgroundColor",
          color: "component-Button-variant-colorRole-neutral-effect-press-variant-gray-color",
        }),
      },
      {
        target: filled,
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-brand-effect-default-variant-filled-backgroundColor",
          color: "component-Button-variant-colorRole-brand-effect-default-variant-filled-color",
        }),
      },
      {
        target: filled,
        state: "hover",
        want: kit(
          "the filled blue hovered a step darker, blue-600: white on the toolkit's lighter blue is 3.9:1, fitted to 4.5:1 (tokens.css, decision 21)",
          {
            "background-color": "oklch(0.497 0.209 260.5)",
          },
        ),
      },
      {
        target: filled,
        state: "press",
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-brand-effect-press-variant-filled-backgroundColor",
          color: "component-Button-variant-colorRole-brand-effect-press-variant-filled-color",
        }),
      },
      {
        target: plain,
        want: kit("no fill: transparent, where the toolkit writes its transparent white, the same nothing", {
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: plain,
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-brand-effect-default-variant-plain-color",
          "padding-left": "component-Button-variant-variant-plain-paddingInlineStart",
          "padding-right": "component-Button-variant-variant-plain-paddingInlineEnd",
          "min-width": "component-Button-anatomy-label-variant-variant-plain-minWidth",
        }),
      },
      {
        target: plain,
        state: "hover",
        want: kit(
          "the brand's label hovered a step darker, blue-600: the toolkit's lighter blue is 3.5:1 on white, fitted to 4.5:1 (tokens.css, decision 21)",
          {
            color: "oklch(0.497 0.209 260.5)",
          },
        ),
      },
      {
        target: plain,
        state: "press",
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-brand-effect-press-variant-plain-color",
        }),
      },
      {
        target: red,
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-error-effect-default-variant-gray-backgroundColor",
        }),
      },
      {
        target: red,
        want: kit("the red label red-700: the toolkit's is 3.6:1 on white, fitted to 4.5:1 (tokens.css, decision 21)", {
          color: "oklch(0.495 0.19 31.5)",
        }),
      },
      {
        target: red,
        state: "hover",
        want: kit(
          "red-700 hovered too: the toolkit's lighter red is 2.9:1 on white, fitted to 4.5:1 (tokens.css, decision 21)",
          {
            color: "oklch(0.495 0.19 31.5)",
          },
        ),
      },
      {
        target: red,
        state: "hover",
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-error-effect-hover-variant-gray-backgroundColor",
        }),
      },
      {
        target: red,
        state: "press",
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-error-effect-press-variant-gray-backgroundColor",
        }),
      },
      {
        target: red,
        state: "press",
        want: kit("red-700 pressed too: the toolkit's is lighter, fitted to 4.5:1 (tokens.css, decision 21)", {
          color: "oklch(0.495 0.19 31.5)",
        }),
      },
      {
        target: redFilled,
        want: kit(
          "the red fill red-700: white on the toolkit's red is 3.3:1, fitted to 4.5:1 (tokens.css, decision 21)",
          {
            "background-color": "oklch(0.495 0.19 31.5)",
            color: "oklch(1 0 0 / 0.95)",
          },
        ),
      },
      {
        target: redFilled,
        state: "hover",
        want: kit("hovered red-800, a step darker: fitted to 4.5:1 (tokens.css, decision 21)", {
          "background-color": "oklch(0.378 0.147 29.3)",
        }),
      },
      {
        target: redFilled,
        state: "hover",
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-error-effect-hover-variant-filled-color",
        }),
      },
      {
        target: redFilled,
        state: "press",
        want: kit("pressed red-800 too: the toolkit's is lighter, fitted to 4.5:1 (tokens.css, decision 21)", {
          "background-color": "oklch(0.378 0.147 29.3)",
        }),
      },
      {
        target: redFilled,
        state: "press",
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-error-effect-press-variant-filled-color",
        }),
      },
      {
        target: redPlain,
        want: kit("the red label red-700, no fill: fitted to 4.5:1 (tokens.css, decision 21)", {
          color: "oklch(0.495 0.19 31.5)",
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: redPlain,
        state: "hover",
        want: kit("hovered, red-700, no fill: fitted to 4.5:1 (tokens.css, decision 21)", {
          color: "oklch(0.495 0.19 31.5)",
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: redPlain,
        state: "press",
        want: kit("pressed, red-700, no fill: fitted to 4.5:1 (tokens.css, decision 21)", {
          color: "oklch(0.495 0.19 31.5)",
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "alone",
    example: "alone",
    widths: [1200],
    checks: [
      { target: ".cui-console-button", want: asc(button, "button", ["display", "vertical-align", "white-space"]) },
    ],
  },
  {
    name: "in a row",
    example: "row",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-button",
        want: kit(
          "a control keeps its size beside a field that fills the row: its label stays on one line in its 30px (squashed, the label wrapped out of it; the media project wrote shrink-0 on seven buttons); its white-space App Store Connect's normal",
          {
            "flex-shrink": "0",
            "box-height": "30px",
            "white-space": "normal",
          },
        ),
      },
      {
        target: ".cui-console-button",
        chromiumAlone: "as wide as its label, which WebKit shapes in Inter a fraction wider",
        want: kit("as wide as its label", { "box-width": "118.21875px" }),
      },
    ],
  },
  {
    name: "disabled",
    example: "disabled",
    widths: [1200],
    checks: [
      {
        target: gray,
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-neutral-effect-disabled-variant-gray-backgroundColor",
          color: "component-Button-variant-colorRole-neutral-effect-disabled-variant-gray-color",
        }),
      },
      {
        target: filled,
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-brand-effect-disabled-variant-filled-backgroundColor",
          color: "component-Button-variant-colorRole-brand-effect-disabled-variant-filled-color",
        }),
      },
      {
        target: plain,
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-brand-effect-disabled-variant-plain-color",
        }),
      },
      {
        target: red,
        want: tb(tokens, {
          color: "component-Button-variant-colorRole-error-effect-disabled-variant-gray-color",
        }),
      },
      {
        target: gray,
        want: kit("no pointer over a disabled button", {
          cursor: "default",
        }),
      },
      {
        target: gray,
        state: "hover",
        want: kit("hovered, a disabled button stays as it is", {
          "background-color": "oklch(0.575 0.012 286 / 0.12)",
          color: "oklch(0.359 0.012 285.8 / 0.39)",
        }),
      },
    ],
  },
  {
    name: "aria-disabled",
    example: "aria-disabled",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-button",
        want: tb(tokens, {
          "background-color": "component-Button-variant-colorRole-neutral-effect-disabled-variant-gray-backgroundColor",
          color: "component-Button-variant-colorRole-neutral-effect-disabled-variant-gray-color",
        }),
      },
      {
        target: ".cui-console-button",
        want: kit("a link marked disabled: no pointer, as a disabled button", {
          cursor: "default",
        }),
      },
    ],
  },
  {
    name: "sizes",
    example: "sizes",
    widths: [1200],
    checks: [
      {
        target: '[data-size="sm"]',
        want: tb(tokens, {
          "box-height": "component-Button-variant-controlSize-sm-blockSize",
          "padding-left": "component-Button-variant-controlSize-sm-paddingInlineStart",
          "padding-right": "component-Button-variant-controlSize-sm-paddingInlineEnd",
          "border-top-left-radius": "component-Button-variant-controlShape-roundedRect-controlSize-sm-borderRadius",
          "column-gap": "component-Button-variant-controlSize-sm-gap",
          "min-width": "component-Button-variant-controlSize-sm-minWidth",
        }),
      },
      {
        target: ".flex > :nth-child(2)",
        want: tb(tokens, {
          "box-height": "component-Button-variant-controlSize-md-blockSize",
          "padding-left": "component-Button-variant-controlSize-md-paddingInlineStart",
          "padding-right": "component-Button-variant-controlSize-md-paddingInlineEnd",
          "border-top-left-radius": "component-Button-variant-controlShape-roundedRect-controlSize-md-borderRadius",
          "column-gap": "component-Button-variant-controlSize-md-gap",
          "min-width": "component-Button-variant-controlSize-md-minWidth",
        }),
      },
      {
        target: '[data-size="lg"]',
        want: tb(tokens, {
          "box-height": "component-Button-variant-controlSize-lg-blockSize",
          "padding-left": "component-Button-variant-controlSize-lg-paddingInlineStart",
          "padding-right": "component-Button-variant-controlSize-lg-paddingInlineEnd",
          "border-top-left-radius": "component-Button-variant-controlShape-roundedRect-controlSize-lg-borderRadius",
          "column-gap": "component-Button-variant-controlSize-lg-gap",
          "min-width": "component-Button-variant-controlSize-lg-minWidth",
        }),
      },
      {
        target: '[data-size="sm"]',
        want: tb(tokens, {
          "font-size": "component-Tabs-variant-controlSize-sm-textStyle-fontSize",
          "line-height": "component-Tabs-variant-controlSize-sm-textStyle-lineHeight",
          "font-weight": "component-Tabs-variant-controlSize-sm-textStyle-fontWeight",
        }),
      },
      {
        target: '[data-size="lg"]',
        want: tb(tokens, {
          "font-size": "component-Tabs-variant-controlSize-lg-textStyle-fontSize",
          "line-height": "component-Tabs-variant-controlSize-lg-textStyle-lineHeight",
          "font-weight": "component-Tabs-variant-controlSize-lg-textStyle-fontWeight",
        }),
      },
    ],
  },
  {
    name: "icon",
    example: "icon",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-button-icon",
        want: tb(tokens, {
          "box-height": "component-Button-variant-controlSize-md-blockSize",
          "box-width": "component-Button-variant-controlSize-md-minWidth",
          "font-size": "component-Button-anatomy-artStart-withoutLabel-controlSize-md-fontSize",
        }),
      },
      {
        target: ".cui-console-button-icon svg",
        want: tb(tokens, {
          "box-height": "component-Button-anatomy-artStart-withoutLabel-controlSize-md-fontSize",
          "box-width": "component-Button-anatomy-artStart-withoutLabel-controlSize-md-fontSize",
        }),
      },
    ],
  },
  {
    name: "icon sizes",
    example: "icon-sizes",
    widths: [1200],
    checks: [
      {
        target: '[data-size="sm"]',
        want: tb(tokens, {
          "font-size": "component-Button-anatomy-artStart-withoutLabel-controlSize-sm-fontSize",
        }),
      },
      {
        target: '[data-size="lg"]',
        want: tb(tokens, {
          "font-size": "component-Button-anatomy-artStart-withoutLabel-controlSize-lg-fontSize",
        }),
      },
    ],
  },
  {
    name: "touch target",
    example: "icon",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-console-button-icon",
        want: kit(
          "an icon button 44px square on a touch screen, the HIG's 44pt (Accessibility, Mobility): a target drawn round a 30px button covered its neighbour's, 8px away",
          {
            "box-width": "44px",
            "box-height": "44px",
          },
        ),
      },
    ],
  },
  {
    name: "touch sizes",
    example: "sizes",
    touch: true,
    widths: [390],
    checks: [
      {
        target: '[data-size="sm"]',
        want: kit("the small button 44px tall on a touch screen too, the HIG's 44pt (Accessibility, Mobility)", {
          "box-height": "44px",
        }),
      },
    ],
  },
  {
    name: "dark",
    example: "variants",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: gray,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          "background-color": "oklch(0.71 0.019 285.9 / 0.12)",
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
      {
        target: filled,
        want: kit(
          "the dark blue fill dark blue-400: white on the derived blue-600 is 2.7:1, fitted to 4.5:1 (tokens.css, decision 21)",
          {
            "background-color": "oklch(0.512 0.203 260.5)",
            color: "oklch(1 0 0 / 0.95)",
          },
        ),
      },
      {
        target: plain,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          color: "oklch(0.683 0.167 256.6)",
        }),
      },
      {
        target: red,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          color: "oklch(0.706 0.184 29.4)",
        }),
      },
      {
        target: redFilled,
        want: kit("the dark red fill dark red-300: fitted to 4.5:1 (tokens.css, decision 21)", {
          "background-color": "oklch(0.5 0.186 31.4)",
        }),
      },
    ],
  },
  {
    name: "button forced colors",
    example: "variants",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: gray,
        want: kit(
          "in forced colors, which strip its fill, a line holds the gray button's edge: a border, as its outline is the focus ring",
          {
            "border-top-width": "1px",
            "border-top-style": "solid",
            "border-top-color": "rgb(0, 0, 0)",
          },
        ),
      },
      {
        target: filled,
        want: kit("the filled button's too", {
          "border-top-width": "1px",
          "border-top-style": "solid",
          "border-top-color": "rgb(0, 0, 0)",
        }),
      },
      { target: plain, want: kit("a plain button is its words, and draws no edge", { "border-top-width": "0px" }) },
    ],
  },
  {
    name: "button disabled forced colors",
    example: "disabled",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: gray,
        want: kit("a disabled button's edge GrayText, as its words are", {
          "border-top-width": "1px",
          "border-top-style": "solid",
          "border-top-color": "rgb(96, 0, 0)",
        }),
      },
      { target: gray, want: kit("a disabled button's words GrayText", { color: "rgb(96, 0, 0)" }) },
    ],
  },
  {
    name: "button aria-disabled forced colors",
    example: "aria-disabled",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: ".cui-console-button",
        want: kit("a link marked disabled edged as a disabled button, in GrayText", {
          "border-top-width": "1px",
          "border-top-style": "solid",
          "border-top-color": "rgb(96, 0, 0)",
        }),
      },
      {
        target: ".cui-console-button",
        want: kit("its words GrayText too: the browser draws a link's in the theme's link color, disabled or not", {
          color: "rgb(96, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "button focus",
    example: "variants",
    widths: [1200],
    checks: [
      {
        target: gray,
        state: "focus",
        want: kit(
          "the gray button focused from the keyboard, base.css's ring, as every control's (rule 9): 2px of the accent, 3px off its edge, where the toolkit draws 3px of its role at 0.15 a pixel off, 1.4:1 on white",
          {
            "outline-style": "solid",
            "outline-color": "rgb(0, 113, 227)",
            "outline-width": "2px",
            "outline-offset": "3px",
          },
        ),
      },
      {
        target: filled,
        state: "focus",
        want: kit("the filled button's the same ring, the page showing between it and the fill", {
          "outline-style": "solid",
          "outline-color": "rgb(0, 113, 227)",
          "outline-width": "2px",
          "outline-offset": "3px",
        }),
      },
      {
        target: plain,
        state: "focus",
        want: kit("the plain button's the same ring, round its label alone", {
          "outline-style": "solid",
          "outline-color": "rgb(0, 113, 227)",
          "outline-width": "2px",
          "outline-offset": "3px",
        }),
      },
    ],
  },
]);
