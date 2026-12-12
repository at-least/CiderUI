import type { Page } from "../spec.ts";
import { typeProps, boxProps, linkProps, animationProps } from "../spec.ts";

// The AirPods page's: the iPhone page's is a campaign's own part with no link (`ac-ribbon__upgrade-2026`).
// Read once its motion has run.
export function ribbon(): Page {
  const colors = [
    "--ribbon-background-color-initial",
    "--ribbon-background-color",
    "--ribbon-text-color-initial",
    "--ribbon-text-color",
    "--ribbon-link-color-initial",
    "--ribbon-link-color",
  ];
  return {
    url: "https://www.apple.com/airpods/",
    waitMs: 1000,
    // its colors turn 1.6s after it shows, in 0.8s, and a new width runs it again
    settleMs: 3500,
    probes: [
      { name: "ribbon", select: ".ribbon", props: ["overflow", "height"], box: true },
      { name: "ribbon.drop", select: ".ribbon-drop-wrapper", props: animationProps, keyframes: true },
      {
        name: "ribbon.ground",
        select: ".ribbon .ribbon-content-wrapper",
        props: [...typeProps, ...boxProps, "text-align", ...animationProps],
        vars: colors,
        box: true,
        keyframes: true,
      },
      {
        name: "ribbon.content",
        select: ".ribbon .ribbon-content",
        props: [...typeProps, "width", "max-width", "margin-left", "margin-right", ...animationProps],
        box: true,
        keyframes: true,
      },
      {
        name: "ribbon.text",
        select: ".ribbon .ribbon-content p",
        props: [...typeProps, "margin-top", "margin-bottom"],
        box: true,
      },
      {
        name: "ribbon.link",
        select: ".ribbon .ribbon-link",
        props: [...typeProps, ...linkProps, ...animationProps],
        states: ["hover"],
        keyframes: true,
      },
      // last: the page keeps it hovered
      {
        name: "ribbon.link-hovered",
        hover: ".ribbon .ribbon-link",
        select: ".ribbon .ribbon-link",
        props: ["color", ...linkProps, ...animationProps],
        matches: [":hover"],
      },
    ],
  };
}
