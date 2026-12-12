import type { Page, Probe } from "../spec.ts";
import { attr, addClass } from "../spec.ts";
import { systemStatusMark } from "./system-status.ts";

// The kinds its stylesheet draws and the page shows only while a service has one: read by setting the
// legend's mark's class to each in turn.
export function systemStatusKinds(): Page {
  const kinds: Probe[] = ["issue", "outage", "maintenance"].map((k) => ({
    name: k,
    widths: [1600],
    set: [attr(".section-legend li > div", "class", "light-" + k)],
    select: ".section-legend li > div",
    props: systemStatusMark,
    image: ["background-image"],
    box: true,
  }));
  return {
    url: "https://developer.apple.com/system-status/",
    waitMs: 3000,
    widths: [1600, 390],
    probes: [
      ...kinds,
      {
        name: "toggle.active",
        set: [addClass(".section-lights .light-toggle-icon", "active")],
        select: ".section-lights .light-toggle-icon",
        props: systemStatusMark,
        image: ["background-image"],
        box: true,
        widths: [390],
      },
    ],
  };
}
