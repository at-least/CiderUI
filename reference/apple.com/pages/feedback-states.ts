import type { Page } from "../spec.ts";
import { typeProps, boxProps } from "../spec.ts";
import { feedbackArea, feedbackBoxes, feedbackEdge, feedbackLabel, feedbackSpace, feedbackWrap } from "./feedback.ts";

// Read only: nothing typed, nothing sent.
export function feedbackStates(): Page {
  return {
    url: "https://www.apple.com/feedback/iphone/",
    widths: [1600, 390],
    waitMs: 2500,
    probes: [
      {
        name: "focused",
        click: feedbackArea,
        select: feedbackWrap,
        props: [...feedbackSpace, ...feedbackEdge, "background-color", "outline-style", "height"],
        box: true,
        widths: [1600],
      },
      {
        name: "focused.input",
        select: feedbackArea,
        props: [...feedbackSpace, "height"],
        box: true,
        position: true,
        widths: [1600],
      },
      {
        name: "focused.label",
        select: feedbackLabel,
        props: [...typeProps, "top", "left"],
        box: true,
        position: true,
        widths: [1600],
      },
      {
        name: "error",
        blur: true,
        select: feedbackWrap,
        props: [...feedbackEdge, "background-color", "margin-bottom", "height"],
        box: true,
      },
      { name: "error.label", select: feedbackLabel, props: [...typeProps, "top", "left"] },
      {
        name: "error.wrapper",
        select: feedbackBoxes + " > .form-message-wrapper",
        props: [...boxProps, "display"],
        box: true,
        position: true,
      },
      { name: "error.message", select: feedbackBoxes + " .form-message", props: typeProps },
    ],
  };
}
