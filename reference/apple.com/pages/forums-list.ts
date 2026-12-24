import { boxProps, flexProps, linkProps, type Page, pageProps, typeProps } from "../spec.ts";

// Signed out. The site draws one list for a wide window (`.desktop-view`) and another to its phone width
// (`.mobile-view`), each hidden at the other's widths.
// Its record is the Mac's, of 2026-11-11, the one that was not read in Playwright's image. Read there on 2026-12-24,
// each style was the same, and the boxes of row, row.second, row.stat and mrow were 25px lower at six places in all, as
// other topics stood first, with a line fewer: the record would change by what a forum's topics say.
export function forumsList(): Page {
  const desktop = ".content-list-wrapper.desktop-view article.article-entry";
  const mobile = ".content-list-wrapper.mobile-view article.article-entry";
  const clamp = ["display", "-webkit-line-clamp", "-webkit-box-orient", "overflow", "text-overflow", "white-space"];
  return {
    url: "https://developer.apple.com/forums/latest",
    waitMs: 3000,
    widths: [1600, 1200, 900, 735, 734, 390],
    probes: [
      { name: "page", select: "body", props: pageProps },
      { name: "title", select: "h1.overview-title", props: [...typeProps, "margin-top", "margin-bottom"], box: true },
      {
        name: "list",
        select: ".content-list-wrapper.desktop-view",
        props: [...boxProps, "display", "width"],
        box: true,
      },
      {
        name: "row",
        select: desktop,
        props: [...boxProps, ...flexProps, "grid-template-columns"],
        box: true,
        states: ["hover"],
      },
      { name: "row.second", select: desktop + " + article.article-entry", props: boxProps, box: true },
      {
        name: "row.summary",
        select: desktop + " .article-summary",
        props: [...boxProps, ...flexProps, "flex-grow", "flex-basis", "width"],
        box: true,
      },
      {
        name: "row.title",
        select: desktop + " a.post-title",
        props: [...typeProps, ...linkProps],
        states: ["hover", "focus-visible"],
      },
      {
        name: "row.title.text",
        select: desktop + " a.post-title span.underline",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
        stateOn: desktop + " a.post-title",
      },
      {
        name: "row.excerpt",
        select: desktop + " .excerpt",
        props: [...typeProps, ...clamp, "margin-top", "padding-top"],
        box: true,
      },
      {
        name: "row.chiclets",
        select: desktop + " .chiclets",
        props: [...flexProps, "margin-top", "padding-top"],
        box: true,
      },
      {
        name: "row.tag",
        select: desktop + " a.tag",
        props: [...typeProps, ...boxProps, "text-transform"],
        box: true,
        states: ["hover"],
      },
      {
        name: "row.stats",
        select: desktop + " .article-stats",
        props: [...boxProps, ...flexProps, "width", "flex-shrink", "grid-template-columns"],
        box: true,
      },
      {
        name: "row.stat",
        select: desktop + " .stat-item.replies",
        props: [...typeProps, "text-align", "width", "font-variant-numeric"],
        box: true,
      },
      {
        name: "row.time",
        select: desktop + " .stat-item.timestamp",
        props: [...typeProps, "text-align", "width"],
        box: true,
      },
      { name: "mrow", select: mobile, props: [...boxProps, ...flexProps], box: true, widths: [734, 390] },
      { name: "mrow.title", select: mobile + " a.post-title", props: typeProps, widths: [734, 390] },
      {
        name: "mrow.excerpt",
        select: mobile + " .excerpt",
        props: [...typeProps, ...clamp, "margin-top"],
        box: true,
        widths: [734, 390],
      },
      {
        name: "mrow.stats",
        select: mobile + " dl.mobile-stats",
        props: [...boxProps, ...flexProps],
        box: true,
        widths: [734, 390],
      },
      {
        name: "mrow.stat",
        select: mobile + " dd.mobile-icon.replies",
        props: [...typeProps, "margin-left", "padding-left"],
        box: true,
        widths: [734, 390],
      },
    ],
  };
}
