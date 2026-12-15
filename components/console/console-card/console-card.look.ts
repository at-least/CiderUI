import { asc, kit, look } from "../../../browser/harness/look.ts";
import { analytics } from "../../../reference/asc/records/analytics.ts";
import { analyticsPage } from "../../../reference/asc/records/analytics-page.ts";

const card = ".cui-console-card";

export const table = look(import.meta.dirname, [
  {
    name: "card",
    example: "list",
    widths: [1600, 1200],
    checks: [
      {
        target: card,
        want: asc(analyticsPage, "card", [
          "padding-top",
          "border-top-left-radius",
          "background-color",
          "overflow",
          "box-shadow",
          "border-top-width",
        ]),
      },
      {
        target: ".cui-console-card-title",
        want: asc(analytics, "card.title", ["font-size", "line-height", "font-weight", "letter-spacing", "color"]),
      },
    ],
  },
  {
    name: "card list",
    example: "list",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-card-header",
        want: kit(
          "a header: its title at its start, its link at its end, on the baseline, 0.75rem between them where the title runs long",
          { display: "flex", "justify-content": "space-between", "align-items": "baseline", "column-gap": "12px" },
        ),
      },
    ],
  },
  {
    name: "card forced colors",
    example: "list",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: card,
        want: kit("in forced colors, which strip its gray ground, an outline holds the card's edge", {
          "outline-style": "solid",
          "outline-width": "1px",
          "outline-offset": "-1px",
        }),
      },
    ],
  },
  {
    name: "card dark",
    example: "list",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: card,
        want: kit("the dark side derived: the toolkit's gray coolGray-50's dark step (tokens.css, decision 18)", {
          "background-color": "oklch(0.227 0.004 286.1)",
        }),
      },
    ],
  },
]);
