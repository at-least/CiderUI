import type { Page, SetStep } from "../spec.ts";
import { attr, noAttr, setValue, pick, typeProps, motionProps, focusProps } from "../spec.ts";
import { search } from "./search.ts";

// The field is given a value and its two buttons what apple.com's script gives them while it holds text (its
// _updateSearchFieldButtons: tabindex 0, no disabled, no aria-hidden) by `set`, so nothing is typed and no
// suggestion is asked for. Read only.
export function searchText(): Page {
  const space = [
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
  ];
  const fly = "#globalnav-submenu-search";
  const wide = [1600, 1200, 900, 834];
  const phone = [833, 390];
  const input = fly + " .globalnav-searchfield-input";
  const reset = fly + " .globalnav-searchfield-reset";
  const submit = fly + " .globalnav-searchfield-submit";
  const filled: SetStep[] = [setValue(input, "iPhone")];
  for (const b of [reset, submit]) {
    filled.push(attr(b, "tabindex", "0"), noAttr(b, "disabled"), noAttr(b, "aria-hidden"));
  }
  const button = [
    ...space,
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
        set: filled,
        select: input,
        props: [...typeProps, ...space, "width", "height", "caret-color"],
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
        widths: wide,
      },
      {
        name: "reset.image-compact",
        select: reset + " .globalnav-image-compact svg",
        props: ["width", "height", "fill", "display"],
        box: true,
        position: true,
        widths: phone,
      },
      { name: "submit", select: submit, props: button, box: true, position: true },
      // hovered and focused last: taking the still style off restarts the page's animations
      { name: "reset.states", select: reset, props: ["fill", ...focusProps], states: ["hover", "focus-visible"] },
      { name: "submit.states", select: submit, props: ["fill", ...focusProps], states: ["hover", "focus-visible"] },
    ],
  };
}
