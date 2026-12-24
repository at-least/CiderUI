import { asc, kit, look, record, tb } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";
import { version } from "../../../reference/asc/records/version.ts";

const rest = '.cui-console-tab[href="#issues"]';
const current = '[aria-current="page"]';

export const table = look(import.meta.dirname, [
  {
    name: "tabs",
    example: "tabs",
    widths: [1600, 1200, 390],
    checks: [
      {
        target: rest,
        want: tb(tokens, {
          "box-height": "component-Tabs-variant-controlSize-md-anatomy-Tab-height",
          "min-width": "component-Tabs-variant-controlSize-md-anatomy-Tab-minWidth",
          "column-gap": "component-Tabs-variant-controlSize-md-anatomy-Tab-gap",
          "font-size": "component-Tabs-variant-controlSize-md-textStyle-fontSize",
          "line-height": "component-Tabs-variant-controlSize-md-textStyle-lineHeight",
          "font-weight": "component-Tabs-variant-controlSize-md-textStyle-fontWeight",
        }),
      },
      {
        target: rest,
        want: tb(tokens, {
          color:
            "component-Tabs-variant-colorRole-neutral-variant-underlined-anatomy-Tab-variant-effect-default-isActive-false-color",
          "padding-left": "component-Tabs-underlinedPaddingInline",
          "padding-right": "component-Tabs-underlinedPaddingInline",
        }),
      },
      {
        target: rest,
        want: asc(version, "tab.button", ["border-bottom-width", "border-bottom-style", "border-bottom-color"]),
      },
      {
        target: rest,
        state: "press",
        want: tb(tokens, {
          color:
            "component-Tabs-variant-colorRole-neutral-variant-underlined-anatomy-Tab-variant-effect-press-isActive-false-color",
        }),
      },
      {
        target: rest,
        state: "focus",
        want: record(home, "button", ["outline-style", "outline-color", "outline-width"], { state: "focus-visible" }),
      },
      {
        target: rest,
        state: "focus",
        want: kit("the ring 3px off the tab, as every control's (rule 9); to 640px inside it, its row a scroller", {
          "outline-offset": { 1600: "3px", 1200: "3px", 390: "-2px" },
        }),
      },
      {
        target: rest,
        state: "hover",
        want: kit(
          "hovered, the gray button's hovered label (tokens.css's neutral label hovered), where the toolkit's tab hovers to oklch(23.8% 0 0 / 0.85): one hovered gray for a label",
          { color: "oklch(0.371 0 0 / 0.85)" },
        ),
      },
      {
        target: ".cui-console-tabs",
        want: tb(tokens, {
          "column-gap": "component-Tabs-variant-controlSize-md-variant-underlined-gap",
          "border-bottom-width": "component-Tabs-underlinedFullWidthKeyline-width",
          "border-bottom-style": "component-Tabs-underlinedFullWidthKeyline-style",
          "border-bottom-color": "component-Tabs-underlinedFullWidthKeyline-color",
        }),
      },
      {
        target: current,
        want: tb(tokens, {
          color:
            "component-Tabs-variant-colorRole-neutral-variant-underlined-anatomy-Tab-variant-effect-default-isActive-true-color",
          "border-bottom-width": "component-Tabs-underlinedActiveBorderBottomWidth",
        }),
      },
      { target: current, want: asc(version, "tab.button.current", ["border-bottom-width", "border-bottom-style"]) },
      {
        target: current,
        want: kit(
          "the current tab's rule in its label's color, as App Store Connect's (asc version: tab.button.current, its label's rgb(51, 51, 51))",
          { "border-bottom-color": "oklch(0 0 0 / 0.85)" },
        ),
      },
      {
        target: current,
        state: "hover",
        want: tb(tokens, {
          color:
            "component-Tabs-variant-colorRole-neutral-variant-underlined-anatomy-Tab-variant-effect-hover-isActive-true-color",
        }),
      },
      {
        target: current,
        state: "press",
        want: tb(tokens, {
          color:
            "component-Tabs-variant-colorRole-neutral-variant-underlined-anatomy-Tab-variant-effect-press-isActive-true-color",
        }),
      },
    ],
  },
  {
    name: "tabs many on a phone",
    example: "many",
    widths: [640, 375],
    checks: [
      {
        target: ".cui-console-tabs",
        want: kit("a phone, to the page scale's 640px: one row (no second hairline), scrolling sideways", {
          "flex-wrap": "nowrap",
          "overflow-x": "auto",
          "box-height": "31px",
        }),
      },
      {
        target: ".cui-console-tabs",
        want: kit("no scrollbar: the tab clipped at the row's edge says more is there", { "scrollbar-width": "none" }),
      },
      {
        target: '.cui-console-tab[href="#settings"]',
        state: "focus",
        want: kit(
          "its ring inside the tab, its own 2px in and flush with the edge, where the scroll box would clip one outside (reference/console/, claim 3)",
          { "outline-offset": "-2px" },
        ),
      },
      {
        target: ".cui-console-tabs",
        want: kit(
          "a focused tab is brought in whole: a browser's focus scrolls only a tab it judges out of view, and leaves one 3px in view where it is (reference/console/)",
          { "scroll-padding-left": "24px", "scroll-padding-right": "24px" },
        ),
      },
    ],
  },
  {
    name: "tabs many wide",
    example: "many",
    widths: [1200, 641],
    checks: [
      {
        target: ".cui-console-tabs",
        want: kit("wide, the bar as the toolkit draws it", { "flex-wrap": "wrap", "overflow-x": "visible" }),
      },
    ],
  },
  {
    name: "tabs underlined touch",
    example: "many",
    touch: true,
    widths: [390],
    checks: [
      {
        target: rest,
        want: kit(
          "a tab 44px each way at least on a touch screen, the HIG's 44pt (Accessibility, Mobility), in its scrolling row",
          { "box-height": "44px", "min-width": "44px" },
        ),
      },
      { target: rest, want: kit("its label centered in the 44px tab", { "justify-content": "center" }) },
    ],
  },
  {
    name: "tabs forced colors",
    example: "tabs",
    forcedColors: true,
    widths: [1200],
    checks: [
      {
        target: `.cui-console-tab${current}`,
        want: kit("the current tab's rule, in the forced text color", {
          "border-bottom-color": "rgb(0, 0, 159)",
          "border-bottom-width": "2px",
        }),
      },
      {
        target: rest,
        want: kit(
          "the others' rule in the ground's color, its 2px kept: forced colors draw even the transparent rule in the text's color, every tab ruled as the current one",
          { "border-bottom-color": "rgb(255, 255, 255)", "border-bottom-width": "2px" },
        ),
      },
    ],
  },
  {
    name: "tabs dark",
    example: "tabs",
    dark: true,
    widths: [1200],
    checks: [
      { target: rest, want: kit("the dark side derived (tokens.css, decision 18)", { color: "oklch(1 0 0 / 0.85)" }) },
    ],
  },
]);
