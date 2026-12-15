import { asc, kit, look, tb, token } from "../../../browser/harness/look.ts";
import { analyticsPage } from "../../../reference/asc/records/analytics-page.ts";
import { overview1023 } from "../../../reference/asc/records/overview-1023.ts";
import { overview1024 } from "../../../reference/asc/records/overview-1024.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const sidebar = ".cui-console-sidebar";
const opened = [{ click: ".cui-console-sidebar-open" }];

const fitted = "the secondary label fitted to 0.76 (tokens.css, decision 21)";
const item = '.cui-console-sidebar-menu > a[href="#projects"]';
const current = '.cui-console-sidebar-menu > [aria-current="page"]';
const derived = "the dark side derived (tokens.css, decision 18)";
const hoverFill = token(
  "component-DisplayList-variant-variant-sidebar-anatomy-Item-variant-effect-hover-focus-off-selected-none-backgroundColor",
);

const skip = ".cui-console-sidebar-skip";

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
        target: ".cui-console-sidebar-footer .cui-console-button",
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
  {
    name: "menu long label",
    example: "long",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-sidebar-menu-label",
        want: kit("a long label on two lines, whole, not cut with an ellipsis", { "box-height": "40px" }),
      },
    ],
  },
  {
    name: "menu",
    example: "menu",
    widths: [1600, 1200, 641],
    checks: [
      { target: ".cui-console-sidebar-menu", want: asc(analyticsPage, "menu", ["display"]) },
      { target: ".cui-console-sidebar-menu", want: kit("a column of its items", { "flex-direction": "column" }) },
      {
        target: item,
        want: tb(tokens, {
          "min-height": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-minHeight",
          "padding-top": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-paddingBlock",
          "padding-left": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-paddingInline",
          "border-top-left-radius":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-borderRadius",
          "column-gap": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-gap",
          "font-size":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-variant-selected-none-anatomy-Label-textStyle-fontSize",
          "line-height":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-variant-selected-none-anatomy-Label-textStyle-lineHeight",
          "font-weight":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-variant-selected-none-anatomy-Label-textStyle-fontWeight",
          color: "component-DisplayList-anatomy-Item-variant-colorRole-neutral-effect-default-anatomy-Label-color",
        }),
      },
      {
        target: item,
        want: kit(
          "no ground at rest: transparent, where the toolkit writes its transparent white, oklch(1 0 0 / 0), the same nothing",
          { "background-color": "rgba(0, 0, 0, 0)" },
        ),
      },
      { target: item, state: "hover", want: tb(tokens, { "background-color": hoverFill }) },
      {
        target: item,
        state: "press",
        want: kit(
          "pressed as hovered: the toolkit's pressed fill, oklch(42.6% 0.008 286 / 0.03), is no step of its palette",
          { "background-color": "oklch(0.575 0.012 286 / 0.03)" },
        ),
      },
      {
        target: current,
        want: tb(tokens, {
          "background-color":
            "component-DisplayList-variant-variant-sidebar-anatomy-Item-variant-effect-default-focus-off-selected-fill-backgroundColor",
          "font-weight":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Item-variant-selected-fill-anatomy-Label-textStyle-fontWeight",
        }),
      },
      {
        target: ".cui-console-sidebar-menu-title",
        want: tb(tokens, {
          "font-size":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Heading-textStyle-fontSize",
          "line-height":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Heading-textStyle-lineHeight",
          "font-weight":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Heading-textStyle-fontWeight",
          "padding-top":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Header-paddingBlockStart",
          "padding-bottom":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Header-paddingBlockEnd",
          "padding-left":
            "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-Header-paddingInline",
          "margin-top": "component-DisplayList-variant-variant-sidebar-anatomy-groupGap-marginBlockEnd",
        }),
      },
      { target: ".cui-console-sidebar-menu-title", want: kit(fitted, { color: "oklch(0.359 0.012 285.8 / 0.76)" }) },
      {
        target: `${item} .cui-console-sidebar-menu-label`,
        want: kit("a long label wraps, whole: an ellipsis left two pages that begin alike unreadable apart", {
          "white-space": "normal",
          "text-overflow": "clip",
          "overflow-wrap": "anywhere",
        }),
      },
      {
        target: ".cui-console-sidebar-menu-rule",
        want: tb(tokens, {
          "margin-top": "component-DisplayList-variant-variant-sidebar-anatomy-HR-marginBlock",
          "margin-left": "component-DisplayList-variant-pageScale-desktop-variant-sidebar-anatomy-HR-marginInline",
          "background-color": "color-role-neutral-border-secondary",
          "box-height": "border-width-fine",
        }),
      },
      {
        target: `${item} > svg`,
        want: kit(
          "its icon Lucide's, 20px in 24px (the toolkit's art's least width): the toolkit draws SF Symbols at its text's size",
          { "box-width": "24px", "box-height": "20px" },
        ),
      },
    ],
  },
  {
    name: "menu phone",
    example: "menu",
    widths: [640, 390],
    checks: [
      {
        target: item,
        want: tb(tokens, {
          "min-height": "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-minHeight",
          "padding-top": "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-paddingBlock",
          "padding-left": "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-paddingInline",
          "border-top-left-radius":
            "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-borderRadius",
          "font-size":
            "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-variant-selected-none-anatomy-Label-textStyle-fontSize",
          "line-height":
            "component-DisplayList-variant-pageScale-mobile-variant-sidebar-anatomy-Item-variant-selected-none-anatomy-Label-textStyle-lineHeight",
        }),
      },
      {
        target: ".cui-console-sidebar-menu-title",
        want: kit("a heading lined up with its rows, in their size", {
          "padding-left": "15px",
          "font-size": "13px",
          "line-height": "18px",
        }),
      },
    ],
  },
  {
    name: "menu forced colors",
    example: "menu",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: current,
        want: kit(
          "the current page the theme's Highlight under HighlightText: forced colors drop the fill, and it read as the others",
          { "background-color": "rgba(5, 0, 73, 0.8)", color: "rgb(255, 255, 255)" },
        ),
      },
      {
        target: item,
        want: kit("an item that is not the current page has no fill of its own, forced colors or not", {
          "background-color": "rgba(255, 255, 255, 0)",
        }),
      },
      {
        target: ".cui-console-sidebar-menu-rule",
        want: kit("the rule CanvasText: forced colors drew its fill in the ground's color, at its alpha", {
          "background-color": "rgb(0, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "menu dark",
    example: "menu",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: current,
        want: kit(derived, { "background-color": "oklch(0.71 0.019 285.9 / 0.08)", color: "oklch(1 0 0 / 0.85)" }),
      },
      {
        target: ".cui-console-sidebar-menu-rule",
        want: kit(derived, { "background-color": "oklch(0.879 0.015 286.1 / 0.18)" }),
      },
    ],
  },
  {
    name: "skip link",
    example: "skip",
    widths: [1200, 390],
    checks: [
      {
        target: skip,
        want: kit("unseen at rest, a 1px box clipped to nothing: still a tab stop and in the accessibility tree", {
          "box-width": "1px",
          "box-height": "1px",
          "clip-path": "inset(50%)",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: tb(tokens, { "box-top": "space-pageMarginSm", "box-left": "space-pageMarginSm" }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("focused, the filled button whole, fixed over the page and the sidebar's sheet", {
          "box-height": "30px",
          "clip-path": "none",
          position: "fixed",
          "z-index": "10000",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: kit("the filled button's brand fill and white label", {
          "background-color": "oklch(0.542 0.162 251.9)",
          color: "oklch(1 0 0 / 0.95)",
        }),
      },
      {
        target: skip,
        state: "focus",
        want: kit(
          "focused, base.css's ring round the filled button, as every control's (rule 9), inside the page's 16px margin",
          {
            "outline-style": "solid",
            "outline-color": "rgb(0, 113, 227)",
            "outline-width": "2px",
            "outline-offset": "3px",
          },
        ),
      },
    ],
  },
]);
