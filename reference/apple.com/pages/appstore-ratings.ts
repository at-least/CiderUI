import type { Page } from "../spec.ts";
import { boxProps, flexProps } from "../spec.ts";

export function appstoreRatings(): Page {
  const row = ".numbers__star-graph__row";
  return {
    url: "https://apps.apple.com/us/app/pages/id361309726",
    waitMs: 3000,
    probes: [
      {
        name: "graph",
        select: ".numbers__star-graph",
        props: [...flexProps, "grid-template-columns", "width"],
        box: true,
      },
      { name: "row", select: row, props: [...boxProps, ...flexProps, "grid-template-columns", "height"], box: true },
      {
        name: "track",
        select: row + "__bar",
        props: [...boxProps, "height", "width", "border-bottom-left-radius", "overflow", "margin-left"],
        box: true,
      },
      {
        name: "fill",
        select: row + "__bar__foreground",
        props: ["background-color", "height", "width", "border-top-left-radius", "border-top-right-radius"],
        box: true,
      },
    ],
  };
}
