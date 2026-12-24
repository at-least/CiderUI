import { boxProps, motionProps, type Page, typeProps } from "../spec.ts";

// The outer item, opened at the first width, stays open at every one. Of the compact items the second is opened, so
// what is read of the first is a closed one's at each width.
export function bagAccordion(): Page {
  const opened = ".rc-accordion-compact > .rc-accordion-item:nth-child(2)";

  return {
    url: "https://www.apple.com/shop/bag",
    waitMs: 2500,
    probes: [
      {
        name: "accordion.title",
        afterClickOf: ["accordion.open"],
        select: ".rc-accordion-item > h2 .rc-accordion-title",
        props: typeProps,
      },
      {
        name: "accordion.icon",
        afterClickOf: ["accordion.open"],
        select: ".rc-accordion-item > h2 .rc-accordion-chevrondown",
        props: ["color", "margin-left", ...motionProps],
        box: true,
      },
      {
        name: "accordion.svg",
        afterClickOf: ["accordion.open"],
        select: ".rc-accordion-item > h2 .accordion-icon-svg",
        props: ["width", "height"],
        box: true,
      },
      {
        name: "accordion.line",
        afterClickOf: ["accordion.open"],
        select: ".rc-accordion-item > h2 .accordion-icon-svg polyline",
        props: ["stroke-width", "stroke-linecap", "stroke-linejoin"],
      },
      {
        name: "accordion.open",
        click: ".rc-accordion-item > h2 .rc-accordion-button",
        select: ".rc-accordion-item > h2 .rc-accordion-chevrondown",
        props: ["color"],
      },
      {
        name: "accordion.panel",
        select: ".rc-accordion-item > .r-height-transition-enter-done",
        props: [...motionProps, "overflow"],
        box: true,
        // its compact items all closed: at a later width it is taller by the answer opened below
        widths: [1600],
      },
      { name: "compact.item", select: ".rc-accordion-compact > .rc-accordion-item", props: boxProps, box: true },
      {
        name: "compact.button",
        select: ".rc-accordion-compact > .rc-accordion-item .rc-accordion-button",
        props: ["padding-top", "padding-bottom", "display", "text-align", "cursor"],
        box: true,
      },
      { name: "compact.title", select: ".rc-accordion-compact .rc-accordion-title", props: typeProps },
      {
        name: "compact.icon",
        select: ".rc-accordion-compact .rc-accordion-chevrondown",
        props: ["color", ...motionProps],
        box: true,
        states: ["hover"],
      },
      // the chevron's color follows its button's hover, not its own
      {
        name: "compact.icon-hover",
        select: ".rc-accordion-compact .rc-accordion-chevrondown",
        stateOn: ".rc-accordion-compact > .rc-accordion-item .rc-accordion-button",
        props: ["color"],
        states: ["hover"],
      },
      {
        name: "compact.svg",
        select: ".rc-accordion-compact .accordion-icon-svg",
        props: ["width", "height"],
        box: true,
      },
      {
        name: "compact.line",
        select: ".rc-accordion-compact .accordion-icon-svg polyline",
        props: ["stroke-width", "stroke-linecap", "stroke-linejoin"],
      },
      {
        name: "compact.open",
        click: `${opened} .rc-accordion-button`,
        select: `${opened} .rc-accordion-chevrondown`,
        props: ["color"],
      },
      {
        name: "compact.panel",
        select: `${opened} > div`,
        props: ["margin-top", ...motionProps],
        box: true,
      },
      {
        name: "compact.answer",
        select: `${opened} .rc-accordion-content`,
        props: [...typeProps, "padding-top", "padding-right", "padding-bottom", "padding-left"],
        box: true,
      },
    ],
  };
}
