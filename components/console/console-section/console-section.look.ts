import { kit, look } from "../../../browser/harness/look.ts";

const section = ".cui-console-section";

export const table = look(import.meta.dirname, [
  {
    name: "section",
    example: "section",
    widths: [1200, 390],
    checks: [
      {
        target: section,
        want: kit(
          "its header, then each block, 20px apart: the room App Store Connect's section head leaves under it (head's section.head, margin-bottom 20px), one value for every block so no page writes its own",
          { display: "grid", "row-gap": "20px" },
        ),
      },
      {
        target: `${section} > p:last-child`,
        want: kit("the second block 20px under the first", { "box-y": { 1200: "102px", 390: "108px" } }),
      },
    ],
  },
]);
