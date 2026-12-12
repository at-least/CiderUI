import type { Page } from "../spec.ts";
import { at, typeProps, blurProps, linkProps, focusProps } from "../spec.ts";

export function bagFlyoutDark(): Page {
  const fly = "#globalnav-submenu-bag";
  const linked = fly + " .ac-gn-bagview-nav-link-orders";

  return {
    url: "https://www.apple.com/iphone-18-pro/",
    widths: [1600, 390],
    waitMs: 2500,
    probes: [
      {
        name: "nav",
        click: "#globalnav-menubutton-link-bag",
        pointer: at(100, 200),
        select: "#globalnav",
        props: ["background-color", ...blurProps],
        widths: [1600],
      },
      {
        name: "nav.phone",
        click: "#globalnav-menubutton-link-bag",
        pointer: at(200, 850),
        select: "#globalnav",
        props: ["background-color", ...blurProps],
        widths: [390],
      },
      { name: "nav.content", select: "#globalnav .globalnav-content", props: ["background-color", ...blurProps] },
      { name: "link.bag", select: "#globalnav-menubutton-link-bag", props: ["color", "opacity"] },
      { name: "menutrigger", select: "#globalnav-menutrigger-button", props: ["color", "opacity"], widths: [390] },
      { name: "flyout", select: fly, props: ["background-color", ...blurProps, "color"] },
      { name: "bag.header", select: fly + " .ac-gn-bagview-header", props: typeProps },
      { name: "bag.subheader", select: fly + " .ac-gn-bagview-subheader", props: typeProps },
      { name: "bag.nav-header", select: fly + " .ac-gn-bagview-nav-item-header", props: typeProps },
      {
        name: "curtain",
        select: "#globalnav-curtain",
        props: ["background-color", ...blurProps, "opacity", "visibility"],
      },
      {
        name: "bag.subheader-link",
        select: fly + " .ac-gn-bagview-subheader a",
        props: [...typeProps, ...linkProps, ...focusProps],
        states: ["hover", "focus-visible"],
      },
      {
        name: "bag.nav-link",
        select: linked,
        props: [...typeProps, "background-color", ...focusProps],
        states: ["hover", "focus-visible"],
      },
      { name: "bag.nav-text", select: linked + " .ac-gn-bagview-nav-text", props: ["color"], states: ["hover"] },
      {
        name: "bag.nav-icon",
        select: linked + " .ac-gn-bagview-nav-image-regular svg",
        stateOn: linked,
        props: ["color", "fill"],
        states: ["hover"],
        widths: [1600],
      },
      {
        name: "bag.nav-icon-compact",
        select: linked + " .ac-gn-bagview-nav-image-compact svg",
        stateOn: linked,
        props: ["color", "fill"],
        states: ["hover"],
        widths: [390],
      },
    ],
  };
}
