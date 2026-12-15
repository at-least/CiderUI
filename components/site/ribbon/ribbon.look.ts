import { kit, look, record } from "../../../browser/harness/look.ts";
import { bag } from "../../../reference/apple.com/records/bag.ts";
import { ribbon } from "../../../reference/apple.com/records/ribbon.ts";

const size = ["font-size", "line-height", "font-weight"];
const link = ".cui-ribbon .cui-text-link";

export const table = look(import.meta.dirname, [
  {
    name: "ribbon",
    example: "ribbon",
    widths: [1600, 1200, 900, 390],
    checks: [
      { target: ".cui-ribbon", want: record(ribbon, "ribbon", ["overflow", "box-height"]) },
      {
        target: ".cui-ribbon-content",
        want: record(ribbon, "ribbon.ground", [...size, "color", "padding-top", "padding-bottom", "text-align"]),
      },
      // a ribbon's ground is its page's: the AirPods page's and the store's turn white, the bag's is #f5f5f7
      { target: ".cui-ribbon-content", want: record(bag, "ribbon", ["background-color"]) },
      {
        target: ".cui-ribbon-content",
        want: kit(
          "the message within 83.33% of the window, centered: apple.com's content's width (ribbon:ribbon.content)",
          {
            "padding-left": { 1600: "133.328px", 1200: "99.9844px", 900: "74.9844px", 390: "32.4844px" },
            "padding-right": { 1600: "133.328px", 1200: "99.9844px", 900: "74.9844px", 390: "32.4844px" },
          },
        ),
      },
      {
        target: ".cui-ribbon-content p",
        want: record(ribbon, "ribbon.text", [...size, "margin-top", "margin-bottom"]),
      },
      { target: link, want: record(ribbon, "ribbon.link", [...size, "color"]) },
      {
        target: link,
        want: kit(
          "underlined where apple.com's is not: a link in a sentence told apart by more than color (axe-core's link-in-text-block)",
          { "text-decoration-line": "underline" },
        ),
      },
      { target: link, state: "hover", want: record(ribbon, "ribbon.link", ["color"], { state: "hover" }) },
      {
        target: ".cui-ribbon-content",
        want: kit(
          "still as the page shows it: apple.com's AirPods page drops it in on the accent and turns it to its ground 1.6s on (ribbon:ribbon.drop, ribbon.ground), an entrance that only draws the eye (DESIGN.md decision 25)",
          { "animation-name": "none", transform: "none" },
        ),
      },
    ],
  },
]);
