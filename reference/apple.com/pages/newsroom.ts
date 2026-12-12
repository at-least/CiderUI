import type { Page } from "../spec.ts";
import { typeProps, motionProps, blurProps } from "../spec.ts";

export function newsroom(): Page {
  return {
    url: "https://www.apple.com/newsroom/",
    probes: [
      {
        name: "nav",
        select: "#globalnav",
        props: ["height", "position", "background-color", ...blurProps],
        vars: ["--globalnav-background", "--globalnav-backdrop-filter"],
        box: true,
      },
      { name: "nav.content", select: "#globalnav .globalnav-content", props: ["background-color", ...blurProps] },
      {
        name: "nav.link",
        select: "#globalnav .globalnav-item:not(.globalnav-item-apple) .globalnav-link",
        props: [...typeProps, ...motionProps],
        states: ["hover"],
      },
      { name: "nav.search", select: "#globalnav .globalnav-link-search", props: ["color"], states: ["hover"] },
      { name: "nav.bag", select: "#globalnav .globalnav-link-bag", props: ["color"], states: ["hover"] },
      {
        name: "nav.menutrigger",
        select: "#globalnav .globalnav-menutrigger-button",
        props: ["color", "opacity"],
        widths: [900, 390],
        states: ["hover"],
      },
      {
        name: "menu.open",
        click: "#globalnav-menutrigger-button",
        select: "#globalnav",
        props: ["background-color", ...blurProps],
        widths: [390],
      },
      {
        name: "menu.content",
        select: "#globalnav .globalnav-content",
        props: ["background-color", ...blurProps],
        widths: [390],
      },
      {
        name: "menu.link",
        select: "#globalnav .globalnav-menu-list .globalnav-link",
        props: typeProps,
        widths: [390],
        states: ["hover"],
      },
      {
        name: "menu.trigger",
        select: "#globalnav .globalnav-menutrigger-button",
        props: ["color", "opacity"],
        widths: [390],
      },
    ],
  };
}
