import type { Page } from "../spec.ts";
import { bagAccordion } from "./bag-accordion.ts";

// Tapped by the DevTools protocol's touch events (`tap`), not a forced :hover: what the tap leaves hovered is
// held against bag-accordion:compact.open (opened by a click, the pointer gone: #86868b) and
// compact.icon-hover (its button's hover forced: #6e6e73). Read only.
export function tapBag(): Page {
  const outer = ".rc-accordion-item > h2 .rc-accordion-button";
  const first = ".rc-accordion-compact > .rc-accordion-item:first-child";

  return {
    url: bagAccordion().url,
    waitMs: bagAccordion().waitMs ?? 0,
    touch: true,
    widths: [390],
    probes: [
      { name: "accordion", tap: outer, select: outer, props: ["cursor"], matches: [":hover", ":focus-visible"] },
      {
        name: "compact",
        tap: first + " .rc-accordion-button",
        select: first + " .rc-accordion-button",
        props: ["cursor"],
        matches: [":hover", ":active", ":focus", ":focus-visible"],
      },
      { name: "compact.icon", select: first + " .rc-accordion-chevrondown", props: ["color"] },
      { name: "compact.panel", select: first + " > div", props: ["height"], box: true },
    ],
  };
}
