import { kit, look, record } from "../../../browser/harness/look.ts";
import { bag } from "../../../reference/apple.com/records/bag.ts";
import { bagAccordion } from "../../../reference/apple.com/records/bag-accordion.ts";
import { buyTw } from "../../../reference/apple.com/records/buy-tw.ts";

const item = ".cui-accordion-item";
const open = ".cui-accordion-item[open]";
const closed = ".cui-accordion-item:not([open])";
const title = ".cui-accordion-title";
const openFirst = `${item}:nth-child(1) > ${title}`;
const size = ["font-size", "line-height", "font-weight"];

export const table = look(import.meta.dirname, [
  {
    name: "zh-hant",
    example: "accordion",
    lang: "zh-Hant",
    inputs: [{ click: openFirst }],
    checks: [
      {
        target: `${open} .cui-accordion-answer`,
        want: record(buyTw, "accordion.content", ["line-height", "letter-spacing"]),
      },
    ],
  },
  {
    name: "accordion",
    example: "accordion",
    inputs: [{ click: openFirst }],
    checks: [
      {
        target: item,
        want: record(bag, "accordion.item", [
          "border-top-width",
          "border-top-style",
          "border-top-color",
          "padding-top",
          "margin-top",
        ]),
      },
      {
        target: `${closed} > ${title}`,
        want: record(bagAccordion, "compact.button", [
          "padding-top",
          "padding-bottom",
          "display",
          "cursor",
          "box-height",
        ]),
      },
      { target: `${closed} > ${title}`, want: record(bagAccordion, "compact.title", [...size, "color"]) },
      { target: `${closed} > ${title} svg`, want: record(bagAccordion, "compact.icon", ["color"]) },
      { target: `${closed} > ${title} svg`, want: record(bagAccordion, "compact.svg", ["box-height"]) },
      {
        target: `${closed} > ${title} svg`,
        want: kit(
          "its turn in 0.32s, its color at once, where apple.com's eases in 0.1s linear (bag-accordion:compact.icon): motion that adds nothing to a pointer's color change (DESIGN.md decision 25)",
          {
            "transition-property": "transform",
            "transition-duration": "0.32s",
            "transition-timing-function": "cubic-bezier(0.4, 0, 0.6, 1)",
          },
        ),
      },
      {
        target: `${closed} > ${title} svg`,
        state: "hover",
        on: `${closed} > ${title}`,
        want: record(bagAccordion, "compact.icon-hover", ["color"], { state: "hover" }),
      },
      { target: `${open} > ${title} svg`, want: record(bagAccordion, "compact.open", ["color"]) },
      {
        target: `${open} .cui-accordion-answer`,
        want: record(bagAccordion, "compact.answer", [...size, "color", "padding-right", "padding-bottom"]),
      },
      {
        target: `${open} .cui-accordion-answer`,
        want: record(bagAccordion, "compact.panel", ["padding-top"], { as: { "padding-top": "margin-top" } }),
      },
      {
        target: `${open} > ${title} svg`,
        want: kit("open, turned up: apple.com's line moved to the same points, through a flat one, in 320ms", {
          transform: "matrix(1, 0, 0, -1, 0, 0)",
        }),
      },
      {
        target: `${closed} > ${title} svg`,
        want: kit(
          "apple.com's 17px chevron (14px) in the middle of its 32px column at the end (bag-accordion:compact.svg, .icon)",
          {
            "box-width": { 1200: "17px", 900: "17px", 390: "14px" },
            "margin-right": { 1200: "7.5px", 900: "7.5px", 390: "9px" },
          },
        ),
      },
      {
        target: item,
        pseudo: "::details-content",
        want: kit(
          "its answer opens at once, where apple.com's height slides in 0.3s ease-in-out (bag-accordion:compact.panel): the chevron's turn says it opened, and the words are there to read (DESIGN.md decision 25)",
          { "transition-property": "all", "transition-duration": "0s", "transition-timing-function": "ease" },
        ),
      },
      {
        target: title,
        want: kit("no marker: the chevron is the title's", { "list-style-type": "none" }),
      },
    ],
  },
  {
    name: "click",
    example: "accordion",
    widths: [1200],
    inputs: [{ click: `${item}:nth-child(2) > ${title}` }],
    checks: [
      {
        target: `${item}:nth-child(2) > ${title} svg`,
        want: kit("clicked, its title's chevron turned up: <details> opens with no script", {
          transform: "matrix(1, 0, 0, -1, 0, 0)",
        }),
      },
      {
        target: `${item}:nth-child(2) .cui-accordion-answer`,
        want: kit("its answer shown, at its height (13.6px above, 28px below its line)", {
          "box-height": "61.59375px",
        }),
      },
    ],
  },
]);
