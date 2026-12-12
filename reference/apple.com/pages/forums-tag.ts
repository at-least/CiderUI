import type { Page } from "../spec.ts";
import { typeProps, boxProps, linkProps, flexProps } from "../spec.ts";

// Signed out.
export function forumsTag(): Page {
  return {
    url: "https://developer.apple.com/forums/tags/swiftui",
    waitMs: 3000,
    widths: [1600, 1200, 900, 735, 734, 390],
    probes: [
      { name: "header", select: "section.tag-overview", props: [...boxProps, "width"], box: true },
      {
        name: "header.content",
        select: "section.tag-overview .tag-content",
        props: [...boxProps, ...flexProps],
        box: true,
      },
      {
        name: "header.title",
        select: "section.tag-overview .tag-title-and-rss h1, section.tag-overview .tag-title-and-rss h2",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "header.info",
        select: "section.tag-overview p.tag-info",
        props: [...typeProps, "margin-top", "margin-bottom", "max-width"],
        box: true,
      },
      {
        name: "header.links",
        select: "section.tag-overview p.tag-links",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "header.link",
        select: "section.tag-overview p.tag-links a",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      { name: "count.bar", select: "main section div.header", props: [...boxProps, ...flexProps], box: true },
      {
        name: "count",
        select: "main section div.header span.search-results",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
    ],
  };
}
