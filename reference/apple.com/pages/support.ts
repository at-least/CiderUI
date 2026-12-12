import type { Page } from "../spec.ts";
import { typeProps, linkProps, pageProps } from "../spec.ts";

// support-dark reads the same in the dark, which Apple Support follows.
export function support(): Page {
  const cell = [
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "text-align",
    "vertical-align",
    "background-color",
    "border-top-width",
    "border-top-style",
    "border-top-color",
    "border-bottom-width",
    "border-bottom-style",
    "border-bottom-color",
  ];
  return {
    url: "https://support.apple.com/en-us/100100",
    waitMs: 3000,
    probes: [
      { name: "page", select: "body", props: pageProps },
      { name: "title", select: "h1.gb-header", props: [...typeProps, "margin-bottom"] },
      { name: "subheader", select: "p.gb-subheader", props: typeProps },
      { name: "text", select: "p.gb-paragraph", props: [...typeProps, "margin-top"] },
      { name: "link", select: "a.gb-anchor", props: [...typeProps, ...linkProps], states: ["hover"] },
      { name: "list", select: "ul.gb-list", props: ["padding-left", "margin-left", "list-style-type"] },
      { name: "note", select: ".gb-note", props: typeProps },
      {
        name: "table.wrapper",
        select: ".table-wrapper",
        props: ["overflow-x", "margin-top", "margin-bottom"],
        box: true,
      },
      { name: "table", select: "table.gb-table", props: ["border-collapse", "background-color"], box: true },
      { name: "table.head", select: "table.gb-table th", props: [...typeProps, ...cell], box: true },
      { name: "table.cell", select: "table.gb-table td", props: [...typeProps, ...cell], box: true },
      {
        name: "table.link",
        select: "table.gb-table td a.gb-anchor",
        props: [...typeProps, ...linkProps],
        states: ["hover"],
      },
    ],
  };
}
