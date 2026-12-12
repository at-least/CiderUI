import type { Page } from "../spec.ts";
import { typeProps, linkProps } from "../spec.ts";

// support's own article (`support`) has no heading, numbered list or picture. Its rules are by the element
// before (`p + p`, `h2`): no class of the page's own reaches a consumer's text.
export function supportProse(): Page {
  const flow = ["margin-top", "margin-bottom"];
  return {
    url: "https://support.apple.com/en-us/102631",
    waitMs: 3000,
    probes: [
      { name: "p", select: "p.gb-paragraph + p.gb-paragraph", props: [...typeProps, ...flow] },
      { name: "h2", select: "h2.gb-header", props: [...typeProps, ...flow] },
      { name: "h2.next", select: "h2.gb-header + p.gb-paragraph", props: flow },
      { name: "h3", select: "h3.gb-header", props: [...typeProps, ...flow] },
      {
        name: "ul",
        select: "p.gb-paragraph + ul.gb-list",
        props: [...flow, "padding-left", "margin-left", "list-style-type", "list-style-position"],
      },
      {
        name: "ol",
        select: "ol.gb-list",
        props: [...flow, "padding-left", "margin-left", "list-style-type", "list-style-position"],
      },
      { name: "li", select: "ul.gb-list > li", props: [...typeProps, ...flow, "padding-left"] },
      { name: "li.next", select: "ul.gb-list > li + li", props: flow },
      { name: "ol.li", select: "ol.gb-list > li", props: [...typeProps, ...flow] },
      { name: "li.marker", select: "ol.gb-list > li", pseudo: "::marker", props: typeProps },
      { name: "list.next", select: "ul.gb-list + p.gb-paragraph, ol.gb-list + p.gb-paragraph", props: flow },
      {
        name: "img",
        select: "img.gb-image",
        props: [...flow, "width", "max-width", "height", "display", "border-top-left-radius"],
        box: true,
      },
      { name: "b", select: "p.gb-paragraph b", props: typeProps },
      { name: "link", select: "p.gb-paragraph a", props: [...typeProps, ...linkProps], states: ["hover"] },
    ],
  };
}
