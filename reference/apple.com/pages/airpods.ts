import type { Page } from "../spec.ts";
import { typeProps } from "../spec.ts";

export function airpods(): Page {
  return {
    url: "https://www.apple.com/airpods-pro/",
    waitMs: 2500,
    probes: [
      {
        name: "stat.content",
        select: "main .stat .stat-content",
        props: ["padding-top", "padding-bottom", "margin-top", "margin-bottom"],
      },
      { name: "stat.caption", select: "main .stat .stat-caption", props: [...typeProps, "display"] },
      {
        name: "stat.value",
        select: "main .stat .stat-value",
        props: [...typeProps, "margin-top", "margin-bottom", "display"],
      },
      {
        name: "footnote",
        select: "main sup.footnote",
        props: ["font-feature-settings", ...typeProps, "vertical-align", "position", "top"],
      },
      {
        name: "footnote.link",
        select: "main sup.footnote a",
        props: ["font-feature-settings", "color", "text-decoration-line", "font-size", "vertical-align"],
      },
    ],
  };
}
