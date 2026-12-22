import { type Check, kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const fitted = "the secondary label fitted to 0.76 (tokens.css, decision 21)";
const empty = ".cui-console-empty-state";
const title = ".cui-console-empty-state-title";
const detail = ".cui-console-empty-state-detail";
const icon = ".cui-console-empty-state-icon";

const small: [Check, ...Check[]] = [
  {
    target: empty,
    want: tb(tokens, {
      "padding-top": "component-EmptyState-variant-size-sm-paddingBlock",
      "padding-bottom": "component-EmptyState-variant-size-sm-paddingBlock",
    }),
  },
  {
    target: title,
    want: tb(tokens, {
      "font-size": "component-EmptyState-variant-size-sm-anatomy-Heading-textStyle-fontSize",
      "line-height": "component-EmptyState-variant-size-sm-anatomy-Heading-textStyle-lineHeight",
      "font-weight": "component-EmptyState-variant-size-sm-anatomy-Heading-textStyle-fontWeight",
      "max-width": "component-EmptyState-maxInlineSizeSm",
      "margin-bottom": "component-EmptyState-variant-size-sm-anatomy-Heading-marginBlockEnd",
      color: "component-EmptyState-anatomy-Heading-color",
    }),
  },
  {
    target: detail,
    want: tb(tokens, {
      "font-size": "component-EmptyState-variant-size-sm-anatomy-Caption-textStyle-fontSize",
      "line-height": "component-EmptyState-variant-size-sm-anatomy-Caption-textStyle-lineHeight",
      "font-weight": "component-EmptyState-variant-size-sm-anatomy-Caption-textStyle-fontWeight",
      "max-width": "component-EmptyState-maxInlineSizeSm",
      "margin-bottom": "component-EmptyState-variant-size-sm-anatomy-Caption-marginBlockEnd",
    }),
  },
  { target: detail, want: kit(fitted, { color: "oklch(0.359 0.012 285.8 / 0.76)" }) },
];

const large: [Check, ...Check[]] = [
  {
    target: empty,
    want: tb(tokens, {
      "padding-top": "component-EmptyState-variant-size-lg-paddingBlock",
      "padding-bottom": "component-EmptyState-variant-size-lg-paddingBlock",
    }),
  },
  {
    target: title,
    want: tb(tokens, {
      "font-size": "component-EmptyState-variant-size-lg-anatomy-Heading-textStyle-fontSize",
      "line-height": "component-EmptyState-variant-size-lg-anatomy-Heading-textStyle-lineHeight",
      "font-weight": "component-EmptyState-variant-size-lg-anatomy-Heading-textStyle-fontWeight",
      "max-width": "component-EmptyState-maxInlineSizeLg",
      "margin-bottom": "component-EmptyState-variant-size-lg-anatomy-Heading-marginBlockEnd",
      color: "component-EmptyState-anatomy-Heading-color",
    }),
  },
  {
    target: detail,
    want: tb(tokens, {
      "font-size": "component-EmptyState-variant-size-lg-anatomy-Caption-textStyle-fontSize",
      "line-height": "component-EmptyState-variant-size-lg-anatomy-Caption-textStyle-lineHeight",
      "font-weight": "component-EmptyState-variant-size-lg-anatomy-Caption-textStyle-fontWeight",
      "max-width": "component-EmptyState-maxInlineSizeLg",
      "margin-bottom": "component-EmptyState-variant-size-lg-anatomy-Caption-marginBlockEnd",
    }),
  },
  { target: detail, want: kit(fitted, { color: "oklch(0.359 0.012 285.8 / 0.76)" }) },
  {
    target: icon,
    want: tb(tokens, {
      "box-height": "component-EmptyState-variant-size-lg-anatomy-Art-fontSize",
      "margin-bottom": "component-EmptyState-variant-size-lg-anatomy-Art-marginBlockEnd",
    }),
  },
  { target: icon, want: kit(fitted, { color: "oklch(0.359 0.012 285.8 / 0.76)" }) },
  {
    target: empty,
    want: kit("a whole page's: no fill, on the page's ground", { "background-color": "rgba(0, 0, 0, 0)" }),
  },
  {
    target: empty,
    want: kit("a column, centered", { "flex-direction": "column", "text-align": "center", "align-items": "center" }),
  },
];

export const table = look(import.meta.dirname, [
  {
    name: "empty small",
    example: "small",
    widths: [1200],
    checks: [
      ...small,
      {
        target: empty,
        want: tb(tokens, {
          "background-color": "component-EmptyState-variant-backed-on-backgroundColor",
          "border-top-left-radius": "component-EmptyState-borderRadius",
        }),
      },
    ],
  },
  { name: "empty large", example: "large", widths: [1200, 390], checks: large },
  {
    name: "empty small forced colors",
    example: "small",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: empty,
        want: kit("in forced colors, which strip its fill, an outline holds the small empty state's edge", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
    ],
  },
  {
    name: "empty dark",
    example: "small",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: empty,
        want: kit("the dark side derived (tokens.css, decision 18)", {
          "background-color": "oklch(0.71 0.019 285.9 / 0.03)",
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
    ],
  },
]);
