import { boxProps, flexProps, linkProps, type Page, textProps, typeProps } from "../spec.ts";

// The page's script gives the tiles their classes by the window (from 735px to 1068px every tile is tile-2up,
// two across), so a tile is picked by its place in the grid: the first (one across from 1069px and below
// 735px), the third (two across), the fourth (three across). The event banner above (#takeover) and the
// modules a script draws below are not read.
export function newsroomIndex(): Page {
  const media = ["aspect-ratio", "overflow", "border-top-left-radius", "border-bottom-left-radius"];

  return {
    url: "https://www.apple.com/newsroom/",
    widths: [1600, 1200, 1069, 1068, 900, 735, 734, 390],
    probes: [
      { name: "feed", select: ".everydayfeed", props: [...boxProps, "padding-top", "padding-bottom"] },
      {
        name: "feed.content",
        select: ".everydayfeed .section-content",
        props: ["width", "max-width", "margin-left", "margin-right", "padding-left", "padding-right"],
        box: true,
      },
      {
        name: "feed.head",
        select: ".everydayfeed .section-head",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tiles",
        select: ".everydayfeed .section-tiles",
        props: [
          ...flexProps,
          "grid-template-columns",
          "list-style-type",
          "padding-left",
          "margin-top",
          "margin-bottom",
        ],
        box: true,
      },
      {
        name: "tiles.item",
        select: ".everydayfeed .section-tiles > li",
        props: [
          "grid-column-start",
          "grid-column-end",
          "display",
          "margin-top",
          "margin-bottom",
          "flex-basis",
          "width",
        ],
        box: true,
      },
      {
        name: "tile.first",
        select: ".everydayfeed li:nth-child(1) > a",
        props: [
          ...boxProps,
          ...textProps,
          "display",
          "grid-template-columns",
          "column-gap",
          "transform",
          "transition-property",
          "transition-duration",
          "overflow",
        ],
        box: true,
        states: ["hover", "focus-visible"],
      },
      { name: "tile.first-media", select: ".everydayfeed li:nth-child(1) > a .tile__media", props: media, box: true },
      {
        name: "tile.first-description",
        select: ".everydayfeed li:nth-child(1) > a .tile__description",
        props: [...boxProps, "padding-left", "padding-right", "display", "flex-direction", "justify-content"],
        box: true,
      },
      {
        name: "tile.first-eyebrow",
        select: ".everydayfeed li:nth-child(1) > a :is(.tile__hero--eyebrow, .tile__category)",
        props: [...typeProps, ...textProps, "text-transform"],
      },
      {
        name: "tile.first-headline",
        select: ".everydayfeed li:nth-child(1) > a .tile__headline",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tile.first-date",
        select: ".everydayfeed li:nth-child(1) > a .tile__timestamp",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tile.third",
        select: ".everydayfeed li:nth-child(3) > a",
        props: [...boxProps, "display", "flex-direction", "transform", "overflow"],
        box: true,
        states: ["hover"],
      },
      { name: "tile.third-media", select: ".everydayfeed li:nth-child(3) > a .tile__media", props: media, box: true },
      {
        name: "tile.third-description",
        select: ".everydayfeed li:nth-child(3) > a .tile__description",
        props: [
          ...boxProps,
          "padding-left",
          "padding-right",
          "display",
          "flex-direction",
          "justify-content",
          "flex-grow",
        ],
        box: true,
      },
      {
        name: "tile.third-category",
        select: ".everydayfeed li:nth-child(3) > a .tile__category",
        props: [...typeProps, ...textProps, "text-transform"],
      },
      {
        name: "tile.third-headline",
        select: ".everydayfeed li:nth-child(3) > a .tile__headline",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tile.third-date",
        select: ".everydayfeed li:nth-child(3) > a .tile__timestamp",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tile.fourth",
        select: ".everydayfeed li:nth-child(4) > a",
        props: [...boxProps, "display", "flex-direction", "transform", "overflow"],
        box: true,
        states: ["hover"],
      },
      { name: "tile.fourth-media", select: ".everydayfeed li:nth-child(4) > a .tile__media", props: media, box: true },
      {
        name: "tile.fourth-description",
        select: ".everydayfeed li:nth-child(4) > a .tile__description",
        props: [
          ...boxProps,
          "padding-left",
          "padding-right",
          "display",
          "flex-direction",
          "justify-content",
          "flex-grow",
        ],
        box: true,
      },
      {
        name: "tile.fourth-category",
        select: ".everydayfeed li:nth-child(4) > a .tile__category",
        props: [...typeProps, ...textProps, "text-transform"],
      },
      {
        name: "tile.fourth-headline",
        select: ".everydayfeed li:nth-child(4) > a .tile__headline",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      {
        name: "tile.fourth-date",
        select: ".everydayfeed li:nth-child(4) > a .tile__timestamp",
        props: [...typeProps, "margin-top", "margin-bottom"],
      },
      { name: "tile.link", select: ".everydayfeed li:nth-child(4) > a", props: linkProps },
    ],
  };
}
