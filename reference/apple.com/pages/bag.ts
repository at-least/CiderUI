import type { Page } from "../spec.ts";
import { typeProps, boxProps, motionProps, focusProps, pageProps, textProps } from "../spec.ts";

export function bag(): Page {
  const states = ["hover", "active", "focus-visible"];
  return {
    url: "https://www.apple.com/shop/bag",
    waitMs: 2500,
    probes: [
      { name: "page.body", select: "body", props: pageProps },
      { name: "header", select: ".rs-bag-header", props: [...typeProps, "margin-bottom"] },
      { name: "message", select: ".rs-bagempty-message", props: typeProps },
      {
        name: "form-button",
        select: ".rs-bagempty .form-button:not(.form-button-secondary)",
        props: [...typeProps, ...boxProps, ...textProps, "width", ...focusProps, ...motionProps],
        box: true,
        states: states,
      },
      {
        name: "form-button.disabled",
        inject: '<button class="form-button" disabled>Sign In</button>',
        into: ".rs-bagempty-actions",
        props: [...typeProps, ...boxProps, ...textProps],
        box: true,
        states: ["hover"],
      },
      {
        name: "form-button.secondary",
        select: ".rs-bagempty .form-button-secondary",
        props: [...typeProps, ...boxProps, "width", "display", ...focusProps, ...motionProps],
        box: true,
        states: states,
      },
      {
        name: "accordion.button",
        select: ".rc-accordion-button",
        props: [...typeProps, ...boxProps, "width"],
        box: true,
        states: ["hover"],
      },
      { name: "accordion.item", select: ".rc-accordion-item", props: boxProps, box: true },
      { name: "ribbon", select: ".ribbon-content-wrapper", props: [...typeProps, ...boxProps], box: true },
    ],
  };
}
