import type { Page } from "../spec.ts";
import { iphone } from "./iphone.ts";

// What the tap (`tap`, not a forced :hover) leaves hovered is held against touch-iphone:paddle (forced:
// rgba(210, 210, 215, 0.64) at rest, rgba(223, 223, 227, 0.698) hovered). Read only.
export function tapIphone(): Page {
  // the one touch-iphone:paddle reads, the first enabled
  const paddle = "main .section-select .paddlenav-arrow-next";

  return {
    url: iphone().url,
    waitMs: 2500,
    touch: true,
    widths: [390],
    probes: [
      { name: "gallery.current-before", select: "main .section-select .gallery-item.current", props: ["display"] },
      {
        name: "paddle",
        tap: paddle,
        select: paddle,
        props: ["background-color", "color", "border-top-color", "opacity"],
        matches: [":hover", ":active", ":focus", ":focus-visible"],
      },
      { name: "gallery.current", select: "main .section-select .gallery-item.current", props: ["display"] },
    ],
  };
}
