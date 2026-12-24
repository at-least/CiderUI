import { boxProps, flexProps, focusProps, motionProps, type Page, pageProps, typeProps } from "../spec.ts";

export function buy(): Page {
  const option = (state: "checked" | "disabled"): string =>
    `<div class="rc-dimension-selector-row form-selector"><input class="form-selector-input" id="cui-option-${state}" type="radio" name="cui-option-${state}" ${state}><label for="cui-option-${state}" class="form-selector-label"><span class="row"><span class="column form-selector-left-col rf-bfe-selector-left-col"><span class="form-selector-title">iPhone 18 Pro <span class="form-label-small">6.3-inch display</span></span></span></span></label></div>`;
  const swatch =
    '<li class="colornav-item"><input type="radio" class="colornav-value rc-dimension-colornav-input rf-bfe-product-dimension-colornav-input" id="cui-swatch" name="cui-swatch" checked><label for="cui-swatch" class="colornav-link rc-dimension-colornav-link rf-bfe-product-dimension-colornav-label"><img alt="" class="colornav-swatch" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><span class="colornav-label">Burgundy</span></label></li>';
  return {
    url: "https://www.apple.com/shop/buy-iphone/iphone-18-pro",
    waitMs: 2500,
    probes: [
      { name: "page.body", select: "body", props: pageProps },
      { name: "title", select: "h1", props: typeProps },
      {
        name: "option",
        select: ".form-selector:not([data-cui-injected]) .form-selector-label",
        props: [...typeProps, ...boxProps, ...motionProps, "cursor"],
        box: true,
        states: ["hover"],
      },
      {
        name: "option.focus",
        select: ".form-selector:not([data-cui-injected]) .form-selector-label",
        stateOn: ".form-selector:not([data-cui-injected]) .form-selector-input",
        props: [...boxProps, "outline-color", "outline-style", "outline-width", "outline-offset"],
        states: ["focus-visible", "focus"],
      },
      { name: "option.title", select: ".form-selector-title", props: typeProps },
      { name: "option.small", select: ".form-label-small", props: typeProps },
      {
        name: "option.box",
        select: ".form-selector:not([data-cui-injected])",
        props: ["display", "position", "margin-top"],
        box: true,
      },
      {
        name: "option.input",
        select: ".form-selector:not([data-cui-injected]) .form-selector-input",
        props: ["position", "top", "left", "opacity", "margin-top", "margin-left", "display"],
        box: true,
      },
      {
        name: "option.label",
        select: ".form-selector:not([data-cui-injected]) .form-selector-label",
        props: [...flexProps, "text-align"],
        box: true,
      },
      {
        name: "option.left",
        select: ".form-selector:not([data-cui-injected]) .form-selector-left-col",
        props: ["align-self", "padding-right", "text-align"],
        box: true,
        position: true,
      },
      {
        name: "option.detail",
        select: ".form-selector:not([data-cui-injected]) .form-selector-left-col .form-label-small",
        props: [...typeProps, "display", "margin-top"],
      },
      {
        name: "option.right",
        select: ".form-selector:not([data-cui-injected]) .form-selector-right-col",
        props: ["align-self", "text-align"],
        box: true,
        position: true,
      },
      {
        name: "option.price",
        select: ".form-selector:not([data-cui-injected]) .form-selector-right-col .form-label-small",
        props: [...typeProps, "display", "margin-top", "text-align"],
        box: true,
        position: true,
      },
      {
        name: "option.checked",
        inject: option("checked"),
        into: ".rc-dimension-selector-group",
        select: ".form-selector-label",
        props: [...typeProps, ...boxProps],
        box: true,
      },
      {
        // in a step that is open: the page keeps a whole step that waits for the one before it at an opacity of 1
        name: "option.disabled",
        inject: option("disabled"),
        into: ".rc-dimension-selector-group",
        select: ".form-selector-label",
        props: [...boxProps, "opacity", "cursor"],
      },
      {
        name: "swatch",
        select: ".colornav-link:not([data-cui-injected] *) .colornav-swatch",
        props: [...boxProps, "width", "height"],
        box: true,
      },
      {
        name: "swatch.link",
        select: ".colornav-link",
        props: [...boxProps, "width", "height"],
        box: true,
        states: ["hover"],
      },
      {
        name: "swatch.checked",
        inject: swatch,
        into: ".colornav-items, .rc-dimension-colornav ul, .rc-dimension-colornav",
        select: ".colornav-swatch",
        props: [...boxProps, "width", "height", "outline-color", "outline-width", "outline-offset"],
        box: true,
      },
      {
        name: "swatch.checked-link",
        inject: swatch,
        into: ".colornav-items, .rc-dimension-colornav ul, .rc-dimension-colornav",
        select: ".colornav-link",
        props: [...boxProps, "width", "height"],
        box: true,
      },
      { name: "swatch.label", select: ".colornav-label", props: [...typeProps, "display"] },
      {
        name: "swatch.list",
        select: ".colornav-items",
        props: ["display", "flex-wrap", "padding-top", "padding-bottom", "margin-left", "margin-right"],
        box: true,
      },
      {
        name: "swatch.item",
        select: ".colornav-item:not([data-cui-injected])",
        props: ["margin-top", "margin-right", "margin-bottom", "margin-left"],
        box: true,
      },
      {
        name: "swatch.input",
        select: ".colornav-item:not([data-cui-injected]) .colornav-value",
        props: ["position", "top", "left", "width", "height", "opacity", "margin-top"],
        box: true,
      },
      {
        name: "swatch.name",
        select: ".colornav-item:not([data-cui-injected]) .colornav-label",
        props: ["position", "width", "height", "clip", "clip-path", "overflow"],
      },
      {
        name: "swatch.focus",
        inject: swatch,
        into: ".colornav-items, .rc-dimension-colornav ul, .rc-dimension-colornav",
        select: ".colornav-link",
        stateOn: "#cui-swatch",
        props: [...focusProps, "border-top-color"],
        states: ["focus-visible"],
      },
      { name: "accordion.item", select: ".rc-accordion-item", props: boxProps, box: true },
      {
        name: "accordion.button",
        select: ".rc-accordion-button",
        props: [...typeProps, ...boxProps, "width"],
        box: true,
        states: ["hover", "focus-visible"],
      },
      { name: "accordion.title", select: ".rc-accordion-title", props: typeProps },
      {
        name: "accordion.icon",
        select: ".rc-accordion-button .icon-plus, .rc-accordion-button .as-accordion-plusicon",
        props: ["font-family", "font-size", "color", "width", "height"],
        pseudo: "::after",
      },
      { name: "accordion.content", select: ".rc-accordion-box-content", props: [...typeProps, ...boxProps] },
      { name: "price", select: ".price-point-fullPrice", props: typeProps },
      {
        name: "price.header",
        select: ".rf-bfe-header-price .rc-prices-currentprice",
        props: [...typeProps, "display"],
      },
      { name: "price.amount", select: ".rf-bfe-header-price .nowrap", props: [...typeProps, "white-space", "display"] },
      { name: "buttonlink", select: ".as-buttonlink", props: [...typeProps, ...boxProps], states: ["hover"] },
    ],
  };
}
