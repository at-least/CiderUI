import { kit, look, record, tb } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const off = "label:nth-child(1)";
const on = "label:nth-child(2)";
const disabled = "label:nth-child(3)";
const disabledOn = "label:nth-child(4)";
const box = ".cui-console-checkbox-box";

export const table = look(import.meta.dirname, [
  {
    name: "checkbox",
    example: "checkbox",
    widths: [1200, 390],
    checks: [
      {
        target: `${off} ${box}`,
        want: tb(tokens, {
          "box-width": "component-Checkbox-variant-controlSize-md-size",
          "box-height": "component-Checkbox-variant-controlSize-md-size",
          "border-top-left-radius": "component-Checkbox-variant-controlSize-md-borderRadius",
          "border-top-width": "component-Checkbox-variant-controlSize-md-effect-default-state-off-border-width",
          "border-top-style": "component-Checkbox-variant-controlSize-md-effect-default-state-off-border-style",
        }),
      },
      {
        target: off,
        want: tb(tokens, {
          "column-gap": "component-Label-anatomy-checkbox-variant-controlSize-md-inline-on-gap",
          "font-size": "component-Label-variant-controlSize-md-inline-on-textStyle-fontSize",
          "line-height": "component-Label-variant-controlSize-md-inline-on-textStyle-lineHeight",
          "font-weight": "component-Label-variant-controlSize-md-inline-on-textStyle-fontWeight",
          color: "component-Label-color",
        }),
      },
      {
        target: `${off} ${box}`,
        want: kit(
          "its edge the field's, coolGray-800 at 0.58 (3:1; the toolkit's 0.18 is 1.4:1: tokens.css, decision 21), on white",
          { "border-top-color": "oklch(0.359 0.012 285.8 / 0.58)", "background-color": "oklch(1 0 0)" },
        ),
      },
      {
        target: `${on} ${box}`,
        want: kit(
          "checked, the brand's flat blue, its edge gone: the toolkit's is a gradient around it under a shadow",
          { "background-color": "oklch(0.542 0.162 251.9)", "border-top-color": "rgba(0, 0, 0, 0)" },
        ),
      },
      {
        target: `${on} ${box} svg:first-child`,
        want: kit("checked, Lucide's check, white, 11px", {
          visibility: "visible",
          color: "oklch(1 0 0 / 0.95)",
          "box-width": "11px",
        }),
      },
      { target: `${off} ${box} svg:first-child`, want: kit("unchecked, no check", { visibility: "hidden" }) },
      {
        target: `${disabled} ${box}`,
        want: tb(tokens, {
          "background-color": "component-Checkbox-variant-effect-disabled-backgroundColor",
          "border-top-color": "component-Checkbox-variant-controlSize-md-effect-disabled-state-off-border-color",
        }),
      },
      {
        target: disabled,
        want: kit("a disabled checkbox's label the disabled label", { color: "oklch(0.359 0.012 285.8 / 0.39)" }),
      },
      {
        target: `${disabledOn} ${box}`,
        want: tb(tokens, { "background-color": "component-Checkbox-variant-effect-disabled-backgroundColor" }),
      },
      {
        target: `${disabledOn} ${box}`,
        want: kit("checked and disabled, the box of a disabled one and not the brand's blue: its edge is back", {
          "border-top-color": "oklch(0.359 0.012 285.8 / 0.13)",
        }),
      },
      {
        target: `${disabledOn} ${box} svg:first-child`,
        want: kit("checked and disabled, its check still there, in the disabled label", {
          visibility: "visible",
          color: "oklch(0.359 0.012 285.8 / 0.39)",
        }),
      },
      {
        target: `${off} .cui-console-checkbox-input`,
        want: kit("the input transparent, the box's size, over it", {
          opacity: "0",
          "box-width": "15px",
          "box-height": "15px",
          "box-left": "0px",
          "box-top": "1.5px",
        }),
      },
      {
        target: `${off} ${box}`,
        want: kit("the box where its input is", { "box-left": "0px", "box-top": "1.5px" }),
      },
    ],
  },
  {
    name: "checkbox indeterminate",
    example: "checkbox",
    widths: [1200],
    inputs: [
      { indeterminate: `${off} .cui-console-checkbox-input` },
      { indeterminate: `${on} .cui-console-checkbox-input` },
    ],
    checks: [
      {
        target: `${off} ${box}`,
        want: kit(
          "indeterminate (a select-all over a selection in part, set by the page's script), the brand's flat blue as checked, its edge gone",
          { "background-color": "oklch(0.542 0.162 251.9)", "border-top-color": "rgba(0, 0, 0, 0)" },
        ),
      },
      {
        target: `${off} ${box} svg:last-child`,
        want: kit("indeterminate, Lucide's minus, white, which ConsoleCheckbox writes for it", {
          visibility: "visible",
          color: "oklch(1 0 0 / 0.95)",
        }),
      },
      { target: `${off} ${box} svg:first-child`, want: kit("indeterminate, no check", { visibility: "hidden" }) },
      {
        target: `${on} ${box} svg:first-child`,
        want: kit("checked and indeterminate, the minus and not the check: the state is in part", {
          visibility: "hidden",
        }),
      },
      {
        target: `${on} ${box} svg:last-child`,
        want: kit("checked and indeterminate, the minus", { visibility: "visible" }),
      },
    ],
  },
  {
    name: "checkbox focus",
    example: "checkbox",
    widths: [1200],
    checks: [
      {
        target: `${off} ${box}`,
        state: "focus",
        on: `${off} .cui-console-checkbox-input`,
        want: record(home, "button", ["outline-style", "outline-color", "outline-width", "outline-offset"], {
          state: "focus-visible",
        }),
      },
    ],
  },
  {
    name: "checkbox touch",
    example: "checkbox",
    touch: true,
    widths: [390],
    checks: [
      {
        target: `${off} .cui-console-checkbox-input`,
        want: kit(
          "the transparent input 44px square on a touch screen, the HIG's 44pt (Accessibility, Mobility), centered on the box",
          { "box-width": "44px", "box-height": "44px", "box-left": "-14.5px", "box-top": "0px" },
        ),
      },
      {
        target: `${off} ${box}`,
        want: kit("the box unchanged by touch, 15px", {
          "box-width": "15px",
          "box-height": "15px",
          "box-left": "0px",
          "box-top": "14.5px",
        }),
      },
      {
        target: off,
        want: kit(
          "a checkbox with its label 44px tall on a touch screen, as the radio, so its input's 44px fits its row: stacked 12px apart, the next one's reached 14px into it",
          { "box-height": "44px" },
        ),
      },
    ],
  },
  {
    name: "checkbox forced colors",
    example: "checkbox",
    forcedColors: true,
    widths: [1200],
    checks: [
      { target: disabled, want: kit("disabled, its label in GrayText", { color: "rgb(96, 0, 0)" }) },
      {
        target: `${disabled} ${box}`,
        want: kit("disabled, its box edged in GrayText", {
          "border-top-color": "rgb(96, 0, 0)",
          color: "rgb(96, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "checkbox dark",
    example: "checkbox",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: `${off} ${box}`,
        want: kit("the dark side: its edge at 0.42 (tokens.css, decisions 18, 21)", {
          "border-top-color": "oklch(0.879 0.015 286.1 / 0.42)",
          "background-color": "oklch(0 0 0)",
        }),
      },
      {
        target: `${on} ${box}`,
        want: kit("the dark blue fill, fitted (tokens.css, decision 21)", {
          "background-color": "oklch(0.512 0.203 260.5)",
        }),
      },
    ],
  },
]);
