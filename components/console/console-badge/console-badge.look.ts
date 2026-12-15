import { type Check, kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const fitted = "its label fitted to 4.5:1 on the page, its tint and the gray (tokens.css, decision 21)";
const derived = "the dark side derived (tokens.css, decision 18)";

const neutral = ".cui-console-badge:not([data-color])";
const info = '.cui-console-badge[data-color="info"]';
const success = '.cui-console-badge[data-color="success"]';
const warning = '.cui-console-badge[data-color="warning"]';
const error = '.cui-console-badge[data-color="error"]';

const tinted: Check[] = [
  {
    target: neutral,
    want: tb(tokens, {
      "background-color": "component-Badge-variant-colorRole-neutral-variant-tinted-backgroundColor",
      color: "component-Badge-variant-colorRole-neutral-variant-tinted-color",
    }),
  },
  {
    target: info,
    want: tb(tokens, { "background-color": "component-Badge-variant-colorRole-info-variant-tinted-backgroundColor" }),
  },
  {
    target: success,
    want: tb(tokens, {
      "background-color": "component-Badge-variant-colorRole-success-variant-tinted-backgroundColor",
    }),
  },
  {
    target: warning,
    want: tb(tokens, {
      "background-color": "component-Badge-variant-colorRole-warning-variant-tinted-backgroundColor",
    }),
  },
  {
    target: error,
    want: tb(tokens, { "background-color": "component-Badge-variant-colorRole-error-variant-tinted-backgroundColor" }),
  },
];

export const table = look(import.meta.dirname, [
  {
    name: "badges",
    example: "badges",
    widths: [1200, 390],
    checks: [
      {
        target: neutral,
        want: tb(tokens, {
          "box-height": "component-Badge-variant-size-md-height",
          "padding-left": "component-Badge-variant-size-md-paddingInline",
          "padding-right": "component-Badge-variant-size-md-paddingInline",
          "border-top-left-radius": "component-Badge-variant-controlShape-capsule-size-md-borderRadius",
          "font-size": "component-Badge-variant-size-md-textStyle-fontSize",
          "line-height": "component-Badge-variant-size-md-textStyle-lineHeight",
          "font-weight": "component-Badge-variant-size-md-textStyle-fontWeight",
        }),
      },
      ...tinted,
      { target: error, want: kit(`red-700: ${fitted}`, { color: "oklch(0.495 0.19 31.5)" }) },
      { target: info, want: kit(`info: ${fitted}`, { color: "oklch(0.497 0.209 260.5)" }) },
      { target: success, want: kit(`success: ${fitted}`, { color: "oklch(0.385 0.094 150.1)" }) },
      { target: warning, want: kit(`warning: ${fitted}`, { color: "oklch(0.486 0.112 61.8)" }) },
    ],
  },
  {
    name: "badges forced colors",
    example: "badges",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: neutral,
        want: kit("in forced colors, which strip its tint, an outline holds the badge's pill", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
    ],
  },
  {
    name: "badges dark",
    example: "badges",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: neutral,
        want: kit(derived, { "background-color": "oklch(1 0 0 / 0.15)", color: "oklch(1 0 0 / 0.85)" }),
      },
      {
        target: info,
        want: kit(derived, {
          "background-color": "oklch(0.624 0.206 255.5 / 0.15)",
          color: "oklch(0.683 0.167 256.6)",
        }),
      },
      {
        target: success,
        want: kit(derived, {
          "background-color": "oklch(0.756 0.208 146.9 / 0.15)",
          color: "oklch(0.756 0.208 146.9)",
        }),
      },
      {
        target: warning,
        want: kit(derived, { "background-color": "oklch(0.885 0.181 94.8 / 0.15)", color: "oklch(0.885 0.181 94.8)" }),
      },
      {
        target: error,
        want: kit(derived, { "background-color": "oklch(0.654 0.232 28.8 / 0.15)", color: "oklch(0.706 0.184 29.4)" }),
      },
    ],
  },
]);
