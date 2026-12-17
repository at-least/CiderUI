import { kit, look } from "../../../browser/harness/look.ts";

const header = ".cui-console-header";

export const table = look(import.meta.dirname, [
  {
    name: "header",
    example: "page",
    widths: [1200, 390],
    checks: [
      {
        target: header,
        want: kit(
          "none of its own: the room under it is its container's (rule 6), App Store Connect's 20px a section's (console-section)",
          { "margin-bottom": "0px" },
        ),
      },
      {
        target: `${header} h1`,
        want: kit(
          "the title's type its own class's (cui-console-h2), none from the header: App Store Connect's section heading is its h4, 18px on 22px",
          { "font-size": "26px", "line-height": "30px" },
        ),
      },
      {
        target: `${header}-detail`,
        want: kit("a page's line under its title: the secondary label, 8px under the title", {
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "margin-top": "8px",
        }),
      },
      {
        target: `${header}-detail`,
        chromiumAlone: "a measure in ch, the width of Inter's 0, which WebKit draws a fraction wider",
        want: kit("a readable measure (the shape crashcart and the store server wrote with utilities)", {
          "max-width": { 1200: "533.076px", 390: "654.062px" },
        }),
      },
    ],
  },
  {
    name: "header section",
    example: "section",
    widths: [1200],
    checks: [
      {
        target: `${header} h2`,
        want: kit(
          "a section's title its own class's (cui-console-h4-emph): App Store Connect's section heading, 18px on 22px",
          { "font-size": "18px", "line-height": "22px", "font-weight": "600" },
        ),
      },
      {
        target: `${header}-detail`,
        want: kit("a section's line under its title: the secondary label, 4px under its smaller title", {
          color: "oklch(0.359 0.012 285.8 / 0.76)",
          "margin-top": "4px",
        }),
      },
    ],
  },
  {
    name: "header back",
    example: "back",
    widths: [1200, 390],
    checks: [
      {
        target: ".cui-console-link-back",
        want: kit(
          "the way back over the title, named by the page it goes to with a chevron before it (iOS's back button), a console link at the body's size, 8px over the title",
          {
            display: "flex",
            color: "oklch(0.542 0.162 251.9)",
            "font-size": { 1200: "13px", 390: "16px" },
            "margin-bottom": "8px",
          },
        ),
      },
      {
        target: ".cui-console-link-back",
        chromiumAlone: "as wide as its words, which WebKit shapes in Inter a fraction wider",
        want: kit("as wide as its words", { "box-width": { 1200: "81.75px", 390: "99.390625px" } }),
      },
      {
        target: ".cui-console-link-back > svg",
        want: kit("the chevron at the text's size", { "box-width": { 1200: "13px", 390: "16px" } }),
      },
    ],
  },
]);
