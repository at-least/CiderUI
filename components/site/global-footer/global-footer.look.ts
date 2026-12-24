import { kit, look, record } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { product } from "../../../reference/apple.com/records/product.ts";

const size = ["font-size", "line-height", "font-weight"];

export const table = look(import.meta.dirname, [
  {
    name: "footer",
    example: "footer",
    checks: [
      { target: ".cui-global-footer", want: record(home, "footer", [...size, "color", "background-color"]) },
      {
        target: ".cui-global-footer-content",
        want: record(home, "footer.content", ["max-width", "padding-left", "padding-right"]),
      },
      { target: ".cui-global-footer-legal", want: record(home, "footer.footer", ["padding-top", "padding-bottom"]) },
      {
        target: ".cui-global-footer-copyright",
        want: record(home, "footer.copyright", [...size, "color", "margin-top"]),
      },
      {
        target: ".cui-global-footer-copyright a",
        want: record(home, "footer.legal-link", ["color", "text-decoration-line"]),
      },
      {
        target: ".cui-global-footer",
        want: kit(
          "the body's last child at the window's foot on a page shorter than the window, not under the last line of a short page",
          { "box-top": { 1200: "731px", 900: "731px", 390: "753px" } },
        ),
      },
      {
        target: ".cui-global-footer-copyright a",
        state: "hover",
        want: kit("a link in the copyright underlined under the pointer, as apple.com's footer links", {
          "text-decoration-line": "underline",
        }),
      },
    ],
  },
  {
    name: "touch target",
    example: "footer",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-global-footer-copyright a",
        pseudo: "::after",
        want: kit("the company link's target 44pt on a touch screen, the HIG's default, past its 16px line", {
          height: "44px",
        }),
      },
    ],
  },
  {
    name: "dark",
    example: "footer",
    dark: true,
    widths: [1600, 1200, 900],
    checks: [{ target: ".cui-global-footer", want: record(product, "footer", ["color", "background-color"]) }],
  },
  {
    name: "step at 834px",
    example: "footer",
    widths: [834, 833],
    checks: [
      {
        target: ".cui-global-footer-content",
        want: kit(
          "22px in from 834px, 16px to 833px: apple.com's footer steps there, with the global nav (reference/apple.com/MEASURED.md, not read at these widths)",
          {
            "padding-left": { 834: "22px", 833: "16px" },
            "padding-right": { 834: "22px", 833: "16px" },
          },
        ),
      },
    ],
  },
]);
