import { kit, look } from "../../../browser/harness/look.ts";

const disclosure = ".cui-console-disclosure";
const closed = `${disclosure}:not([open])`;
const open = `${disclosure}[open]`;
const secondary = "oklch(0.359 0.012 285.8 / 0.76)";

export const table = look(import.meta.dirname, [
  {
    name: "disclosure",
    example: "disclosure",
    inputs: [{ click: `${disclosure}:last-child > summary` }],
    widths: [1200],
    checks: [
      {
        target: `${closed} > summary`,
        want: kit(
          "no marker of the browser's; its chevron 4px before its label; the secondary label (the menu group's chevron's)",
          {
            "list-style-type": "none",
            display: "inline-flex",
            "column-gap": "4px",
            color: secondary,
            cursor: "pointer",
          },
        ),
      },
      {
        target: `${closed} > summary`,
        state: "hover",
        want: kit("hovered, the label", { color: "oklch(0 0 0 / 0.85)" }),
      },
      {
        target: `${closed} .cui-console-disclosure-chevron`,
        want: kit(
          "closed, pointing inward at the label's leading edge (the HIG), 1em, Lucide's chevron-right and its secondary label as the menu group's",
          { rotate: "none", "box-width": "13px", "box-height": "13px", "box-left": "0px", color: secondary },
        ),
      },
      {
        target: `${closed} .cui-console-disclosure-chevron`,
        state: "hover",
        on: `${closed} > summary`,
        want: kit(
          "the label hovered, the chevron still the secondary label, as the menu group's: its color its own, not the label's",
          { color: secondary },
        ),
      },
      {
        target: `${open} .cui-console-disclosure-chevron`,
        want: kit("open, pointing down (the HIG): 90deg", { rotate: "90deg" }),
      },
      { target: `${closed} > summary`, want: kit("the text's size, inherited", { "font-size": "13px" }) },
      {
        target: `${open} .cui-console-disclosure-chevron`,
        want: kit("turned at once: the toolkit's controls draw no motion", {
          "transition-property": "all",
          "transition-duration": "0s",
          "transition-timing-function": "ease",
        }),
      },
    ],
  },
  {
    name: "disclosure touch",
    example: "disclosure",
    touch: true,
    widths: [390],
    checks: [
      {
        target: `${closed} > summary`,
        want: kit(
          "on a touch screen the line itself 44px tall and 44px wide at least, the HIG's 44pt: a target drawn round it overlapped the next summary's and the opened content",
          { "box-height": "44px", "min-width": "44px" },
        ),
      },
    ],
  },
  {
    name: "disclosure dark",
    example: "disclosure",
    dark: true,
    widths: [1200],
    checks: [
      {
        target: `${closed} > summary`,
        want: kit("the dark side derived (tokens.css, decision 18)", { color: "oklch(0.879 0.015 286.1 / 0.63)" }),
      },
    ],
  },
  {
    name: "disclosure focus",
    example: "disclosure",
    widths: [1200],
    checks: [
      {
        target: `${closed} > summary`,
        state: "focus",
        want: kit(
          "the summary focused from the keyboard, base.css's ring, as every control's (rule 9), round its line: a control, as a button",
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
