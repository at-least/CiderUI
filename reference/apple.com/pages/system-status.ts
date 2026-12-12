import type { Page } from "../spec.ts";
import { typeProps, boxProps, linkProps, pageProps } from "../spec.ts";

export const systemStatusMark: readonly string[] = [
  "width",
  "height",
  "margin-right",
  "position",
  "top",
  "left",
  "vertical-align",
  "display",
  "background-size",
  "background-repeat",
];

export function systemStatus(): Page {
  const wide = [1600, 1200];
  const narrow = [900, 390];
  return {
    url: "https://developer.apple.com/system-status/",
    waitMs: 3000,
    probes: [
      { name: "page", select: "body", props: pageProps },
      { name: "title", select: "h1.section-headline", props: [...typeProps, "margin-bottom"], box: true },
      {
        name: "legend",
        select: "section.section-legend",
        props: [...typeProps, "margin-top", "margin-bottom"],
        widths: wide,
      },
      {
        name: "legend.item",
        select: ".section-legend li",
        props: ["display", "margin-right", "padding-left", "padding-right"],
        box: true,
        widths: wide,
      },
      {
        name: "legend.mark",
        select: ".section-legend li > div",
        props: systemStatusMark,
        image: ["background-image"],
        box: true,
        widths: wide,
      },
      { name: "legend.word", select: ".section-legend li > span:not(.a11y)", props: typeProps, widths: wide },
      {
        name: "table",
        select: ".section-lights table",
        props: ["border-collapse", "border-spacing", "margin-top", "margin-bottom"],
        box: true,
        widths: wide,
      },
      {
        name: "row",
        select: ".section-lights table tr",
        props: ["background-color", "border-bottom-width", "border-bottom-style", "border-bottom-color"],
        box: true,
        widths: wide,
      },
      {
        name: "cell",
        select: ".section-lights td",
        props: [...typeProps, ...boxProps, "vertical-align", "text-align"],
        box: true,
        widths: wide,
      },
      {
        name: "cell.mark",
        select: ".section-lights td .light-available",
        props: systemStatusMark,
        image: ["background-image"],
        box: true,
        widths: wide,
      },
      { name: "cell.name", select: ".section-lights td .light-name > span:not(.a11y)", props: typeProps, widths: wide },
      {
        name: "cell.link",
        select: ".section-lights td a.light-url-icon",
        props: ["width", "height", "display", "margin-left", "background-size"],
        image: ["background-image"],
        box: true,
        widths: wide,
      },
      { name: "links", select: ".section-links p.link-copy", props: [...typeProps, "margin-top"] },
      {
        name: "links.link",
        select: ".section-links p.link-copy a",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
      { name: "date", select: ".section-date p.date-copy", props: [...typeProps, "margin-top"] },
      {
        name: "all",
        select: ".lights-small .light-container",
        props: [...boxProps, "display", "width"],
        box: true,
        widths: narrow,
      },
      {
        name: "all.mark",
        select: ".lights-small .light-available",
        props: systemStatusMark,
        image: ["background-image"],
        box: true,
        widths: narrow,
      },
      {
        name: "all.words",
        select: ".lights-small h2",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
        widths: narrow,
      },
      {
        name: "all.button",
        select: ".lights-small h2 button",
        props: [...typeProps, ...boxProps, "cursor", "text-align"],
        box: true,
        widths: narrow,
      },
      {
        name: "all.toggle",
        select: ".lights-small .light-toggle-icon",
        props: systemStatusMark,
        image: ["background-image"],
        box: true,
        widths: narrow,
      },
    ],
  };
}
