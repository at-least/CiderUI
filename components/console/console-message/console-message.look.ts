import { kit, look } from "../../../browser/harness/look.ts";

const message = ".cui-console-message";

export const table = look(import.meta.dirname, [
  {
    name: "message",
    example: "message",
    widths: [1200, 390],
    checks: [
      {
        target: `${message}:not([data-state])`,
        want: kit("what the request did, in the text's color at the body's size", {
          color: "oklch(0 0 0 / 0.85)",
          "font-size": { 1200: "13px", 390: "16px" },
          "line-height": { 1200: "18px", 390: "21px" },
        }),
      },
      {
        target: `${message}[data-state="error"]`,
        want: kit("a request that failed in the error color, its words saying what to do next", {
          color: "oklch(0.495 0.19 31.5)",
        }),
      },
      {
        target: `${message}:empty`,
        want: kit(
          "empty, it takes no room (no margin or gap of the page's is left behind) and stays in the accessibility tree, so the line its script fills is announced",
          { display: "block", position: "absolute" },
        ),
      },
    ],
  },
]);
