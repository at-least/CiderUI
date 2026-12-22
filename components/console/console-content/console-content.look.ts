import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { overview640 } from "../../../reference/asc/records/overview-640.ts";
import { overview641 } from "../../../reference/asc/records/overview-641.ts";
import { overview735 } from "../../../reference/asc/records/overview-735.ts";
import { overview736 } from "../../../reference/asc/records/overview-736.ts";
import { overview1023 } from "../../../reference/asc/records/overview-1023.ts";
import { overview1024 } from "../../../reference/asc/records/overview-1024.ts";
import { overview1025 } from "../../../reference/asc/records/overview-1025.ts";
import { overview1068 } from "../../../reference/asc/records/overview-1068.ts";
import { overview1069 } from "../../../reference/asc/records/overview-1069.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const content = ".cui-console-content";
const room = "the sidebar's room dropped in the column (the toolkit's sidebar stands at the window's edge)";

export const table = look(import.meta.dirname, [
  {
    name: "content wide",
    example: "content",
    widths: [1920, 1440, 1025],
    checks: [
      {
        target: content,
        want: tb(tokens, {
          "max-width": "component-Content-legacy-maxWidth",
          "padding-left": "component-Content-legacy-xl-paddingInline",
          "padding-right": "component-Content-legacy-xl-paddingInline",
          "column-gap": "space-spacer-30",
        }),
      },
      { target: content, want: asc(overview1025, "content", ["padding-left", "padding-right"]) },
      {
        target: content,
        want: kit(
          "centered at its widest; the sidebar's 225px (App Store Connect's menu: analytics menu.item) beside the page",
          {
            "box-left": { 1920: "240px", 1440: "0px", 1025: "0px" },
            "grid-template-columns": { 1920: "225px 1105px", 1440: "225px 1105px", 1025: "225px 690px" },
          },
        ),
      },
      {
        target: `${content} .cui-console-sidebar-menu-item[aria-current]`,
        want: kit("the sidebar's items flush with the column, as the analytics menu's are", {
          "box-left": { 1920: "280px", 1440: "40px", 1025: "40px" },
          "box-width": "225px",
        }),
      },
      {
        target: `${content} main`,
        want: kit("the page 30px past the sidebar's column", {
          "box-left": { 1920: "535px", 1440: "295px", 1025: "295px" },
        }),
      },
      {
        target: `${content} .cui-console-sidebar-header`,
        want: kit(room, { "padding-left": "0px", "padding-right": "0px" }),
      },
      {
        target: `${content}-main`,
        want: kit(
          "the page 32px under the window's top and 64px over its foot: crashcart's and the store server's own (pt-8, pb-16), App Store Connect's unread",
          { "padding-top": "32px", "padding-bottom": "64px" },
        ),
      },
      {
        target: `${content} .cui-console-sidebar-body`,
        want: kit(room, { "padding-left": "0px", "padding-right": "0px" }),
      },
    ],
  },
  {
    name: "content at the sidebar's step",
    example: "content",
    widths: [1024],
    checks: [
      {
        target: content,
        want: tb(tokens, {
          "padding-left": "component-Content-legacy-md-paddingInline",
          "padding-right": "component-Content-legacy-md-paddingInline",
        }),
      },
      { target: content, want: asc(overview1024, "content", ["padding-left", "padding-right"]) },
      { target: `${content} .cui-console-sidebar`, want: asc(overview1024, "sidebar", ["display"]) },
      {
        target: content,
        want: kit("the sidebar beside the page from 1024px, in the middle room the toolkit's Content keeps to 1024px", {
          "grid-template-columns": "225px 721px",
        }),
      },
      {
        target: `${content} .cui-console-sidebar-menu-item[aria-current]`,
        want: kit("the sidebar's items flush with the column", { "box-left": "24px" }),
      },
      { target: `${content} main`, want: kit("the page 30px past the sidebar's column", { "box-left": "279px" }) },
    ],
  },
  {
    // opened at 900px and the window then widened, as a tablet is turned
    name: "content with its sheet open past the sidebar's step",
    example: "content",
    widths: [900, 1200],
    inputs: [{ click: ".cui-console-sidebar-open" }],
    checks: [
      {
        target: `${content} .cui-console-sidebar`,
        want: kit(
          "a sheet the window widened under stays the sheet until it is closed: a browser keeps an open popover out of the page's flow, so it cannot stand in its column",
          {
            position: "fixed",
            "background-color": "oklch(1 0 0)",
            "box-left": "11px",
            "box-top": "11px",
            "box-width": "248px",
          },
        ),
      },
      {
        target: `${content} .cui-console-sidebar-header`,
        want: kit("and keeps the sheet's own room", { "padding-left": "11px", "padding-right": "11px" }),
      },
      {
        target: `${content} .cui-console-sidebar-close`,
        want: kit("and its close button", { display: "flex" }),
      },
      {
        target: `${content} main`,
        want: kit("the page in its own column, where it stands once the sheet is closed, not in the sidebar's", {
          "box-left": { 900: "24px", 1200: "295px" },
          "box-width": { 900: "852px", 1200: "865px" },
        }),
      },
    ],
  },
  {
    name: "content tablet",
    example: "content",
    widths: [1023, 641],
    checks: [
      {
        target: content,
        want: tb(tokens, {
          "padding-left": "component-Content-legacy-md-paddingInline",
          "padding-right": "component-Content-legacy-md-paddingInline",
        }),
      },
      {
        target: content,
        want: kit("one column below 1024px: the sidebar is a sheet there", { display: "block" }),
      },
      { target: `${content} .cui-console-sidebar`, want: kit("the closed sheet", { display: "none" }) },
    ],
  },
  {
    name: "content below the sidebar's step",
    example: "content",
    widths: [1023],
    checks: [
      { target: content, want: asc(overview1023, "content", ["padding-left", "padding-right"]) },
      { target: `${content} .cui-console-sidebar`, want: asc(overview1023, "sidebar.column", ["display"]) },
    ],
  },
  {
    name: "content across App Store Connect's older steps",
    example: "content",
    widths: [1069, 1068],
    checks: [
      { target: content, want: asc(overview1069, "content", ["padding-left", "padding-right"]) },
      { target: content, want: asc(overview1068, "content", ["padding-left", "padding-right"]) },
      { target: `${content} .cui-console-sidebar`, want: asc(overview1069, "sidebar", ["display"]) },
      { target: `${content} .cui-console-sidebar`, want: asc(overview1068, "sidebar", ["display"]) },
    ],
  },
  {
    name: "content at App Store Connect's older phone step",
    example: "content",
    widths: [736],
    checks: [{ target: content, want: asc(overview736, "content", ["padding-left", "padding-right"]) }],
  },
  {
    name: "content below App Store Connect's older phone step",
    example: "content",
    widths: [735],
    checks: [{ target: content, want: asc(overview735, "content", ["padding-left", "padding-right"]) }],
  },
  {
    name: "content past the phone's step",
    example: "content",
    widths: [641],
    checks: [{ target: content, want: asc(overview641, "content", ["padding-left", "padding-right"]) }],
  },
  {
    name: "content phone",
    example: "content",
    widths: [640, 390],
    checks: [
      {
        target: content,
        want: tb(tokens, {
          "padding-left": "component-Content-legacy-sm-paddingInline",
          "padding-right": "component-Content-legacy-sm-paddingInline",
        }),
      },
      { target: content, want: asc(overview640, "content", ["padding-left", "padding-right"]) },
    ],
  },
  {
    name: "content rhythm",
    example: "rhythm",
    widths: [1200, 390],
    checks: [
      {
        target: `${content}-main`,
        want: kit(
          "the page's head and its sections 40px apart, the room crashcart and the store server each wrote (gap-10); a grid, so a part the page hides leaves no room",
          { display: "grid", "row-gap": "40px" },
        ),
      },
      {
        target: `${content}-main > .cui-console-section:last-child`,
        want: kit("the second section 40px under the first", { "box-y": { 1200: "240px", 390: "246px" } }),
      },
    ],
  },
  {
    name: "content open",
    example: "content",
    widths: [390],
    checks: [
      {
        target: `${content}-main > .cui-console-sidebar-open`,
        want: kit("the sheet's button its own size, not the column's", {
          "justify-self": "start",
          "box-width": "16px",
        }),
      },
      { target: `${content}-main > header`, want: kit("40px under the button", { "box-y": "102px" }) },
    ],
  },
]);
