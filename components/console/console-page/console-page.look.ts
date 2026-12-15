import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { analyticsPage } from "../../../reference/asc/records/analytics-page.ts";
import { overview640 } from "../../../reference/asc/records/overview-640.ts";
import { overview641 } from "../../../reference/asc/records/overview-641.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const page = ".cui-console-page";

export const table = look(import.meta.dirname, [
  {
    name: "page",
    example: "page",
    widths: [1600, 1200, 900, 641],
    checks: [
      {
        target: page,
        want: tb(tokens, {
          color: "color-role-neutral-label-primary",
          "background-color": "color-role-neutral-background-primary",
        }),
      },
      {
        target: page,
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyRegular-fontSize",
          "line-height": "typography-textStyle-bodyRegular-lineHeight",
          "font-weight": "typography-textStyle-bodyRegular-fontWeight",
          "letter-spacing": "typography-textStyle-bodyRegular-letterSpacing",
        }),
      },
      {
        target: page,
        want: kit(
          "tokens.css's stack, SF on Apple's platforms and Inter elsewhere, where the toolkit names -system-ui first (decision 4)",
          {
            "font-family":
              '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
          },
        ),
      },
      {
        target: ".cui-console-h4-emph",
        want: asc(analyticsPage, "section.heading", [
          "font-size",
          "line-height",
          "font-weight",
          "letter-spacing",
          "color",
        ]),
      },
    ],
  },
  {
    name: "page phone",
    example: "page",
    widths: [640, 390],
    checks: [
      {
        target: page,
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyMobileRegular-fontSize",
          "line-height": "typography-textStyle-bodyMobileRegular-lineHeight",
          "font-weight": "typography-textStyle-bodyMobileRegular-fontWeight",
          "letter-spacing": "typography-textStyle-bodyMobileRegular-letterSpacing",
        }),
      },
      {
        target: page,
        want: asc(overview640, "text", ["font-size", "line-height", "font-weight"]),
      },
    ],
  },
  {
    name: "page past the phone's step",
    example: "page",
    widths: [641],
    checks: [{ target: page, want: asc(overview641, "text", ["font-size", "line-height", "font-weight"]) }],
  },
  {
    name: "page dark",
    example: "page",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: page,
        want: kit("the dark side: black and white each other's (tokens.css, decision 18)", {
          color: "oklch(1 0 0 / 0.85)",
          "background-color": "oklch(0 0 0)",
        }),
      },
    ],
  },
  {
    name: "type",
    example: "type",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-console-h1-plus",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h1PlusRegular-fontSize",
          "line-height": "typography-textStyle-h1PlusRegular-lineHeight",
          "font-weight": "typography-textStyle-h1PlusRegular-fontWeight",
          "letter-spacing": "typography-textStyle-h1PlusRegular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h1-plus-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h1PlusEmph-fontSize",
          "line-height": "typography-textStyle-h1PlusEmph-lineHeight",
          "font-weight": "typography-textStyle-h1PlusEmph-fontWeight",
          "letter-spacing": "typography-textStyle-h1PlusEmph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h1",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h1Regular-fontSize",
          "line-height": "typography-textStyle-h1Regular-lineHeight",
          "font-weight": "typography-textStyle-h1Regular-fontWeight",
          "letter-spacing": "typography-textStyle-h1Regular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h1-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h1Emph-fontSize",
          "line-height": "typography-textStyle-h1Emph-lineHeight",
          "font-weight": "typography-textStyle-h1Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h1Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h2",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h2Emph-fontSize",
          "line-height": "typography-textStyle-h2Emph-lineHeight",
          "font-weight": "typography-textStyle-h2Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h2Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h3",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h3Regular-fontSize",
          "line-height": "typography-textStyle-h3Regular-lineHeight",
          "font-weight": "typography-textStyle-h3Regular-fontWeight",
          "letter-spacing": "typography-textStyle-h3Regular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h3-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h3Emph-fontSize",
          "line-height": "typography-textStyle-h3Emph-lineHeight",
          "font-weight": "typography-textStyle-h3Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h3Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h4",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h4Regular-fontSize",
          "line-height": "typography-textStyle-h4Regular-lineHeight",
          "font-weight": "typography-textStyle-h4Regular-fontWeight",
          "letter-spacing": "typography-textStyle-h4Regular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h4-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h4Emph-fontSize",
          "line-height": "typography-textStyle-h4Emph-lineHeight",
          "font-weight": "typography-textStyle-h4Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h4Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h5",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h5Regular-fontSize",
          "line-height": "typography-textStyle-h5Regular-lineHeight",
          "font-weight": "typography-textStyle-h5Regular-fontWeight",
          "letter-spacing": "typography-textStyle-h5Regular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h5-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h5Emph-fontSize",
          "line-height": "typography-textStyle-h5Emph-lineHeight",
          "font-weight": "typography-textStyle-h5Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h5Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h6",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h6Regular-fontSize",
          "line-height": "typography-textStyle-h6Regular-lineHeight",
          "font-weight": "typography-textStyle-h6Regular-fontWeight",
          "letter-spacing": "typography-textStyle-h6Regular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-h6-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-h6Emph-fontSize",
          "line-height": "typography-textStyle-h6Emph-lineHeight",
          "font-weight": "typography-textStyle-h6Emph-fontWeight",
          "letter-spacing": "typography-textStyle-h6Emph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-body",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyRegular-fontSize",
          "line-height": "typography-textStyle-bodyRegular-lineHeight",
          "font-weight": "typography-textStyle-bodyRegular-fontWeight",
          "letter-spacing": "typography-textStyle-bodyRegular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-body-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyEmph-fontSize",
          "line-height": "typography-textStyle-bodyEmph-lineHeight",
          "font-weight": "typography-textStyle-bodyEmph-fontWeight",
          "letter-spacing": "typography-textStyle-bodyEmph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-small",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodySmallRegular-fontSize",
          "line-height": "typography-textStyle-bodySmallRegular-lineHeight",
          "font-weight": "typography-textStyle-bodySmallRegular-fontWeight",
          "letter-spacing": "typography-textStyle-bodySmallRegular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-small-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodySmallEmph-fontSize",
          "line-height": "typography-textStyle-bodySmallEmph-lineHeight",
          "font-weight": "typography-textStyle-bodySmallEmph-fontWeight",
          "letter-spacing": "typography-textStyle-bodySmallEmph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-xs",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyXsRegular-fontSize",
          "line-height": "typography-textStyle-bodyXsRegular-lineHeight",
          "font-weight": "typography-textStyle-bodyXsRegular-fontWeight",
          "letter-spacing": "typography-textStyle-bodyXsRegular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-xs-emph",
        want: tb(tokens, {
          "font-size": "typography-textStyle-bodyXsEmph-fontSize",
          "line-height": "typography-textStyle-bodyXsEmph-lineHeight",
          "font-weight": "typography-textStyle-bodyXsEmph-fontWeight",
          "letter-spacing": "typography-textStyle-bodyXsEmph-letterSpacing",
        }),
      },
      {
        target: ".cui-console-mono",
        want: tb(tokens, {
          "font-size": "typography-textStyle-monoBodyRegular-fontSize",
          "line-height": "typography-textStyle-monoBodyRegular-lineHeight",
          "font-weight": "typography-textStyle-monoBodyRegular-fontWeight",
          "letter-spacing": "typography-textStyle-monoBodyRegular-letterSpacing",
        }),
      },
      {
        target: ".cui-console-mono",
        want: kit(
          "tokens.css's code stack, SF Mono on Apple's platforms and the platform's own elsewhere, where the toolkit names SF Mono alone",
          { "font-family": 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace' },
        ),
      },
    ],
  },
  {
    name: "type composes",
    example: "composes",
    widths: [900, 390],
    checks: [
      {
        target: "#variant",
        want: kit(
          "utilities, not component classes, as type.css's: a variant composes with one (md:cui-console-h1 over cui-console-body from 735px)",
          { "font-size": { 900: "34px", 390: "13px" }, "line-height": { 900: "41px", 390: "18px" } },
        ),
      },
      { target: "#plain", want: kit("a plain utility wins over one", { "font-size": "20px" }) },
    ],
  },
]);
