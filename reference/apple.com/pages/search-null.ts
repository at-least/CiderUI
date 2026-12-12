import type { Page } from "../spec.ts";
import { typeProps, boxProps, flexProps } from "../spec.ts";

export function searchNull(): Page {
  return {
    url: "https://www.apple.com/us/search/xqzvwqk?src=globalnav",
    waitMs: 3000,
    probes: [
      { name: "null", select: ".rf-serp-nullsearch", props: [...boxProps, "width"], box: true },
      {
        name: "null.heading",
        select: ".rf-serp-nullsearch-heading",
        props: [...boxProps, ...flexProps, "text-align"],
        box: true,
      },
      {
        name: "null.title",
        select: ".rf-serp-nullsearch-title",
        props: [...typeProps, "margin-top", "margin-bottom", "text-align"],
        box: true,
      },
      {
        name: "null.desc",
        select: ".rf-serp-nullsearch-desc",
        props: [...typeProps, "margin-top", "margin-bottom", "text-align"],
        box: true,
      },
      { name: "null.results", select: ".rf-serp-nullsearch-results", props: boxProps, box: true },
      {
        name: "section.label",
        select: ".rf-serp-product-sectionlabel",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "tile",
        select: ".rf-serp-product-tile",
        props: [...boxProps, ...flexProps, "width", "text-align", "overflow"],
        box: true,
        states: ["hover"],
      },
      {
        name: "tile.img",
        select: ".rf-serp-product-tile img",
        props: ["width", "height", "object-fit", "border-top-left-radius", "margin-bottom", "background-color"],
        box: true,
      },
      {
        name: "tile.title",
        select: ".rf-serp-product-title",
        props: [...typeProps, "margin-top", "text-align", "-webkit-line-clamp", "overflow"],
        box: true,
      },
      {
        name: "tile.link",
        select: ".rf-serp-product-tile a, a:has(> .rf-serp-product-tile)",
        props: [...typeProps, "text-decoration-line"],
        states: ["hover"],
      },
    ],
  };
}
