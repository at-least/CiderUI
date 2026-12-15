import { kit, look, record, type Wanted } from "../../../browser/harness/look.ts";
import { home } from "../../../reference/apple.com/records/home.ts";
import { store } from "../../../reference/apple.com/records/store.ts";
import { homePress, storePress } from "../../../reference/press/records.ts";

const size = ["font-size", "line-height", "font-weight"];
const padding = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
const border = ["border-top-width", "border-top-style", "border-bottom-width", "border-bottom-style"];
const text = ["text-align", "white-space", "text-decoration-line", "cursor", "vertical-align", "opacity"];
const colors = ["color", "background-color", "border-top-color", "border-bottom-color"];
const shape = [...size, ...padding, ...border, "border-top-left-radius", "min-width", "box-height", ...text];
const tile = [...size, ...padding, "border-top-left-radius", "min-width"];

const stack = kit("the kit's stack, not apple.com's", {
  "font-family":
    '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
});

const flexReason =
  "inline-flex, not apple.com's inline-block: an icon half an em before its label, on its middle (apple.com's pill holds text alone)";

function flex(gap: string): Wanted {
  return kit(flexReason, {
    display: "inline-flex",
    "align-items": "center",
    "justify-content": "center",
    "column-gap": gap,
  });
}

const secondary = '.cui-pill-button[data-variant="secondary"]';
const neutral = '.cui-pill-button[data-variant="secondary-neutral"]';

const disabledHover = "a disabled button keeps its ground under the pointer, where apple.com's changes it";
const fullWidthLook = [...size, ...padding, "border-top-left-radius", "box-height", ...colors];
const fullWidthReason =
  "flex, not apple.com's block, so an icon keeps its place; the row's whole width, a <button> as a link";
const fullWidth = kit(fullWidthReason, {
  display: "flex",
  "box-width": { 1200: "1200px", 900: "900px", 390: "390px" },
});

export const table = look(import.meta.dirname, [
  {
    name: "default",
    example: "default",
    checks: [
      { target: ".cui-pill-button", want: record(store, "button", [...shape, ...colors]) },
      { target: ".cui-pill-button", state: "hover", want: record(store, "button", colors, { state: "hover" }) },
      { target: ".cui-pill-button", state: "press", want: record(storePress, "button", colors, { state: "press" }) },
      { target: ".cui-pill-button", want: stack },
      { target: ".cui-pill-button", want: flex("7px") },
    ],
  },
  {
    name: "sizes",
    example: "sizes",
    checks: [
      { target: ".cui-pill-button:not([data-size])", want: record(store, "button", shape) },
      { target: '.cui-pill-button[data-size="lg"]', want: record(store, "button.elevated", shape) },
      { target: '.cui-pill-button[data-size="lg"]', want: stack },
      { target: '.cui-pill-button[data-size="lg"]', want: flex("8.5px") },
    ],
  },
  {
    name: "variants",
    example: "variants",
    checks: [
      { target: secondary, want: record(store, "button.secondary", [...shape, ...colors]) },
      { target: secondary, state: "hover", want: record(store, "button.secondary", colors, { state: "hover" }) },
      { target: secondary, state: "press", want: record(storePress, "button.secondary", colors, { state: "press" }) },
      { target: neutral, want: record(store, "button.secondary-neutral", [...shape, ...colors]) },
      { target: neutral, state: "hover", want: record(store, "button.secondary-neutral", colors, { state: "hover" }) },
      {
        target: neutral,
        state: "press",
        want: record(storePress, "button.secondary-neutral", colors, { state: "press" }),
      },
    ],
  },
  {
    // a finger's press: no hover rule applies under (hover: none), so the press's own rule alone, apple.com's :active
    name: "touch press",
    example: "variants",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-pill-button:not([data-variant])",
        state: "press",
        want: record(store, "button", colors, { state: "active" }),
      },
      { target: secondary, state: "press", want: record(store, "button.secondary", colors, { state: "active" }) },
      { target: neutral, state: "press", want: record(store, "button.secondary-neutral", colors, { state: "active" }) },
    ],
  },
  {
    name: "dark touch press",
    example: "dark",
    touch: true,
    widths: [900],
    checks: [
      {
        target: ".cui-pill-button:not([data-variant])",
        state: "press",
        want: record(home, "tile.dark-button", colors, { state: "active" }),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        state: "press",
        want: record(home, "tile.dark-button-secondary", colors, { state: "active" }),
      },
    ],
  },
  {
    name: "dark secondary-neutral",
    example: "dark-neutral",
    widths: [1200],
    checks: [
      {
        target: ".cui-pill-button",
        want: kit("the neutral's dark side, near-white on no ground: apple.com's in a dark block not measured", {
          color: "rgb(245, 245, 247)",
          "background-color": "rgba(0, 0, 0, 0)",
          "border-top-color": "rgb(245, 245, 247)",
          "border-bottom-color": "rgb(245, 245, 247)",
        }),
      },
      {
        target: ".cui-pill-button",
        state: "hover",
        want: kit("filled with it hovered", {
          color: "rgb(0, 0, 0)",
          "background-color": "rgb(255, 255, 255)",
          "border-top-color": "rgba(0, 0, 0, 0)",
          "border-bottom-color": "rgba(0, 0, 0, 0)",
        }),
      },
    ],
  },
  {
    name: "dark",
    example: "dark",
    widths: [1600, 1200, 900],
    checks: [
      { target: ".cui-pill-button:not([data-variant])", want: record(home, "tile.dark-button", [...tile, ...colors]) },
      {
        target: ".cui-pill-button:not([data-variant])",
        state: "hover",
        want: record(home, "tile.dark-button", colors, { state: "hover" }),
      },
      {
        target: ".cui-pill-button:not([data-variant])",
        state: "press",
        want: record(homePress, "tile.dark-button", colors, { state: "press" }),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        want: record(home, "tile.dark-button-secondary", [...tile, ...colors]),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        state: "hover",
        want: record(home, "tile.dark-button-secondary", colors, { state: "hover" }),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        state: "press",
        want: record(homePress, "tile.dark-button-secondary", colors, { state: "press" }),
      },
    ],
  },
  {
    name: "disabled",
    example: "disabled",
    checks: [
      // a <button>: the class over the preflight's reset of the element
      { target: ".cui-pill-button:not([data-variant])", want: record(store, "button.disabled", [...shape, ...colors]) },
      {
        target: ".cui-pill-button:not([data-variant])",
        state: "hover",
        want: kit(disabledHover, {
          color: "rgb(255, 255, 255)",
          "background-color": "rgb(0, 113, 227)",
          "border-top-color": "rgba(0, 0, 0, 0)",
          "border-bottom-color": "rgba(0, 0, 0, 0)",
        }),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        want: record(store, "button.secondary.disabled", [...shape, ...colors]),
      },
      {
        target: '.cui-pill-button[data-variant="secondary"]',
        state: "hover",
        want: kit(disabledHover, {
          color: "rgb(0, 102, 204)",
          "background-color": "rgba(0, 0, 0, 0)",
          "border-top-color": "rgb(0, 102, 204)",
          "border-bottom-color": "rgb(0, 102, 204)",
        }),
      },
    ],
  },
  {
    name: "full-width",
    example: "full-width",
    checks: [
      { target: "a.cui-pill-button-full-width", want: record(store, "button.block", fullWidthLook) },
      { target: "a.cui-pill-button-full-width", want: fullWidth },
    ],
  },
  {
    name: "full-width-button",
    example: "full-width-button",
    checks: [
      { target: "button.cui-pill-button-full-width", want: record(store, "button.block", fullWidthLook) },
      { target: "button.cui-pill-button-full-width", want: fullWidth },
    ],
  },
  {
    name: "icon",
    example: "icon",
    widths: [1200],
    checks: [
      {
        target: ".cui-pill-button > svg",
        want: kit("the icon 1em square, the label's 14px", { "box-width": "14px", "box-height": "14px" }),
      },
      { target: ".cui-pill-button", want: kit("the icon adds no height: the 36px pill", { "box-height": "36px" }) },
    ],
  },
  {
    name: "touch target",
    example: "sizes",
    touch: true,
    widths: [390],
    checks: [
      {
        target: ".cui-pill-button:not([data-size])",
        pseudo: "::after",
        want: kit("the 36px pill's target 44px tall", { height: "44px" }),
      },
    ],
  },
  {
    name: "no touch target with a mouse",
    example: "sizes",
    widths: [1200],
    checks: [
      {
        target: ".cui-pill-button:not([data-size])",
        pseudo: "::after",
        want: kit("no invisible overlay where no touch screen is: the pointer finds the label, not a sheet over it", {
          content: "none",
        }),
      },
    ],
  },
]);
