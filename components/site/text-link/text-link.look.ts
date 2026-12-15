import { kit, look, record } from "../../../browser/harness/look.ts";
import { iphone } from "../../../reference/apple.com/records/iphone.ts";
import { product } from "../../../reference/apple.com/records/product.ts";

const link = ["color", "text-decoration-line", "text-decoration-color"];

export const table = look(import.meta.dirname, [
  {
    name: "inline",
    example: "inline",
    checks: [
      {
        target: ".cui-text-link",
        want: record(iphone, "link.inline", ["font-size", "line-height", "font-weight", ...link]),
      },
      { target: ".cui-text-link", state: "hover", want: record(iphone, "link.inline", link, { state: "hover" }) },
      { target: ".cui-text-link", state: "press", want: record(iphone, "link.inline", link, { state: "active" }) },
    ],
  },
  {
    name: "inline-dark",
    example: "inline",
    dark: true,
    checks: [
      { target: ".cui-text-link", want: record(product, "link.inline", link) },
      { target: ".cui-text-link", state: "hover", want: record(product, "link.inline", link, { state: "hover" }) },
      { target: ".cui-text-link", state: "press", want: record(product, "link.inline", link, { state: "active" }) },
    ],
  },
  {
    name: "inline link no touch target",
    example: "inline",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-text-link",
        pseudo: "::after",
        want: kit("a link in running text no ::after on a touch screen (text, exempt from the HIG's control sizes)", {
          content: "none",
        }),
      },
    ],
  },
]);
