import { asc, kit, look, tb, token } from "../../../browser/harness/look.ts";
import { analyticsPage } from "../../../reference/asc/records/analytics-page.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";

const fitted = "the secondary label fitted to 0.76 (tokens.css, decision 21)";
const item = '.cui-console-menu > a[href="#projects"]';
const current = '.cui-console-menu > [aria-current="page"]';
const derived = "the dark side derived (tokens.css, decision 18)";
const hoverFill = token(
  "component-DisplayList-variant-variant-sidebar-anatomy-Item-variant-effect-hover-focus-off-selected-none-backgroundColor",
);

export const table = look(import.meta.dirname, [
  {
    name: "menu long label",
    example: "long",
    widths: [1200],
    checks: [
      {
        target: ".cui-console-menu-label",
        want: kit("a long label on two lines, whole, not cut with an ellipsis", { "box-height": "40px" }),
      },
    ],
  },
  {
    name: "menu",
    example: "menu",
    widths: [1600, 1200, 641],
    checks: [
      { target: ".cui-console-menu", want: asc(analyticsPage, "menu", ["display"]) },
      { target: ".cui-console-menu", want: kit("a column of its items", { "flex-direction": "column" }) },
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
        target: ".cui-console-menu-title",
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
      { target: ".cui-console-menu-title", want: kit(fitted, { color: "oklch(0.359 0.012 285.8 / 0.76)" }) },
      {
        target: `${item} .cui-console-menu-label`,
        want: kit("a long label wraps, whole: an ellipsis left two pages that begin alike unreadable apart", {
          "white-space": "normal",
          "text-overflow": "clip",
          "overflow-wrap": "anywhere",
        }),
      },
      {
        target: ".cui-console-menu-rule",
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
        target: ".cui-console-menu-title",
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
        target: ".cui-console-menu-rule",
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
        target: ".cui-console-menu-rule",
        want: kit(derived, { "background-color": "oklch(0.879 0.015 286.1 / 0.18)" }),
      },
    ],
  },
]);
