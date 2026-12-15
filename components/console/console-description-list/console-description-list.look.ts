import { kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const derived = "the dark side derived (tokens.css, decision 18)";

export const table = look(import.meta.dirname, [
  {
    name: "description-list",
    example: "dl",
    widths: [1200, 641],
    checks: [
      {
        target: ".cui-console-description-list",
        want: tb(tokens, {
          "column-gap": "component-DL-variant-orientation-horizontal-pageScale-desktop-columnGap",
          "row-gap": "component-DL-variant-orientation-horizontal-pageScale-desktop-rowGap",
        }),
      },
      {
        target: "dt:first-of-type",
        want: tb(tokens, {
          "font-size": "component-DL-anatomy-DT-variant-pageScale-desktop-variant-muted-textStyle-fontSize",
          "line-height": "component-DL-anatomy-DT-variant-pageScale-desktop-variant-muted-textStyle-lineHeight",
          "font-weight": "component-DL-anatomy-DT-variant-pageScale-desktop-variant-muted-textStyle-fontWeight",
        }),
      },
      {
        target: "dd:first-of-type",
        want: tb(tokens, {
          "font-size": "component-DL-anatomy-DD-variant-pageScale-desktop-textStyle-fontSize",
          "line-height": "component-DL-anatomy-DD-variant-pageScale-desktop-textStyle-lineHeight",
          "font-weight": "component-DL-anatomy-DD-variant-pageScale-desktop-textStyle-fontWeight",
          color: "component-DL-anatomy-DD-color",
        }),
      },
      {
        target: "dt:first-of-type",
        want: kit(
          "the muted label, the secondary label at 0.76: the toolkit's 0.60 is 3.4:1 on white (tokens.css, decision 21)",
          { color: "oklch(0.359 0.012 285.8 / 0.76)" },
        ),
      },
      {
        target: ".cui-console-description-list",
        notInSafari: "the labels' column as wide as the longest label, a text's width, which Safari draws in SF",
        want: kit("a label column as wide as its longest label, the values in the rest", {
          "grid-template-columns": { 1200: "76.8281px 1115.17px", 641: "76.8281px 556.172px" },
        }),
      },
      {
        target: "dd:last-of-type",
        want: kit("a value breaks anywhere it must: an id, a URL", { "overflow-wrap": "anywhere" }),
      },
    ],
  },
  {
    name: "description-list phone",
    example: "dl",
    widths: [640, 390],
    checks: [
      {
        target: ".cui-console-description-list",
        want: tb(tokens, {
          "column-gap": "component-DL-variant-orientation-horizontal-pageScale-mobile-columnGap",
          "row-gap": "component-DL-variant-orientation-horizontal-pageScale-mobile-rowGap",
        }),
      },
      {
        target: "dt:first-of-type",
        want: tb(tokens, {
          "font-size": "component-DL-anatomy-DT-variant-pageScale-mobile-variant-muted-textStyle-fontSize",
          "line-height": "component-DL-anatomy-DT-variant-pageScale-mobile-variant-muted-textStyle-lineHeight",
          "font-weight": "component-DL-anatomy-DT-variant-pageScale-mobile-variant-muted-textStyle-fontWeight",
        }),
      },
      {
        target: "dd:first-of-type",
        want: tb(tokens, {
          "font-size": "component-DL-anatomy-DD-variant-pageScale-mobile-textStyle-fontSize",
          "line-height": "component-DL-anatomy-DD-variant-pageScale-mobile-textStyle-lineHeight",
          "font-weight": "component-DL-anatomy-DD-variant-pageScale-mobile-textStyle-fontWeight",
        }),
      },
    ],
  },
  {
    name: "description-list dark",
    example: "dl",
    dark: true,
    widths: [1200],
    checks: [
      { target: "dt:first-of-type", want: kit(derived, { color: "oklch(0.879 0.015 286.1 / 0.63)" }) },
      { target: "dd:first-of-type", want: kit(derived, { color: "oklch(1 0 0 / 0.85)" }) },
    ],
  },
]);
