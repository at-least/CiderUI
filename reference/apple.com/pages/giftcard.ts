import type { Page } from "../spec.ts";
import { typeProps, boxProps, motionProps, focusProps } from "../spec.ts";

// The form parts reached without a bag: a headless browser's Add to Bag is refused. Read only: nothing typed,
// nothing sent. Email is clicked on its label, which covers its radio (the design's and the amount's radios lie
// over their labels).
export function giftcard(): Page {
  const fields = ".rf-giftcard-delivery-section-fields";
  const name = fields + " .form-textbox:first-child";
  const email = fields + " .form-textbox:nth-child(2)";
  const other = ".rf-choose-amount-dimensions > div:nth-child(4) .form-selector-input";
  const prefix = ".rf-custom-input";
  const amount = ".rf-choose-amount-dimensions > div:nth-child(2) .form-selector-input";
  const edge = [
    "border-top-width",
    "border-top-style",
    "border-top-color",
    "border-right-width",
    "border-right-style",
    "border-right-color",
    "border-top-left-radius",
    "border-bottom-left-radius",
    "border-top-right-radius",
  ];

  return {
    url: "https://www.apple.com/shop/buy-giftcard/giftcard",
    waitMs: 2500,
    probes: [
      // the first width alone, as the fields below: the choices after them enable them
      {
        name: "button.disabled",
        select: "button.button-block[disabled]",
        props: ["background-color", "color", "opacity", "cursor", "border-top-color"],
        widths: [1600],
      },
      {
        name: "section",
        select: ".rf-giftcard-selection-group",
        props: [...boxProps, "border-top-width", "border-top-style", "border-top-color"],
        box: true,
      },
      {
        name: "section.title",
        select: ".rf-choose-amount-section-title",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "choose.type",
        click: "input[name=dimensionGiftCardType][value=electronic] + label",
        select: "input[name=dimensionGiftCardType][value=electronic]",
        props: ["opacity"],
      },
      {
        name: "field.disabled",
        select: name + " .form-textbox-input",
        props: [
          ...typeProps,
          "background-color",
          "border-top-color",
          "border-top-width",
          "opacity",
          "cursor",
          "height",
        ],
        widths: [1600],
      },
      {
        name: "label.disabled",
        select: name + " .form-textbox-label",
        props: [...typeProps, "opacity"],
        widths: [1600],
      },
      {
        name: "choose.design",
        click: "input[name=dimensionGiftCardTheme]",
        select: "input[name=dimensionGiftCardTheme]",
        props: ["opacity"],
      },
      { name: "choose.other", click: other, select: other, props: ["opacity"] },
      // enabled while Other Amount is chosen: at the first width alone, $50 chosen after it
      {
        name: "prefix",
        select: prefix,
        props: ["position", "display", "height"],
        box: true,
        position: true,
        widths: [1600],
      },
      {
        name: "prefix.currency",
        select: prefix + " .form-textbox-countrycode",
        props: [
          ...typeProps,
          ...boxProps,
          ...edge,
          "position",
          "top",
          "left",
          "width",
          "height",
          "display",
          "align-items",
          "justify-content",
          "background-color",
          "z-index",
        ],
        box: true,
        position: true,
        widths: [1600],
      },
      {
        name: "prefix.input",
        select: prefix + " .form-textbox-input",
        props: [...typeProps, ...boxProps, ...edge, "height", "background-color"],
        box: true,
        position: true,
        states: ["focus"],
        widths: [1600],
      },
      {
        name: "prefix.label",
        select: prefix + " .form-textbox-label",
        props: [...typeProps, "position", "top", "left", "padding-left"],
        box: true,
        position: true,
        widths: [1600],
      },
      { name: "choose.amount", click: amount, select: amount, props: ["opacity"] },
      // the first width alone: after it, the error below has the page's script mark the delivery fields
      // invalid (read so at 1200, 900 and 390px)
      {
        name: "field",
        select: name + " .form-textbox-input",
        props: [...typeProps, ...boxProps, "height", "background-color", "border-top-color", "border-top-width"],
        box: true,
        widths: [1600],
      },
      {
        name: "error.focus",
        click: email + " .form-textbox-input",
        select: email + " .form-textbox-input",
        props: ["opacity"],
      },
      {
        name: "error",
        blur: true,
        select: email + " .form-textbox-input",
        props: [
          ...typeProps,
          ...boxProps,
          "height",
          "background-color",
          "border-top-color",
          "border-top-width",
          ...focusProps,
          ...motionProps,
        ],
        box: true,
        position: true,
        states: ["focus"],
      },
      {
        name: "error.label",
        select: email + " .form-textbox-label",
        props: [...typeProps, "top", "left"],
        box: true,
        position: true,
      },
      {
        name: "error.wrapper",
        select: email + " .form-message-wrapper",
        props: [...boxProps, "display", "align-items"],
        box: true,
        position: true,
      },
      {
        name: "error.message",
        select: email + " .form-message",
        props: [...typeProps, ...boxProps, "display", "align-items"],
        box: true,
        position: true,
      },
      {
        name: "error.icon",
        select: email + " .form-message-wrapper",
        pseudo: "::before",
        props: [
          "content",
          "font-family",
          "font-size",
          "line-height",
          "width",
          "height",
          "padding-right",
          "margin-top",
          "color",
          "display",
          "position",
          "top",
        ],
      },
    ],
  };
}
