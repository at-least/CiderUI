import {
  focusProps,
  motionProps,
  navPhoneWidths,
  navWideWidths,
  type Page,
  pick,
  spaceProps,
  typeProps,
} from "../spec.ts";
import { search, searchHolding, searchParts } from "./search.ts";

// The search as it is while its field holds text. Read only.
export function searchText(): Page {
  const { input, reset, submit } = searchParts;
  const button = [
    ...spaceProps,
    "width",
    "height",
    "position",
    "display",
    "align-items",
    "justify-content",
    "fill",
    "color",
    "background-color",
    "border-top-width",
    "cursor",
    "opacity",
    "visibility",
    "z-index",
    "order",
    ...motionProps,
  ];

  const s = search();
  return {
    ...s,
    probes: [
      ...pick(s.probes, "nav", "nav.phone"),
      {
        name: "input",
        set: searchHolding("iPhone"),
        select: input,
        props: [...typeProps, ...spaceProps, "width", "height", "caret-color"],
        box: true,
        position: true,
      },
      { name: "reset", select: reset, props: button, box: true, position: true },
      {
        name: "reset.image",
        select: reset + " .globalnav-image-regular svg",
        props: ["width", "height", "fill", "display"],
        box: true,
        position: true,
        widths: navWideWidths,
      },
      {
        name: "reset.image-compact",
        select: reset + " .globalnav-image-compact svg",
        props: ["width", "height", "fill", "display"],
        box: true,
        position: true,
        widths: navPhoneWidths,
      },
      { name: "submit", select: submit, props: button, box: true, position: true },
      // hovered and focused last: taking the still style off restarts the page's animations
      { name: "reset.states", select: reset, props: ["fill", ...focusProps], states: ["hover", "focus-visible"] },
      { name: "submit.states", select: submit, props: ["fill", ...focusProps], states: ["hover", "focus-visible"] },
    ],
  };
}
