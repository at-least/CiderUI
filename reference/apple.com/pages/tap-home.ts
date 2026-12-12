import type { Page } from "../spec.ts";
import { home } from "./home.ts";

// What the tap (`tap`, not a forced :hover) leaves hovered is held against touch-home:nav.menutrigger
// (forced: 0.8 at rest, 1 hovered) and home:menu.trigger (the menu opened by a click, the pointer gone: 0.8).
// Read only.
export function tapHome(): Page {
  const trigger = "#globalnav .globalnav-menutrigger-button";

  return {
    url: home().url,
    waitMs: 2500,
    touch: true,
    widths: [390],
    probes: [
      {
        name: "menutrigger",
        tap: trigger,
        select: trigger,
        props: ["color", "opacity"],
        matches: [":hover", ":active", ":focus", ":focus-visible"],
      },
      { name: "root", select: "html", props: ["overflow-y"] },
    ],
  };
}
