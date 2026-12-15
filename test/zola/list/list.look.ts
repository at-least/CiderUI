import { forumsList } from "../../../reference/apple.com/records/forums-list.ts";
import { kit, look, record } from "../../harness/look.ts";

const row = ".cui-list-row";
const second = `${row}:nth-child(2)`;
const title = `${row}:first-child .cui-list-title`;
const text = `${row}:first-child .cui-list-detail`;
const aside = `${row}:first-child .cui-list-aside`;
const size = ["font-size", "font-weight"];
const clamp = ["-webkit-line-clamp", "-webkit-box-orient", "overflow-x", "overflow-y"];
const rowWidth = "the row's text, its width the window's, which WebKit's text a fraction wider shares out otherwise";

export const table = look(import.meta.dirname, [
  {
    name: "list",
    example: "list",
    widths: [1600, 1200, 900, 735],
    checks: [
      {
        target: second,
        want: record(forumsList, "row.second", [
          "padding-top",
          "padding-bottom",
          "border-top-width",
          "border-top-style",
        ]),
      },
      { target: row, want: record(forumsList, "row", ["column-gap"]) },
      {
        target: second,
        want: kit(
          "flush with the page's column, the kit's divider: the forums draw their rows inset on a white card (20px by 40px, a #d3d3d3 rule), a site's page is white already",
          { "padding-left": "0px", "padding-right": "0px", "border-top-color": "rgb(210, 210, 215)" },
        ),
      },
      {
        target: `${row}:first-child`,
        want: kit("no rule over the first row (forums-list:row has one, the card's top edge under it)", {
          "border-top-width": "0px",
        }),
      },
      {
        target: title,
        pseudo: "::after",
        want: kit(
          "the whole row is the title's target, as a list row is on iOS: the forums' title alone is, 21px tall",
          {
            position: "absolute",
            top: "0px",
            bottom: "0px",
            left: "0px",
            right: "0px",
          },
        ),
      },
      {
        target: aside,
        want: kit("over the title's target, so a link in the aside is its own", { position: "relative" }),
      },
      {
        target: row,
        chromiumAlone: rowWidth,
        want: kit(
          "from 735px the row's text, then its aside as wide as it needs (forums-list:row, its stats a fixed 274px of four columns)",
          {
            "grid-template-columns": {
              1600: "1468.8px 88.7031px",
              1200: "1068.8px 88.7031px",
              900: "768.797px 88.7031px",
              735: "603.797px 88.7031px",
            },
          },
        ),
      },
      { target: title, want: record(forumsList, "row.title", size) },
      {
        target: title,
        want: kit(
          "the kit's text, where the forums' title is black; the ladder's 21px (cui-body-tight), where theirs computes 21.0012px",
          { color: "rgb(29, 29, 31)", "line-height": "21px" },
        ),
      },
      {
        target: title,
        state: "hover",
        want: record(forumsList, "row.title", ["text-decoration-line"], { state: "hover" }),
      },
      {
        target: text,
        want: record(forumsList, "row.excerpt", [...size, "color", "margin-top", ...clamp], {
          as: { "overflow-x": "overflow", "overflow-y": "overflow" },
        }),
      },
      {
        target: text,
        want: kit("the ladder's 18px (cui-body-reduced-tight), where the forums' excerpt computes 18.0008px", {
          "line-height": "18px",
        }),
      },
      { target: aside, want: record(forumsList, "row.stat", ["color", "line-height"]) },
      {
        target: aside,
        want: kit(
          "the forums' stats at 14px, the ladder's (they compute 14.875px), at the row's end, its figures tabular",
          { "font-size": "14px", "text-align": "end", "margin-top": "0px", "font-variant-numeric": "tabular-nums" },
        ),
      },
    ],
  },
  {
    name: "list phone",
    example: "list",
    widths: [734, 390],
    checks: [
      { target: second, want: record(forumsList, "mrow", ["padding-top", "padding-bottom"]) },
      {
        target: row,
        want: kit("one column: the aside under the text (forums-list:mrow)", {
          "grid-template-columns": { 734: "734px", 390: "390px" },
        }),
      },
      { target: title, want: record(forumsList, "mrow.title", size) },
      { target: text, want: record(forumsList, "mrow.excerpt", ["margin-top", "-webkit-line-clamp"]) },
      { target: aside, want: record(forumsList, "mrow.stats", ["margin-top"]) },
      {
        target: aside,
        want: kit(
          "the wide row's aside, under the text: the forums' phone row draws its stats as icons at 16px, the kit draws no icon the page did not choose",
          { "font-size": "14px", color: "rgb(110, 110, 115)", "text-align": "start" },
        ),
      },
    ],
  },
  {
    name: "list zh",
    example: "list",
    lang: "zh-Hant",
    widths: [1200],
    checks: [
      {
        target: title,
        want: kit("Traditional Chinese a step taller, as cui-body-tight is", { "line-height": "23px" }),
      },
      {
        target: text,
        want: kit("Traditional Chinese a pixel taller, as cui-body-reduced-tight is", { "line-height": "19px" }),
      },
      {
        target: aside,
        want: kit("Traditional Chinese a pixel taller, as cui-body-reduced is", { "line-height": "21px" }),
      },
    ],
  },
]);
