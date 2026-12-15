import { kit, look, tb } from "../../../browser/harness/look.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const skip = ".cui-skip";

export const table = look(import.meta.dirname, [
  {
    name: "skip link",
    example: "skip",
    widths: [1200, 390],
    checks: [
      {
        target: skip,
        want: kit(
          "unseen at rest, a 1px box clipped to nothing: still a tab stop and in the accessibility tree — the web's skip-link pattern, invisible so it argues with no page's look (no apple.com instance to measure; the console set's own cui-console-sidebar-skip the shape)",
          { "box-width": "1px", "box-height": "1px", "clip-path": "inset(50%)" },
        ),
      },
      {
        target: skip,
        state: "focus",
        want: tb(tokens, { "box-top": "space-pageMarginSm", "box-left": "space-pageMarginSm" }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("focused, the filled button whole, fixed over the page and the global nav's bar", {
          "box-height": "36px",
          "clip-path": "none",
          position: "fixed",
          "z-index": "10000",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("the filled button's brand fill and white label", {
          "background-color": "rgb(0, 113, 227)",
          color: "rgb(255, 255, 255)",
        }),
      },
    ],
  },
]);
