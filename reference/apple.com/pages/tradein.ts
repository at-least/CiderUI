import type { Page } from "../spec.ts";
import { typeProps, boxProps, motionProps, focusProps } from "../spec.ts";

// The buy page's choices are picked once, at the first width: its size, color and capacity by their labels,
// which are over their inputs; Add a trade-in by its input, which is over its label. Read only: nothing
// chosen in the page's own dropdown, nothing sent.
export function tradein(): Page {
  const section = ".rf-tradeupinline-form-section";
  const dropdown = section + " .form-dropdown:not([data-cui-injected])";
  const chosen =
    '<div class="form-dropdown"><label class="form-dropdown-label" for="cui-dropdown">Choose your model</label><select id="cui-dropdown" name="cui-dropdown" class="form-dropdown-select"><option>iPhone 17 Pro</option></select><span class="form-dropdown-chevron" aria-hidden="true"></span></div>';
  const edge = ["border-top-width", "border-top-style", "border-top-color", "border-top-left-radius"];

  return {
    url: "https://www.apple.com/shop/buy-iphone/iphone-18-pro",
    waitMs: 2500,
    probes: [
      {
        name: "choose.size",
        click: "input[name=dimensionScreensize] + label",
        select: "input[name=dimensionScreensize]",
        props: ["opacity"],
      },
      {
        name: "choose.color",
        click: "input[name=dimensionColor] + label",
        select: "input[name=dimensionColor]",
        props: ["opacity"],
      },
      {
        name: "choose.capacity",
        click: "input[name=dimensionCapacity] + label",
        select: "input[name=dimensionCapacity]",
        props: ["opacity"],
      },
      {
        name: "choose.tradein",
        click: "input[name=tradeupinline][value=tradeIn]",
        select: "input[name=tradeupinline][value=tradeIn]",
        props: ["opacity"],
      },
      {
        name: "dropdown",
        select: dropdown,
        props: ["position", "display", "height", "margin-bottom", "color-scheme"],
        box: true,
        position: true,
      },
      {
        name: "dropdown.select",
        select: dropdown + " .form-dropdown-select",
        props: [
          ...typeProps,
          ...boxProps,
          ...edge,
          "height",
          "box-sizing",
          "background-color",
          "appearance",
          "-webkit-appearance",
          "cursor",
          "text-overflow",
          ...focusProps,
          ...motionProps,
        ],
        box: true,
        position: true,
        states: ["hover", "focus", "focus-visible"],
      },
      {
        name: "dropdown.label",
        select: dropdown + " .form-dropdown-label",
        props: [
          ...typeProps,
          "position",
          "top",
          "left",
          "right",
          "pointer-events",
          "white-space",
          "overflow-x",
          "text-overflow",
          ...motionProps,
        ],
        box: true,
        position: true,
      },
      {
        name: "dropdown.chevron",
        select: dropdown + " .form-dropdown-chevron",
        props: [
          "position",
          "top",
          "right",
          "width",
          "height",
          "background-size",
          "background-position-x",
          "background-position-y",
          "background-repeat",
          "pointer-events",
          "opacity",
        ],
        box: true,
        position: true,
      },
      {
        name: "dropdown.chosen",
        inject: chosen,
        into: section,
        select: ".form-dropdown-select",
        props: [...typeProps, ...boxProps, "height"],
      },
      {
        name: "dropdown.chosen-label",
        inject: chosen,
        into: section,
        select: ".form-dropdown-label",
        props: [...typeProps, "top", "left"],
      },
    ],
  };
}
