import { kit, look } from "../../../browser/harness/look.ts";

const message = ".cui-message";

export const table = look(import.meta.dirname, [
  {
    name: "message",
    example: "message",
    widths: [1200, 390],
    checks: [
      {
        target: `${message}:not([data-state])`,
        want: kit("what the request did, in the text's color at the body's size", {
          color: "rgb(29, 29, 31)",
          "font-size": "17px",
          "line-height": "25px",
        }),
      },
      {
        target: `${message}[data-state="error"]`,
        want: kit("a request that failed in the error color, its words saying what to do next", {
          color: "rgb(227, 0, 0)",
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
  {
    name: "message empty in a gap",
    example: "gap",
    widths: [1200],
    checks: [
      {
        target: `${message} + p`,
        want: kit(
          "one gap between the lines around an empty message, its margin and its own gap gone: the first line's 25px and the 16px gap",
          {
            "box-y": "41px",
          },
        ),
      },
    ],
  },
]);
