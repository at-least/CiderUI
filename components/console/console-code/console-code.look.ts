import { kit, look } from "../../../browser/harness/look.ts";

const code = "p:first-child .cui-console-code";
const docc = "as cui-console-prose's code (DocC's inline code)";

export const table = look(import.meta.dirname, [
  {
    name: "code",
    example: "code",
    widths: [1200, 390],
    checks: [
      {
        target: code,
        want: kit(`ciderui's mono stack: the toolkit's "SF Mono" names a font only Apple's platforms have`, {
          "font-family": 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
        }),
      },
      {
        target: code,
        want: kit(`mono at the text's own size, line and color, its tracking none, ${docc}`, {
          "font-size": { 1200: "13px", 390: "16px" },
          "line-height": { 1200: "18px", 390: "21px" },
          color: "oklch(0 0 0 / 0.85)",
          "letter-spacing": "normal",
        }),
      },
      {
        target: code,
        want: kit(`no chip: no padding, corners or fill, ${docc}`, {
          "padding-left": "0px",
          "border-top-left-radius": "0px",
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "code dark",
    example: "code",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: code,
        want: kit("the text's own color, dark side derived (tokens.css, decision 18)", {
          color: "oklch(1 0 0 / 0.85)",
        }),
      },
    ],
  },
]);
