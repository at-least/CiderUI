import { type Check, kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const banner = ".cui-console-banner";
const link =
  "a link in its sentence in the brand's blue fitted to the tints (--cui-c-console-brand-label-on-tint, held to 4.5:1 on each by browser/tokens/), not the console link's own";
const derived = "the dark side derived (tokens.css, decision 18)";
const body = tb(tokens, {
  "font-size": "typography-textStyle-bodyRegular-fontSize",
  "line-height": "typography-textStyle-bodyRegular-lineHeight",
  "font-weight": "typography-textStyle-bodyRegular-fontWeight",
});

const colors: [Check, ...Check[]] = [
  {
    target: `${banner}[data-color="info"]`,
    want: tb(tokens, { "background-color": "component-Banner-variant-colorRole-info-variant-tinted-backgroundColor" }),
  },
  {
    target: `${banner}[data-color="success"]`,
    want: tb(tokens, {
      "background-color": "component-Banner-variant-colorRole-success-variant-tinted-backgroundColor",
    }),
  },
  {
    target: `${banner}[data-color="error"]`,
    want: tb(tokens, { "background-color": "component-Banner-variant-colorRole-error-variant-tinted-backgroundColor" }),
  },
  {
    target: `${banner}[data-color="info"] .cui-console-banner-icon`,
    want: kit("its icon in the fitted info label (tokens.css, decision 21)", { color: "oklch(0.497 0.209 260.5)" }),
  },
  {
    target: `${banner}[data-color="success"] .cui-console-banner-icon`,
    want: kit("its icon in the fitted success label (tokens.css, decision 21)", { color: "oklch(0.385 0.094 150.1)" }),
  },
  {
    target: `${banner}[data-color="error"] .cui-console-banner-icon`,
    want: kit("its icon in the fitted error label (tokens.css, decision 21)", { color: "oklch(0.495 0.19 31.5)" }),
  },
  {
    target: `${banner}[data-color="info"] .cui-console-link`,
    want: kit(link, { color: "oklch(0.497 0.209 260.5)" }),
  },
  {
    target: `${banner}[data-color="info"] .cui-console-link`,
    want: kit("a link in its sentence underlined, not told apart by color alone (WCAG 1.4.1)", {
      "text-decoration-line": "underline",
    }),
  },
];

export const table = look(import.meta.dirname, [
  {
    name: "banner",
    example: "banner",
    widths: [1600, 1200, 641],
    checks: [
      {
        target: banner,
        want: tb(tokens, {
          "border-top-left-radius": "component-Banner-borderRadius",
          "padding-top": "component-Banner-paddingBlock",
          "padding-bottom": "component-Banner-paddingBlock",
          "padding-left": "component-Banner-paddingInlineStart",
          "padding-right": "component-Banner-variant-pageScale-desktop-paddingInlineEnd",
          "min-height": "component-Banner-variant-pageScale-desktop-minHeight",
        }),
      },
      {
        target: banner,
        want: tb(tokens, {
          "background-color": "component-Banner-variant-colorRole-warning-variant-tinted-backgroundColor",
        }),
      },
      {
        target: ".cui-console-banner-title",
        want: tb(tokens, {
          "font-size": "component-Banner-anatomy-title-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-Banner-anatomy-title-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-Banner-anatomy-title-variant-pageScale-desktop-textStyle-fontWeight",
          color: "component-Banner-anatomy-title-color",
        }),
      },
      {
        target: ".cui-console-banner-body",
        want: tb(tokens, {
          "margin-top": "component-Banner-anatomy-body-variant-pageScale-desktop-marginBlockStart",
          color: "component-Banner-anatomy-body-color",
        }),
      },
      { target: ".cui-console-banner-body", want: body },
      {
        target: ".cui-console-banner-icon",
        want: tb(tokens, {
          "box-width": "component-Banner-anatomy-art-variant-layout-inline-pageScale-desktop-inlineSize",
        }),
      },
      {
        target: ".cui-console-banner-icon",
        want: kit(
          "its icon 20px tall, the toolkit's art size at desktop, in the fitted label of its color (tokens.css, decision 21)",
          { "box-height": "20px", color: "oklch(0.486 0.112 61.8)" },
        ),
      },
      {
        target: ".cui-console-banner-actions",
        want: tb(tokens, { "column-gap": "component-Banner-anatomy-actions-variant-pageScale-desktop-gap" }),
      },
      {
        target: ".cui-console-banner-actions",
        want: kit("its actions a row of their own, 8px down, as its body", { display: "flex", "margin-top": "8px" }),
      },
    ],
  },
  {
    name: "banner phone",
    example: "banner",
    widths: [640, 390],
    checks: [
      {
        target: banner,
        want: tb(tokens, {
          "padding-right": "component-Banner-variant-pageScale-mobile-paddingInlineEnd",
          "min-height": "component-Banner-variant-pageScale-mobile-minHeight",
        }),
      },
      {
        target: ".cui-console-banner-title",
        want: tb(tokens, {
          "font-size": "component-Banner-anatomy-title-variant-pageScale-mobile-textStyle-fontSize",
          "line-height": "component-Banner-anatomy-title-variant-pageScale-mobile-textStyle-lineHeight",
          "font-weight": "component-Banner-anatomy-title-variant-pageScale-mobile-textStyle-fontWeight",
        }),
      },
      {
        target: ".cui-console-banner-body",
        want: tb(tokens, { "margin-top": "component-Banner-anatomy-body-variant-pageScale-mobile-marginBlockStart" }),
      },
      { target: ".cui-console-banner-body", want: body },
      {
        target: ".cui-console-banner-icon",
        want: kit(
          "its icon 20px tall to 640px too: the toolkit's 30px is SF Symbols' size, where a Lucide icon at 30px outweighs its 16px title",
          { "box-height": "20px" },
        ),
      },
    ],
  },
  { name: "banner colors", example: "colors", widths: [1200, 390], checks: colors },
  {
    name: "banner of actions alone",
    example: "actions",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-console-banner-actions",
        want: kit("actions with no words before them on the banner's first line, beside its icon", {
          "margin-top": "0px",
          "box-top": "12px",
        }),
      },
    ],
  },
  {
    name: "banner of a title and actions",
    example: "title-actions",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-console-banner-actions",
        want: kit("actions right after the title 8px down from it, as after a body", { "margin-top": "8px" }),
      },
    ],
  },
  {
    name: "banner forced colors",
    example: "banner",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: banner,
        want: kit("in forced colors, which strip its tint, an outline holds the banner's edge", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
    ],
  },
  {
    name: "banner dark",
    example: "banner",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: '[data-color="warning"]',
        want: kit(derived, { "background-color": "oklch(0.885 0.181 94.8 / 0.12)", color: "oklch(1 0 0 / 0.85)" }),
      },
      { target: '[data-color="warning"] .cui-console-link', want: kit(link, { color: "oklch(0.756 0.12 260.5)" }) },
    ],
  },
  {
    name: "banner colors dark",
    example: "colors",
    dark: true,
    widths: [1200],
    checks: [
      { target: '[data-color="error"]', want: kit(derived, { "background-color": "oklch(0.654 0.232 28.8 / 0.12)" }) },
    ],
  },
]);
