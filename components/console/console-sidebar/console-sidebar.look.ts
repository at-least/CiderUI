import { asc, kit, look, tb } from "../../../browser/harness/look.ts";
import { overview1023 } from "../../../reference/asc/records/overview-1023.ts";
import { overview1024 } from "../../../reference/asc/records/overview-1024.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const sidebar = ".cui-console-sidebar";
const opened = [{ click: ".cui-console-sidebar-open" }];

export const table = look(import.meta.dirname, [
  {
    name: "sidebar",
    example: "sidebar",
    widths: [1600, 1200, 1024],
    checks: [
      { target: sidebar, want: kit("in the page from 1024px, not the sheet's full height", { bottom: "auto" }) },
      {
        target: sidebar,
        want: tb(tokens, { "box-width": "size-sidebar-width", color: "color-role-neutral-label-primary" }),
      },
      {
        target: sidebar,
        want: kit("a column: its header, list and footer one under another", { "flex-direction": "column" }),
      },
      {
        target: sidebar,
        want: kit("from 1024px it stands in the page: the toolkit's plain sidebar, no ground, no shadow", {
          display: "flex",
          position: "static",
          "background-color": "rgba(0, 0, 0, 0)",
          "box-shadow": "none",
        }),
      },
      {
        target: ".cui-console-sidebar-header",
        want: tb(tokens, {
          "padding-top": "component-Sidebar-anatomy-Header-paddingBlockStart",
          "padding-bottom": "component-Sidebar-anatomy-Header-paddingBlockEnd",
          "padding-left": "component-Sidebar-anatomy-Header-paddingInline",
          "padding-right": "component-Sidebar-anatomy-Header-paddingInline",
          "column-gap": "component-Sidebar-anatomy-Header-anatomy-Nav-gap",
          "min-height": "component-Sidebar-anatomy-Header-anatomy-Nav-minHeight",
        }),
      },
      {
        target: ".cui-console-sidebar-wordmark",
        want: tb(tokens, {
          "margin-left": "component-Sidebar-anatomy-Header-anatomy-Nav-anatomy-Wordmark-marginInlineStart",
        }),
      },
      {
        target: ".cui-console-sidebar-wordmark",
        want: kit("the wordmark the product's name, 17px on 22px at 600: the toolkit's is a picture", {
          "font-size": "17px",
          "line-height": "22px",
          "font-weight": "600",
        }),
      },
      {
        target: ".cui-console-sidebar-close",
        want: kit("from 1024px no close button: it stands in the page", { display: "none" }),
      },
      {
        target: ".cui-console-sidebar-body",
        want: tb(tokens, {
          "padding-left": "component-Sidebar-anatomy-Body-paddingInline",
          "padding-right": "component-Sidebar-anatomy-Body-paddingInline",
        }),
      },
      {
        target: ".cui-console-sidebar-footer",
        want: tb(tokens, {
          "padding-top": "component-Sidebar-anatomy-UniversalIDFooter-paddingBlockStart",
          "padding-bottom": "component-Sidebar-anatomy-UniversalIDFooter-paddingBlockEnd",
        }),
      },
      {
        target: ".cui-console-sidebar-footer .cui-console-btn",
        state: "focus",
        want: kit(
          "its button focused from the keyboard, base.css's ring (rule 9) inside the button, its own 2px in: the button starts at the sidebar's edge, where the sheet and the window clip a ring outside it",
          {
            "outline-style": "solid",
            "outline-color": "rgb(0, 113, 227)",
            "outline-width": "2px",
            "outline-offset": "-2px",
          },
        ),
      },
    ],
  },
  {
    name: "sidebar sheet tall",
    example: "open",
    widths: [390],
    height: 1400,
    inputs: opened,
    checks: [
      {
        target: ".cui-console-sidebar-footer",
        want: kit("the footer at the sheet's foot, 11px above the window's: the body takes the rest of the column", {
          "box-top": "1302px",
          "box-height": "87px",
        }),
      },
    ],
  },
  {
    name: "sidebar sheet",
    example: "open",
    widths: [390],
    inputs: opened,
    checks: [
      {
        target: sidebar,
        want: tb(tokens, {
          "box-left": "component-Sidebar-inset",
          "box-top": "component-Sidebar-inset",
          "border-top-left-radius": "component-Sidebar-borderRadius",
          "background-color": "component-Sidebar-variant-variant-opaque-backgroundColor",
          "box-shadow": "component-Sidebar-variant-variant-opaque-boxShadow",
        }),
      },
      {
        target: sidebar,
        want: kit("below 1024px, opened, a sheet over the page: a popover, fixed", {
          position: "fixed",
          display: "flex",
        }),
      },
      { target: ".cui-console-sidebar-close", want: kit("its close button shown in the sheet", { display: "flex" }) },
      { target: ".cui-console-sidebar-close", want: kit("at the header's end, 6px in", { "box-right": "242px" }) },
    ],
  },
  {
    name: "sidebar opened focus",
    example: "open",
    widths: [390],
    inputs: opened,
    checks: [
      {
        target: ".cui-console-sidebar-close",
        want: kit(
          "opened, the focus on its close button, as the global menu's (HTML's autofocus in a popover): a screen reader is in the sheet, and Escape or Return closes it",
          { focused: "true" },
        ),
      },
    ],
  },
  {
    name: "sidebar load focus",
    example: "sidebar",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-sidebar-close",
        want: kit(
          "from 1024px, the page loaded, the focus left alone: its close button stands in the page, not shown",
          { focused: "false" },
        ),
      },
    ],
  },
  {
    name: "sidebar closed",
    example: "open",
    widths: [1023, 390],
    checks: [
      { target: sidebar, want: kit("below 1024px, closed, not shown", { display: "none" }) },
      {
        target: ".cui-console-sidebar-open",
        want: kit("below 1024px, the page's button that opens it, shown", { display: "inline-flex" }),
      },
    ],
  },
  {
    name: "sidebar at its step",
    example: "sidebar",
    widths: [1024],
    checks: [{ target: sidebar, want: asc(overview1024, "sidebar", ["display"]) }],
  },
  {
    name: "sidebar below its step",
    example: "open",
    widths: [1023],
    checks: [{ target: sidebar, want: asc(overview1023, "sidebar.column", ["display"]) }],
  },
  {
    name: "sidebar open button wide",
    example: "open",
    widths: [1024],
    checks: [
      {
        target: ".cui-console-sidebar-open",
        want: kit("from 1024px no button opens it: it stands in the page", { display: "none" }),
      },
    ],
  },
  {
    name: "sidebar sheet forced colors",
    example: "open",
    widths: [390],
    inputs: opened,
    forcedColors: true,
    checks: [
      {
        target: sidebar,
        want: kit("the sheet a 1px CanvasText edge: forced colors drop its shadow, and its ground is the page's", {
          "border-top-width": "1px",
          "border-top-style": "solid",
          "border-top-color": "rgb(0, 0, 0)",
          "box-shadow": "none",
        }),
      },
    ],
  },
  {
    name: "wordmark touch",
    example: "sidebar",
    widths: [1200],
    touch: true,
    checks: [
      {
        target: ".cui-console-sidebar-wordmark",
        want: kit("the wordmark unchanged by touch, its 22px line", { "box-height": "22px" }),
      },
      {
        target: ".cui-console-sidebar-wordmark",
        pseudo: "::after",
        want: kit(
          "its target a transparent ::after 44px tall at least on a touch screen, the HIG's 44pt (22px is under its 28pt minimum), as the console's link draws one",
          { height: "44px" },
        ),
      },
    ],
  },
]);
