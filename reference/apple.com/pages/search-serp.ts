import type { Page } from "../spec.ts";
import { typeProps, boxProps, linkProps, flexProps } from "../spec.ts";

export function searchSerp(): Page {
  return {
    url: "https://www.apple.com/us/search/airpods?src=globalnav",
    waitMs: 3000,
    probes: [
      { name: "search", select: ".rf-serp-search", props: boxProps, box: true },
      { name: "box", select: ".rf-serp-searchbox-wrapper", props: [...boxProps, "width"], box: true },
      {
        name: "field",
        select: ".rf-serp-searchbox .form-textbox",
        props: [...boxProps, "width", "position"],
        box: true,
      },
      {
        name: "input",
        select: ".rf-serp-searchbox input.form-textbox-input",
        props: [
          ...typeProps,
          ...boxProps,
          "height",
          "border-left-width",
          "border-left-color",
          "padding-left",
          "padding-right",
          "border-top-right-radius",
        ],
        box: true,
        states: ["hover", "focus"],
      },
      {
        name: "label",
        select: ".rf-serp-searchbox label.form-textbox-label",
        props: [...typeProps, "top", "left", "position"],
        box: true,
      },
      {
        name: "icon.left",
        select: ".rf-serp-searchbox .form-textbox-lefticon",
        props: ["position", "left", "top", "width", "height", "color"],
        box: true,
      },
      {
        name: "icon.left.button",
        select: ".rf-serp-searchbox .form-textbox-lefticon button",
        props: ["width", "height", "color", "font-size", "line-height"],
        box: true,
      },
      {
        name: "icon.right",
        select: ".rf-serp-searchbox .form-textbox-righticon",
        props: ["position", "right", "top", "width", "height", "visibility", "opacity"],
        box: true,
      },
      { name: "count", select: ".rf-serp-resultcount", props: [...typeProps, ...boxProps], box: true },
      {
        name: "grid",
        select: ".rf-accessoriesgrid",
        props: [...flexProps, "grid-template-columns", "width"],
        box: true,
      },
      { name: "tile", select: ".rf-producttile", props: [...boxProps, "width", "flex-basis"], box: true },
      {
        name: "tile.gallery",
        select: ".rf-producttile-gallery",
        props: [...boxProps, "width", "height", "overflow"],
        box: true,
      },
      {
        name: "tile.img",
        select: ".rf-producttile-gallery img",
        props: ["width", "height", "object-fit", "border-top-left-radius"],
        box: true,
      },
      { name: "tile.info", select: ".rf-producttile-info", props: [...boxProps, "text-align"], box: true },
      {
        name: "tile.name",
        select: ".rf-producttile-name",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "tile.name.link",
        select: ".rf-producttile-name a",
        props: [...typeProps, ...linkProps],
        states: ["hover", "focus-visible"],
      },
      { name: "tile.price", select: ".rf-producttile-priceinfo", props: [...typeProps, "margin-top"], box: true },
    ],
  };
}
