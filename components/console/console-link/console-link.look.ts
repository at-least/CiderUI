import { asc, kit, look } from "../../../browser/harness/look.ts";
import { analyticsPage } from "../../../reference/asc/records/analytics-page.ts";
import { hoverLink } from "../../../reference/asc/records/hover-link.ts";

const link = ".cui-console-link";
const props = ["color", "text-decoration-line", "cursor"];
const textWidth =
  "the link's box, its words' width and its line's height, which WebKit draws in Inter a fraction wider and half a pixel taller";

export const table = look(import.meta.dirname, [
  {
    name: "link",
    example: "link",
    widths: [1200, 390],
    checks: [
      { target: link, want: asc(analyticsPage, "section.link", props) },
      { target: link, state: "hover", want: asc(hoverLink, "section.link", props) },
      {
        target: link,
        pseudo: "::after",
        want: kit(
          "with a mouse no target is drawn after the words: the ::after that widens a touch screen's link to the HIG's 44pt (the touch case) is nothing a pointer needs",
          { content: "none" },
        ),
      },
    ],
  },
  {
    name: "link touch",
    example: "link",
    touch: true,
    widths: [390],
    checks: [
      {
        target: link,
        pseudo: "::after",
        chromiumAlone: textWidth,
        want: kit("the 44px target centered on the link, wider than it", {
          top: "10px",
          left: "25.875px",
          transform: "matrix(1, 0, 0, 1, -25.875, -22)",
        }),
      },
      {
        target: link,
        pseudo: "::after",
        want: kit(
          "a touch screen's target 44px tall at least, the HIG's 44pt (crashcart's HIG pass: its See All and Open issue links, 13px tall, were the only controls without one)",
          { height: "44px" },
        ),
      },
      {
        target: link,
        pseudo: "::after",
        chromiumAlone: textWidth,
        want: kit("a touch screen's target 44px wide at least, the HIG's 44pt, here the link's own width", {
          width: "51.75px",
        }),
      },
    ],
  },
  {
    name: "link dark",
    example: "link",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: link,
        want: kit("the dark side derived (tokens.css, decision 18)", { color: "oklch(0.683 0.167 256.6)" }),
      },
    ],
  },
]);
