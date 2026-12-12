import { kit, look, record } from "../../../test/harness/look.ts";
import type { Input } from "../../../test/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { homeTw } from "../../../reference/apple.com/records/home-tw.ts";
import { navSelect } from "../../../reference/apple.com/records/nav-select.ts";
import { newsroom } from "../../../reference/apple.com/records/newsroom.ts";

const list = ".cui-globalnav-list";
const wordmark = ".cui-globalnav-wordmark";
const button = ".cui-globalnav-open";
const closeX = ".cui-globalnav-close";
const link = `${list} > li:nth-child(3) > .cui-globalnav-link`;
const link2 = `${list} > li:nth-child(4) > .cui-globalnav-link`;
const post = `${list} > li:nth-child(6) > .cui-globalnav-link`;
const name =
  "the site's name in the kit's type, cui-body-reduced's at 600: apple.com's bar draws its logo, no name (the one site's bar wrote this type)";
const clear =
  "an in-page target (the skip link's #main) lands below the bar: the page's scroll padding is the bar's height";
const rows =
  "shown with the sheet, where apple.com's fade in 240ms from 200ms (home:menu.row, home:menu.open's animations): a phone's menu is read at once (DESIGN.md decision 25)";
const asLink = "a POST item (sign out) is a <button>, drawn as the link: each value equal to the link's beside it";
const xLine =
  "apple.com's X: its lines from (3.5, 3.5) to (15, 15) and from (3.5, 15) to (15, 3.5), the end of its animation (reference/icons/)";
const opened: Input[] = [{ click: button }];
const tab: Input[] = [{ key: "Tab" }];

export const table = look(import.meta.dirname, [
  {
    name: "post-bar",
    example: "post",
    widths: [1600, 1200, 900],
    checks: [
      { target: post, want: record(home, "nav.link", ["font-size", "line-height", "font-weight", "color"]) },
      { target: post, state: "hover", want: record(home, "nav.link", ["color"], { state: "hover" }) },
      {
        target: post,
        want: record(home, "nav.link-box", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "padding-left",
          "padding-right",
          "box-height",
          "text-decoration-line",
        ]),
      },
      {
        target: link,
        want: kit(asLink, {
          "font-family":
            '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
          "font-style": "normal",
          "text-align": "start",
          "vertical-align": "baseline",
          "border-top-width": "0px",
          "border-left-width": "0px",
          "background-color": "rgba(0, 0, 0, 0)",
          cursor: "pointer",
          "margin-top": "0px",
          "margin-left": "0px",
          "box-sizing": "border-box",
          "box-top": "0px",
          opacity: "1",
        }),
      },
      {
        target: post,
        want: kit(asLink, {
          "font-family":
            '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
          "font-style": "normal",
          "text-align": "start",
          "vertical-align": "baseline",
          "border-top-width": "0px",
          "border-left-width": "0px",
          "background-color": "rgba(0, 0, 0, 0)",
          cursor: "pointer",
          "margin-top": "0px",
          "margin-left": "0px",
          "box-sizing": "border-box",
          "box-top": "0px",
          opacity: "1",
        }),
      },
    ],
  },
  {
    name: "post-menu",
    example: "post",
    inputs: opened,
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      {
        target: post,
        want: record(home, "menu.link", [
          "font-size",
          "line-height",
          "font-weight",
          "color",
          "display",
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
          "box-height",
        ]),
      },
      { target: post, state: "hover", want: record(home, "menu.link", ["color"], { state: "hover" }) },
      {
        target: link2,
        want: kit(asLink, {
          "font-family":
            '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
          "font-style": "normal",
          "text-align": "start",
          "vertical-align": "baseline",
          "border-top-width": "0px",
          "border-left-width": "0px",
          "background-color": "rgba(0, 0, 0, 0)",
          cursor: "pointer",
          "margin-top": "0px",
          "margin-left": "0px",
          "box-sizing": "border-box",
          opacity: "1",
          "box-left": "0px",
          "box-width": "390px",
        }),
      },
      {
        target: post,
        want: kit(asLink, {
          "font-family":
            '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
          "font-style": "normal",
          "text-align": "start",
          "vertical-align": "baseline",
          "border-top-width": "0px",
          "border-left-width": "0px",
          "background-color": "rgba(0, 0, 0, 0)",
          cursor: "pointer",
          "margin-top": "0px",
          "margin-left": "0px",
          "box-sizing": "border-box",
          opacity: "1",
          "box-left": "0px",
        }),
      },
      {
        target: post,
        chromiumAlone: "its words' width, which WebKit shapes in Inter a fraction wider",
        want: kit(asLink, { "box-width": "205.640625px" }),
      },
    ],
  },
  {
    name: "bar",
    example: "globalnav",
    widths: [1600, 1200, 900],
    checks: [
      { target: ".cui-globalnav", want: record(home, "nav", ["box-height", "background-color", "backdrop-filter"]) },
      {
        target: ".cui-globalnav-content",
        want: record(home, "nav.content", ["max-width", "padding-left", "padding-right"]),
      },
      {
        target: list,
        want: record(home, "nav.list", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "margin-left",
          "margin-right",
          "box-height",
        ]),
      },
      { target: link, want: record(home, "nav.link", ["font-size", "line-height", "font-weight", "color"]) },
      { target: link, state: "hover", want: record(home, "nav.link", ["color"], { state: "hover" }) },
      {
        target: link,
        want: record(home, "nav.link-box", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "padding-left",
          "padding-right",
          "box-height",
          "text-decoration-line",
        ]),
      },
      {
        target: wordmark,
        want: record(home, "nav.logo", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "padding-left",
          "padding-right",
          "box-height",
          "box-left",
          "color",
        ]),
      },
      { target: wordmark, state: "hover", want: record(home, "nav.logo", ["color"], { state: "hover" }) },
      {
        target: wordmark,
        want: kit(name, {
          "font-size": "14px",
          "line-height": "20px",
          "font-weight": "600",
          "letter-spacing": "-0.0812px",
        }),
      },
      { target: button, want: record(home, "nav.menutrigger", ["box-height"], { at: { 1600: 900, 1200: 900 } }) },
    ],
  },
  {
    name: "phone",
    example: "globalnav",
    widths: [390],
    checks: [
      { target: ".cui-globalnav", want: record(home, "nav", ["box-height"]) },
      {
        target: ".cui-globalnav",
        want: record(home, "nav", ["background-color", "backdrop-filter"], { at: { 390: 900 } }),
      },
      {
        target: ".cui-globalnav-content",
        want: record(home, "nav.content", ["max-width", "padding-left", "padding-right"]),
      },
      { target: list, want: record(home, "nav.list", ["box-height"]) },
      {
        target: wordmark,
        want: record(home, "nav.logo", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "padding-left",
          "padding-right",
          "box-height",
          "box-left",
          "color",
        ]),
      },
      {
        target: wordmark,
        want: kit(name, {
          "font-size": "14px",
          "line-height": "20px",
          "font-weight": "600",
          "letter-spacing": "-0.0812px",
        }),
      },
      {
        target: button,
        want: record(home, "nav.menutrigger", [
          "display",
          "flex-direction",
          "flex-wrap",
          "align-items",
          "justify-content",
          "box-height",
          "box-left",
          "color",
          "opacity",
          "cursor",
        ]),
      },
      { target: button, state: "hover", want: record(home, "nav.menutrigger", ["opacity"], { state: "hover" }) },
      { target: `${button} path:first-child`, want: record(home, "nav.menutrigger-bread", ["stroke-width"]) },
      {
        target: `${list} > li:nth-child(2)`,
        want: kit("the close button is the opened menu's", { "box-height": "0px" }),
      },
      {
        target: link,
        want: kit(
          "to 833px the links are the menu's rows, not the bar's: apple.com's bar holds the logo, the search, the bag and the button",
          { "box-height": "0px" },
        ),
      },
    ],
  },
  {
    name: "select",
    example: "globalnav",
    widths: [1600, 390],
    checks: [
      { target: ".cui-globalnav", want: record(navSelect, "nav", ["user-select"]) },
      { target: list, want: record(navSelect, "list", ["user-select"]) },
      { target: wordmark, want: record(navSelect, "logo", ["user-select"]) },
      { target: button, want: record(navSelect, "menutrigger", ["user-select"], { at: { 1600: 390 } }) },
    ],
  },
  {
    name: "menu-zh-hant",
    example: "globalnav",
    lang: "zh-Hant",
    inputs: opened,
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [{ target: link2, want: record(homeTw, "menu.link", ["line-height", "letter-spacing"]) }],
  },
  {
    name: "nav boundary",
    example: "globalnav",
    widths: [833, 834],
    reducedMotion: true,
    checks: [
      {
        target: link,
        want: kit(
          "the nav's own step at 834px, apple.com's measured width (DESIGN.md): to 833px a link is the menu's row, hidden in the bar; from 834px the bar's row, 44px",
          { "box-height": { 833: "0px", 834: "44px" } },
        ),
      },
    ],
  },
  {
    name: "menu",
    example: "globalnav",
    inputs: opened,
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      { target: ".cui-globalnav", want: record(home, "menu.open", ["box-height"]) },
      { target: list, want: record(home, "menu.content", ["background-color", "box-top", "box-left", "box-height"]) },
      { target: list, want: record(home, "menu.list", ["padding-bottom"]) },
      { target: link, want: record(home, "menu.link-first", ["padding-top", "box-top", "box-height"]) },
      {
        target: link2,
        want: record(home, "menu.link", [
          "font-size",
          "line-height",
          "font-weight",
          "color",
          "display",
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
          "box-top",
          "box-height",
        ]),
      },
      { target: link2, state: "hover", want: record(home, "menu.link", ["color"], { state: "hover" }) },
      // apple.com fades the links themselves; ciderui their items
      { target: `${list} > li:nth-child(1)`, want: record(home, "menu.logo", ["opacity", "visibility"]) },
      { target: closeX, want: record(home, "menu.trigger", ["color", "opacity", "box-height", "box-left", "box-top"]) },
      {
        target: closeX,
        want: kit("apple.com's 48px square, where the menu's button is (home:nav.menutrigger at 390px)", {
          "box-width": "48px",
        }),
      },
      {
        target: `${closeX} path:first-child`,
        want: kit(xLine, {
          "box-x": "3.499969482421875px",
          "box-y": "3.4999771118164062px",
          "box-width": "11.50006103515625px",
          "box-height": "11.500045776367188px",
        }),
      },
      {
        target: `${closeX} path:last-child`,
        want: kit(xLine, {
          "box-x": "3.499969482421875px",
          "box-y": "3.4999771118164062px",
          "box-width": "11.50006103515625px",
          "box-height": "11.500045776367188px",
        }),
      },
      { target: "html", want: record(home, "menu.root", ["overflow-y"]) },
    ],
  },
  {
    name: "menu-motion",
    example: "globalnav",
    inputs: opened,
    widths: [390],
    height: 900,
    checks: [
      {
        target: `${list} > li:nth-child(1)`,
        want: record(home, "menu.logo", [
          "transition-property",
          "transition-duration",
          "transition-timing-function",
          "transition-delay",
        ]),
      },
      {
        target: `${list} > li:nth-child(3)`,
        want: kit(rows, {
          "transition-duration": "0s",
          "animation-name": "none",
          "animation-duration": "0s",
          "animation-delay": "0s",
        }),
      },
      {
        target: list,
        want: kit(
          "apple.com's ground and height in 450ms (home:menu.open's animations; its computed transition names its ground alone, its height's declared in a state between)",
          {
            "transition-property": "height, background-color",
            "transition-duration": "0.45s, 0.45s",
            "transition-timing-function": "cubic-bezier(0.4, 0, 0.6, 1), cubic-bezier(0.4, 0, 0.6, 1)",
          },
        ),
      },
      {
        target: `${closeX} path:first-child`,
        want: kit("apple.com's lines turn in 0.24s (their SVG animation, reference/icons/)", {
          "transition-property": "transform",
          "transition-duration": "0.24s",
          "transition-timing-function": "cubic-bezier(0.4, 0, 0.6, 1)",
        }),
      },
    ],
  },
  {
    name: "menu-closed",
    example: "globalnav",
    inputs: [...opened, { click: closeX }],
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      { target: list, want: record(home, "nav.list", ["box-height"]) },
      {
        target: list,
        want: kit("closed, the bar's row again (reference/popover/)", {
          position: "static",
          "background-color": "rgba(0, 0, 0, 0)",
        }),
      },
      { target: "html", want: kit("the page scrolls again", { "overflow-y": "visible" }) },
      { target: link, want: kit("the links are the menu's again", { "box-height": "0px" }) },
      {
        target: button,
        want: kit("the X closes it, the focus back on the menu's button (reference/popover/)", { focused: "true" }),
      },
    ],
  },
  {
    name: "menu-closed-at-once",
    example: "globalnav",
    inputs: [...opened, { click: closeX }],
    widths: [390],
    height: 900,
    firstFrame: true,
    checks: [
      {
        target: list,
        want: kit("closed at once, out of the top layer (apple.com's runs its motion back)", {
          position: "static",
          "box-height": "48px",
        }),
      },
    ],
  },
  {
    name: "menu-tab-out",
    example: "after",
    inputs: [...opened, ...tab, ...tab, ...tab, ...tab, ...tab],
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      {
        target: ".after",
        want: kit("Tab past its last link leaves it for the page: no script holds the focus in it (apple.com's does)", {
          focused: "true",
        }),
      },
    ],
  },
  {
    name: "menu-widened",
    example: "globalnav",
    inputs: opened,
    widths: [390, 900, 1600],
    reducedMotion: true,
    checks: [
      {
        target: list,
        want: kit("the menu fills the window: the browser places a popover at its content's width", {
          width: { 390: "390px", 900: "900px", 1600: "1600px" },
          left: "0px",
          right: "0px",
        }),
      },
      {
        target: link2,
        want: kit("opened, the menu is a sheet at any width: its rows", { "font-size": "28px", "box-top": "93px" }),
      },
      {
        target: closeX,
        want: kit("opened, the menu is a sheet at any width: its close button", {
          "box-height": "48px",
          opacity: "0.8",
        }),
      },
    ],
  },
  {
    name: "menu-start",
    example: "globalnav",
    inputs: opened,
    widths: [390],
    height: 900,
    firstFrame: true,
    checks: [
      { target: `${list} > li:nth-child(3)`, want: kit(rows, { opacity: "1", transform: "none" }) },
      {
        target: list,
        want: kit(
          "a departure at the reveal's start: apple.com's sheet grows from the bar's 48px and its white ground (home:menu.open's animations); ciderui's grows from its content's height, transparent \u2014 this Chromium ignores a popover's @starting-style where the element renders closed (the bar's logo lives in its list), and the bar is not restructured for the first frames of a reveal (measured in the browser, 2026-11-07)",
          { "box-height": "84px", "background-color": "rgba(0, 0, 0, 0)" },
        ),
      },
    ],
  },
  {
    name: "menu-focus",
    example: "globalnav",
    inputs: opened,
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      {
        target: closeX,
        want: kit(
          "opened, the focus is on the X (autofocus; reference/popover/): the menu's button beside the list, as a popover opened by a button inside it holds the focus on that button",
          { focused: "true" },
        ),
      },
    ],
  },
  {
    name: "menu-tab",
    example: "globalnav",
    inputs: [...opened, ...tab],
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      {
        target: link,
        want: kit(
          "Tab goes from the X to the first link, not back to a button (reference/popover/): the X second in the list, after the wordmark",
          { focused: "true" },
        ),
      },
    ],
  },
  {
    name: "menu-escape",
    example: "globalnav",
    inputs: [...opened, { key: "Escape" }],
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      { target: list, want: kit("Escape closes it", { position: "static" }) },
      { target: button, want: kit("the focus back on the menu's button (reference/popover/)", { focused: "true" }) },
    ],
  },
  {
    name: "dark",
    example: "globalnav",
    dark: true,
    checks: [
      {
        target: ".cui-globalnav",
        want: record(newsroom, "nav", ["background-color", "backdrop-filter"], { at: { 390: 900 } }),
      },
      { target: button, want: record(newsroom, "nav.menutrigger", ["color", "opacity"], { at: { 1200: 900 } }) },
    ],
  },
  {
    // a pointer hovers the menu's button where it is shown, to 833px
    name: "dark button hovered",
    example: "globalnav",
    dark: true,
    widths: [390],
    checks: [
      { target: button, state: "hover", want: record(newsroom, "nav.menutrigger", ["opacity"], { state: "hover" }) },
    ],
  },
  {
    name: "dark-links",
    example: "globalnav",
    dark: true,
    widths: [1600, 1200, 900],
    checks: [
      { target: link, want: record(newsroom, "nav.link", ["color"]) },
      { target: link, state: "hover", want: record(newsroom, "nav.link", ["color"], { state: "hover" }) },
    ],
  },
  {
    name: "dark-menu",
    example: "globalnav",
    dark: true,
    inputs: opened,
    widths: [390],
    height: 900,
    reducedMotion: true,
    checks: [
      { target: list, want: record(newsroom, "menu.content", ["background-color"]) },
      { target: link2, want: record(newsroom, "menu.link", ["color"]) },
      { target: link2, state: "hover", want: record(newsroom, "menu.link", ["color"], { state: "hover" }) },
      { target: closeX, want: record(newsroom, "menu.trigger", ["color", "opacity"]) },
    ],
  },
  {
    name: "sticky-phone",
    example: "scrolled",
    widths: [390],
    inputs: [{ click: ".to" }],
    checks: [
      {
        target: ".cui-globalnav",
        want: kit("the bar stays at the top as the page scrolls, over it (DESIGN.md rule 6's exception)", {
          position: "sticky",
          top: "0px",
          "z-index": "9999",
          "box-top": "0px",
        }),
      },
      { target: "#target", want: kit(clear, { "box-top": "48px" }) },
    ],
  },
  {
    name: "sticky-bar",
    example: "scrolled",
    widths: [1200],
    inputs: [{ click: ".to" }],
    checks: [
      {
        target: ".cui-globalnav",
        want: kit("the bar stays at the top as the page scrolls, over it (DESIGN.md rule 6's exception)", {
          position: "sticky",
          top: "0px",
          "z-index": "9999",
          "box-top": "0px",
        }),
      },
      { target: "#target", want: kit(clear, { "box-top": "44px" }) },
    ],
  },
]);
