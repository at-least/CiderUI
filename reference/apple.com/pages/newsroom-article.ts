import type { Page } from "../spec.ts";
import { typeProps, boxProps, blurProps, linkProps, pageProps, textProps, flexProps } from "../spec.ts";

// A press release (Apple TV 4K, 2026-10-13). What is a press release's alone (the dateline, the share sheet,
// the downloads, the press contacts, About Apple) is not read.
export function newsroomArticle(): Page {
  const column = ["width", "max-width", "margin-left", "margin-right", "padding-left", "padding-right"];
  const space = ["margin-top", "margin-bottom", "padding-top", "padding-bottom"];
  const wrap = ["overflow-wrap", "word-break", "hyphens", "white-space"];

  return {
    url: "https://www.apple.com/newsroom/2026/10/apple-unveils-the-new-apple-tv-4k/",
    widths: [1600, 1200, 1069, 1068, 900, 735, 734, 390],
    probes: [
      { name: "page.body", select: "body", props: pageProps },
      { name: "column.header", select: ".article-header .component-content", props: column, box: true, position: true },
      { name: "column.copy", select: ".pagebody .component-content", props: column, box: true },
      {
        name: "column.text",
        select: ".pagebody .component-content > .pagebody-copy",
        props: column,
        box: true,
        position: true,
      },
      { name: "column.figure", select: ".pagebody", props: column, box: true },
      { name: "localnav", select: "#ac-localnav", props: ["height", "position", "top", "z-index"], box: true },
      {
        name: "localnav.background",
        select: "#ac-localnav .ac-ln-background",
        props: ["background-color", ...blurProps],
      },
      {
        name: "localnav.content",
        select: "#ac-localnav .ac-ln-content",
        props: ["max-width", "padding-left", "padding-right"],
        box: true,
      },
      {
        name: "localnav.title",
        select: "#ac-localnav .ac-ln-title a",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      { name: "header", select: ".article-header", props: space, box: true },
      { name: "header.eyebrow", select: ".article-header .category.component", props: space, box: true },
      { name: "header.headline", select: ".article-header .pagetitle.component", props: space, box: true },
      { name: "header.subhead", select: ".article-header .article-subhead.component", props: space, box: true },
      { name: "eyebrow", select: ".category-eyebrow", props: [...boxProps, ...flexProps] },
      {
        name: "eyebrow.category",
        select: ".category-eyebrow__category",
        props: [...typeProps, ...textProps, "text-transform"],
      },
      { name: "eyebrow.date", select: ".category-eyebrow__date", props: [...typeProps, ...textProps, "margin-top"] },
      {
        name: "headline",
        select: "h1.hero-headline",
        props: [...typeProps, "margin-top", "margin-bottom", "text-align", ...wrap],
      },
      {
        name: "subhead",
        select: ".article-subhead .component-content",
        props: [...typeProps, "margin-top", "margin-bottom", ...wrap],
      },
      {
        name: "figure",
        select: "figure.image-fullbleed",
        props: [...column, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "figure.img",
        select: "figure.image-fullbleed img.picture-image",
        props: ["max-width", "border-top-left-radius"],
        box: true,
      },
      {
        name: "figure.caption",
        select: "figure.image-fullbleed .image-caption",
        props: [...typeProps, ...space, "text-align", ...wrap],
      },
      {
        name: "figure.description",
        select: "figure.image-fullbleed .image-description",
        props: [...column, "margin-top"],
        box: true,
      },
      {
        name: "figure.inline",
        select: "figure.image-inline",
        props: [...column, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "copy",
        select: ".pagebody .component-content > .pagebody-copy",
        props: [...typeProps, "margin-top", "margin-bottom", ...wrap],
      },
      {
        name: "copy.p",
        inject: "<p>Sample text</p>",
        into: ".pagebody .component-content",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "copy.link",
        select: ".pagebody-copy a",
        props: [...typeProps, ...linkProps, ...wrap],
        states: ["hover"],
      },
      {
        name: "copy.sup",
        select: ".pagebody-copy sup",
        props: [...typeProps, "font-feature-settings", "vertical-align", "position", "top"],
      },
      { name: "copy.strong", select: ".pagebody-small .pagebody-copy li strong", props: typeProps },
      { name: "h2", select: "h2.pagebody-header", props: [...typeProps, "margin-top", "margin-bottom", ...wrap] },
      { name: "h2.strong", select: "h2.pagebody-header strong", props: typeProps },
      {
        name: "list",
        select: ".pagebody-small .pagebody-copy ul",
        props: ["margin-top", "margin-bottom", "padding-left", "list-style-type", "list-style-position", "margin-left"],
      },
      {
        name: "list.li",
        select: ".pagebody-small .pagebody-copy li",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "list.link",
        select: ".pagebody-small .pagebody-copy li a",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      {
        name: "footnotes",
        select: ".sosumi",
        props: [...space, "border-top-width", "border-top-style", "border-top-color"],
      },
      {
        name: "footnotes.ol",
        select: ".sosumi ol",
        props: [...typeProps, "margin-top", "margin-bottom", "padding-left", "list-style-type", "margin-left"],
      },
      { name: "footnotes.li", select: ".sosumi li", props: [...typeProps, "margin-top", "margin-bottom", ...wrap] },
      { name: "footnotes.link", select: ".sosumi li a", props: [...typeProps, ...linkProps], states: ["hover"] },
      {
        name: "related.heading",
        select: ".article-list__heading",
        props: [...typeProps, "margin-top", "margin-bottom", "text-align"],
      },
      { name: "related.list", select: ".article-list", props: [...space, ...column], box: true },
      { name: "related.item", select: ".article-list__item", props: [...boxProps, "border-bottom-width"], box: true },
      {
        name: "related.link",
        select: ".article-list__item__link",
        props: [...flexProps, ...linkProps, "cursor"],
        box: true,
        states: ["hover"],
      },
      {
        name: "related.img",
        select: ".article-list__item__img-wrapper",
        props: [...boxProps, "width", "height", "flex-shrink"],
        box: true,
      },
      {
        name: "related.category",
        select: ".article-list__item__category",
        props: [...typeProps, ...textProps, "text-transform", "margin-bottom"],
      },
      {
        name: "related.title",
        select: ".article-list__item__title",
        props: [...typeProps, "margin-top", "margin-bottom", ...linkProps],
        states: ["hover"],
      },
      { name: "related.date", select: ".article-list__item__date", props: [...typeProps, "margin-top"] },
      { name: "footertile", select: ".footertile", props: ["margin-top", "margin-bottom"] },
    ],
  };
}
