import type { Page } from "../spec.ts";
import { blurProps } from "../spec.ts";

// Its panel is the larger kind (l2-modal, 1260px), so its colors alone are read. Its scrim is on the layer
// itself here, its ::after empty. Read only.
export function ricmodalDark(): Page {
  const M = "#performance-modal";

  return {
    url: "https://www.apple.com/macbook-pro/",
    widths: [1600, 390],
    waitMs: 2500,
    probes: [
      {
        name: "modal",
        click: '[data-modal-open="performance-modal"]',
        select: M,
        props: ["position", "color-scheme", "background-color", "background-image", ...blurProps],
      },
      {
        name: "scrim",
        select: M,
        pseudo: "::after",
        props: ["background-color", "background-image", ...blurProps, "opacity"],
      },
      { name: "content", select: M + " .ric-modal-content-wrapper", props: ["background-color", "color"] },
      { name: "heading", select: M + " .ric-modal-content-wrapper h2", props: ["color"] },
      {
        name: "close.icon",
        select: M + " .ric-modal-close-icon",
        props: ["background-color", "color", "border-top-left-radius"],
      },
      {
        name: "close.icon-states",
        select: M + " .ric-modal-close-icon",
        stateOn: M + " .ric-modal-close-button",
        props: ["background-color", "color", "outline-style", "outline-color", "outline-width", "outline-offset"],
        states: ["hover", "active", "focus-visible"],
      },
    ],
  };
}
