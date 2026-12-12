import type { Page } from "../spec.ts";
import { typeProps, boxProps, flexProps } from "../spec.ts";

// Signed out. A direction with no page is not drawn (`../../developer-forums/`, page 1's), so a middle page
// is read.
export function forumsPager(): Page {
  const nav = "nav.pagination";
  const button = [...typeProps, ...boxProps, "height", "display", "cursor", "text-decoration-line"];
  return {
    url: "https://developer.apple.com/forums/latest?page=3",
    waitMs: 3000,
    widths: [1200, 390],
    probes: [
      { name: "nav", select: nav, props: boxProps, box: true },
      { name: "list", select: nav + " ol", props: [...flexProps, "margin-left", "margin-right"], box: true },
      {
        name: "first",
        select: nav + " a.first-page",
        props: button,
        box: true,
        states: ["hover", "active", "focus-visible"],
      },
      {
        name: "previous",
        select: nav + " a.previous-page",
        props: button,
        box: true,
        states: ["hover", "active", "focus-visible"],
      },
      {
        name: "previous.icon",
        select: nav + " a.previous-page sf-symbol",
        props: ["width", "height", "font-size", "vertical-align"],
        box: true,
      },
      { name: "page", select: nav + " .page-number", props: [...typeProps, ...boxProps, "display"], box: true },
      { name: "next", select: nav + " a.next-page", props: button, box: true },
    ],
  };
}
