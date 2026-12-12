import type { Page, Probe } from "../spec.ts";
import { typeProps, boxProps } from "../spec.ts";

function doccLinesProbes(): Probe[] {
  const line = [
    "display",
    "width",
    "box-sizing",
    "padding-left",
    "padding-right",
    "background-color",
    "border-left-width",
    "border-left-style",
    "border-left-color",
  ];
  const number = [
    ...typeProps,
    "display",
    "min-width",
    "text-align",
    "user-select",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "border-left-width",
    "border-left-style",
    "border-left-color",
  ];
  return [
    {
      name: "listing",
      select: ".code-listing:has(.code-number)",
      props: [...boxProps, "display", "overflow-x"],
      box: true,
    },
    {
      name: "listing.pre",
      select: ".code-listing:has(.code-number) pre",
      props: ["padding-top", "padding-right", "padding-bottom", "padding-left", "white-space"],
      box: true,
    },
    { name: "listing.code", select: ".code-listing:has(.code-number) pre code", props: typeProps },
    {
      name: "line",
      select: ".code-listing:has(.code-number) .code-line-container:not(.highlighted)",
      props: line,
      box: true,
    },
    {
      name: "line.number",
      select: ".code-listing:has(.code-number) .code-line-container:not(.highlighted) .code-number",
      props: number,
      box: true,
    },
    {
      name: "highlighted",
      select: ".code-listing:has(.code-number) .code-line-container.highlighted",
      props: line,
      box: true,
    },
    {
      name: "highlighted.number",
      select: ".code-listing:has(.code-number) .code-line-container.highlighted .code-number",
      props: number,
      box: true,
    },
  ];
}

export function doccLines(): Page {
  return {
    url: "https://developer.apple.com/tutorials/swiftui/creating-and-combining-views",
    waitMs: 6000,
    probes: doccLinesProbes(),
  };
}
