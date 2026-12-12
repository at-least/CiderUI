import type { Page } from "../spec.ts";
import { typeProps, linkProps, pageProps } from "../spec.ts";

export function releases(): Page {
  const entry = ".article-list-wrapper article.article";
  return {
    url: "https://developer.apple.com/news/releases/",
    waitMs: 3000,
    probes: [
      { name: "page", select: "body", props: pageProps },
      {
        name: "entry",
        select: entry,
        props: ["padding-top", "padding-bottom", "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "entry.picture",
        select: entry + " .article-image-container",
        props: ["width", "padding-top", "padding-right", "padding-bottom", "padding-left"],
        box: true,
      },
      {
        name: "entry.image",
        select: entry + " img.article-image",
        props: ["width", "height", "border-top-left-radius"],
        box: true,
      },
      {
        name: "entry.content",
        select: entry + " .article-content-container",
        props: [
          "padding-top",
          "padding-right",
          "padding-bottom",
          "padding-left",
          "border-top-width",
          "border-top-style",
          "border-top-color",
        ],
        box: true,
      },
      {
        name: "entry.title.link",
        select: entry + " a.article-title",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      {
        name: "entry.title",
        select: entry + " a.article-title h2",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      { name: "entry.date", select: entry + " p.article-date", props: [...typeProps, "margin-top", "margin-bottom"] },
      { name: "entry.text", select: entry + " .article-text", props: [...typeProps, "margin-top"] },
      {
        name: "entry.link",
        select: entry + " .article-text a",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      {
        name: "entry.share",
        select: entry + " button.social-icon",
        props: [...typeProps, "width", "height", "margin-right"],
        box: true,
      },
      {
        name: "next",
        select: entry + " ~ article.article .article-content-container",
        props: ["padding-top", "margin-top", "border-top-width", "border-top-style", "border-top-color"],
      },
      { name: "rss", select: "a.rss-link", props: [...typeProps, "width", "height"], box: true },
    ],
  };
}
