import { kit, look, record } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { homeFooter } from "../../../reference/apple.com/records/home-footer.ts";
import { product } from "../../../reference/apple.com/records/product.ts";

const section = ".cui-global-footer-section:first-child";
const size = ["font-size", "line-height", "font-weight"];
const opened = [{ click: `${section} .cui-global-footer-title label` }];

export const table = look(import.meta.dirname, [
  {
    name: "footer",
    example: "footer",
    checks: [
      { target: ".cui-global-footer", want: record(home, "footer", [...size, "color", "background-color"]) },
      {
        target: ".cui-global-footer-content",
        want: record(home, "footer.content", ["max-width", "padding-left", "padding-right"]),
      },
      { target: ".cui-global-footer-legal", want: record(home, "footer.footer", ["padding-top", "padding-bottom"]) },
      {
        target: ".cui-global-footer-copyright",
        want: record(home, "footer.copyright", [...size, "color", "margin-top"]),
      },
      {
        target: ".cui-global-footer-copyright a",
        want: record(home, "footer.legal-link", ["color", "text-decoration-line"]),
      },
      {
        target: ".cui-global-footer",
        want: kit(
          "the body's last child at the window's foot on a page shorter than the window, not under the last line of a short page",
          { "box-top": { 1200: "731px", 900: "731px", 390: "753px" } },
        ),
      },
      {
        target: ".cui-global-footer-copyright a",
        state: "hover",
        want: kit("a link in the copyright underlined under the pointer, as apple.com's footer links", {
          "text-decoration-line": "underline",
        }),
      },
    ],
  },
  {
    name: "touch target",
    example: "footer",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-global-footer-copyright a",
        pseudo: "::after",
        want: kit("the company link's target 44pt on a touch screen, the HIG's default, past its 16px line", {
          height: "44px",
        }),
      },
    ],
  },
  {
    name: "dark",
    example: "directory",
    dark: true,
    widths: [1600, 1200, 900],
    checks: [
      { target: ".cui-global-footer", want: record(product, "footer", ["color", "background-color"]) },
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
    name: "directory-wide",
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
    name: "directory-phone",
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
    name: "directory-open",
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
    name: "directory step at 834px",
    example: "directory",
    widths: [834, 833],
    checks: [
      {
        target: ".cui-global-footer-content",
        want: kit(
          "22px in from 834px, 16px to 833px: apple.com's footer steps there, with the global nav (reference/apple.com/MEASURED.md, not read at these widths)",
          {
            "padding-left": { 834: "22px", 833: "16px" },
            "padding-right": { 834: "22px", 833: "16px" },
          },
        ),
      },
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
    name: "directory open at once",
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
    name: "directory toggle focus",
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
    name: "directory touch targets",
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
