import { kit, look } from "../../../browser/harness/look.ts";

const dl = ".cui-description-list";
const term = ".cui-description-list > div:first-child > dt";

export const table = look(import.meta.dirname, [
  {
    name: "dl",
    example: "dl",
    widths: [1200, 735],
    checks: [
      {
        target: dl,
        want: kit(
          "the pairs in two columns from 735px, 12px down and 24px across: the store server's order details (pages.go's dlRow)",
          {
            display: "grid",
            "grid-template-columns": "334px 334px",
            "row-gap": "12px",
            "column-gap": "24px",
          },
        ),
      },
      {
        target: term,
        want: kit("the term in the secondary text over its value, the body's reduced size", {
          color: "rgb(110, 110, 115)",
          "font-size": "14px",
          "line-height": "20px",
        }),
      },
      {
        target: ".cui-description-list > div:first-child > dd",
        want: kit("the value in the text's color under its term, no indent", {
          color: "rgb(29, 29, 31)",
          "margin-left": "0px",
        }),
      },
    ],
  },
  {
    name: "dl phone",
    example: "dl",
    widths: [734, 390],
    checks: [
      { target: dl, want: kit("one column below 735px", { "grid-template-columns": { 734: "692px", 390: "390px" } }) },
    ],
  },
  {
    name: "dl zh",
    example: "dl",
    lang: "zh-Hant",
    widths: [1200],
    checks: [
      {
        target: term,
        want: kit("Traditional Chinese a pixel taller, as cui-body-reduced is", { "line-height": "21px" }),
      },
    ],
  },
]);
