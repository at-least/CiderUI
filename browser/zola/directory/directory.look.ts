import { home } from "../../../reference/apple.com/records/home.ts";
import { homeFooter } from "../../../reference/apple.com/records/home-footer.ts";
import { product } from "../../../reference/apple.com/records/product.ts";
import { kit, look, record } from "../../harness/look.ts";

const section = ".cui-global-footer-section:first-child";
const size = ["font-size", "line-height", "font-weight"];
const opened = [{ click: `${section} .cui-global-footer-title label` }];

export const table = look(import.meta.dirname, [
  {
    name: "dark",
    example: "directory",
    dark: true,
    widths: [1600, 1200, 900],
    checks: [
      { target: `${section} .cui-global-footer-title`, want: record(product, "footer.title", ["color"]) },
      { target: `${section} .cui-global-footer-list a`, want: record(product, "footer.link", ["color"]) },
    ],
  },
  {
    name: "directory",
    example: "directory",
    checks: [
      {
        target: ".cui-global-footer-directory",
        want: record(home, "footer.directory", ["display", "flex-direction", "flex-wrap", "padding-top"]),
      },
    ],
  },
  {
    // apple.com's column holds sections; here a section is the column, read against its column
    name: "wide",
    example: "directory",
    widths: [1600, 1200, 900],
    checks: [
      { target: section, want: record(home, "footer.column", ["flex-grow", "flex-shrink", "flex-basis"]) },
      { target: `${section} .cui-global-footer-title`, want: record(home, "footer.title", [...size, "color"]) },
      {
        target: `${section} .cui-global-footer-title`,
        want: record(home, "footer.title-text", ["margin-right", "margin-bottom"]),
      },
      {
        target: `${section} .cui-global-footer-list`,
        want: record(home, "footer.list", ["margin-right", "padding-top", "padding-bottom"]),
      },
      {
        target: `${section} .cui-global-footer-list li:first-child`,
        want: record(home, "footer.item", ["margin-bottom"]),
      },
      {
        target: `${section} .cui-global-footer-list li:last-child`,
        want: record(home, "footer.item-last", ["margin-bottom"]),
      },
      {
        target: `${section} .cui-global-footer-list a`,
        want: record(home, "footer.link", [...size, "color", "text-decoration-line"]),
      },
      {
        target: `${section} .cui-global-footer-list a`,
        state: "hover",
        want: record(home, "footer.link", ["color", "text-decoration-line"], { state: "hover" }),
      },
      {
        target: `${section} .cui-global-footer-toggle`,
        want: kit("its toggle gone from 834px: every section shown", { display: "none" }),
      },
    ],
  },
  {
    name: "phone",
    example: "directory",
    widths: [390],
    checks: [
      {
        target: section,
        want: record(home, "footer.section-phone", [
          "padding-left",
          "padding-right",
          "padding-bottom",
          "margin-left",
          "position",
          "box-height",
        ]),
      },
      {
        target: section,
        pseudo: "::after",
        want: record(home, "footer.section-rule", [
          "content",
          "position",
          "bottom",
          "left",
          "right",
          "height",
          "background-color",
        ]),
      },
      {
        target: `${section} .cui-global-footer-title label`,
        want: record(home, "footer.title-button", [
          ...size,
          "color",
          "padding-top",
          "padding-bottom",
          "cursor",
          "box-height",
        ]),
      },
      {
        target: `${section} .cui-global-footer-title svg`,
        want: record(home, "footer.title-icon", ["color", "margin-top", "box-height"]),
      },
      {
        target: `${section} .cui-global-footer-title svg`,
        want: kit(
          "its turn the kit's one chevron turn, 0.32s cubic-bezier(.4,0,.6,1), the accordion's, where apple.com's reads 0.3s ease here",
          {
            "transition-property": "transform",
            "transition-duration": "0.32s",
            "transition-timing-function": "cubic-bezier(0.4, 0, 0.6, 1)",
          },
        ),
      },
      {
        target: `${section} .cui-global-footer-list`,
        want: kit(
          "closed, its links out of sight and out of the focus order (apple.com's hidden: home:footer.list-closed)",
          { display: "none" },
        ),
      },
    ],
  },
  {
    name: "open",
    example: "directory",
    widths: [390],
    inputs: opened,
    checks: [
      {
        target: `${section} .cui-global-footer-list`,
        want: record(homeFooter, "list.open", ["padding-top", "padding-bottom"]),
      },
      {
        target: `${section} .cui-global-footer-list li:first-child`,
        want: record(homeFooter, "item.open", ["box-height"]),
      },
      {
        target: `${section} .cui-global-footer-list a`,
        want: record(homeFooter, "link.open", [
          ...size,
          "color",
          "display",
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
        ]),
      },
      { target: `${section} .cui-global-footer-title svg`, want: record(homeFooter, "icon.open", ["color"]) },
      {
        target: `${section} .cui-global-footer-title svg`,
        want: kit("opened, its chevron turned up: apple.com's line moved to the same points", {
          transform: "matrix(1, 0, 0, -1, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "step at 834px",
    example: "directory",
    widths: [834, 833],
    checks: [
      {
        target: ".cui-global-footer-directory",
        want: kit("a row of columns from 834px, a column of sections to 833px, as apple.com's", {
          "flex-direction": { 834: "row", 833: "column" },
        }),
      },
      {
        target: `${section} .cui-global-footer-toggle`,
        want: kit("its toggle from 833px down alone", { display: { 834: "none", 833: "block" } }),
      },
    ],
  },
  {
    name: "open at once",
    example: "directory",
    widths: [390],
    inputs: opened,
    firstFrame: true,
    checks: [
      {
        target: `${section} .cui-global-footer-list`,
        want: kit("opened at once, its whole list at the click: apple.com's moves in 0.3s", {
          display: "block",
          "box-height": "105px",
        }),
      },
    ],
  },
  {
    name: "toggle focus",
    example: "directory",
    widths: [390],
    inputs: [{ key: "Tab" }],
    checks: [
      {
        target: `${section} .cui-global-footer-toggle`,
        want: kit("the toggle, out of sight, the page's first stop", { focused: "true" }),
      },
      {
        target: `${section} .cui-global-footer-title label`,
        want: kit("its focus ring on its title", {
          "outline-style": "solid",
          "outline-color": "rgb(0, 113, 227)",
          "outline-width": "2px",
          "outline-offset": "3px",
        }),
      },
    ],
  },
  {
    // from 834px: below it a closed section's links have no box
    name: "touch targets",
    example: "directory",
    touch: true,
    widths: [1200],
    checks: [
      {
        target: `${section} .cui-global-footer-title label`,
        want: kit("a section's title 44px tall on a touch screen", { "box-height": "44px" }),
      },
      {
        target: `${section} .cui-global-footer-list li:first-child a`,
        want: kit(
          "a link 44px tall on a touch screen, the HIG's 44pt (Accessibility, Mobility), a tablet's columns too",
          { "box-height": "44px" },
        ),
      },
      {
        target: `${section} .cui-global-footer-list li:first-child`,
        want: kit("the list's gaps inside the links' 44px", { "margin-bottom": "0px" }),
      },
    ],
  },
]);
