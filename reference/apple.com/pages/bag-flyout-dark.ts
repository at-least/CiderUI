import { type Page, pick } from "../spec.ts";
import { bagFlyout } from "./bag-flyout.ts";

export function bagFlyoutDark(): Page {
  const names = [
    "nav",
    "nav.phone",
    "nav.content",
    "link.bag",
    "menutrigger",
    "flyout",
    "bag.header",
    "bag.subheader",
    "bag.nav-header",
    "curtain",
    "bag.subheader-link",
    "bag.nav-link",
    "bag.nav-text",
    "bag.nav-icon",
    "bag.nav-icon-compact",
  ];
  return {
    ...bagFlyout(),
    url: "https://www.apple.com/iphone-18-pro/",
    widths: [1600, 390],
    probes: pick(bagFlyout().probes, ...names),
  };
}
