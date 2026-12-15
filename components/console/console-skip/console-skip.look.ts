import { kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const skip = ".cui-console-skip";

export const table = look(import.meta.dirname, [
  {
    name: "skip link",
    example: "skip",
    widths: [1200, 390],
    checks: [
      {
        target: skip,
        want: kit("unseen at rest, a 1px box clipped to nothing: still a tab stop and in the accessibility tree", {
          "box-width": "1px",
          "box-height": "1px",
          "clip-path": "inset(50%)",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: tb(tokens, { "box-top": "space-pageMarginSm", "box-left": "space-pageMarginSm" }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("focused, the filled button whole, fixed over the page and the sidebar's sheet", {
          "box-height": "30px",
          "clip-path": "none",
          position: "fixed",
          "z-index": "10000",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("the filled button's brand fill and white label", {
          "background-color": "oklch(0.542 0.162 251.9)",
          color: "oklch(1 0 0 / 0.95)",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: kit(
          "focused, base.css's ring round the filled button, as every control's (rule 9), inside the page's 16px margin",
          {
            "outline-style": "solid",
            "outline-color": "rgb(0, 113, 227)",
            "outline-width": "2px",
            "outline-offset": "3px",
          },
        ),
      },
    ],
  },
]);
