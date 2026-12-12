import type { Page } from "../spec.ts";
import { typeProps, motionProps } from "../spec.ts";

export const feedbackBoxes = ".form-textbox:has(> .form-textarea)";
export const feedbackWrap = feedbackBoxes + " > .form-textarea";
export const feedbackArea = feedbackWrap + " textarea";
export const feedbackLabel = feedbackBoxes + " > .form-textbox-label";
export const feedbackEdge: readonly string[] = [
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-top-left-radius",
];
export const feedbackSpace: readonly string[] = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-bottom",
];

// Read only: nothing typed, nothing sent.
export function feedback(): Page {
  return {
    url: "https://www.apple.com/feedback/iphone/",
    waitMs: 2500,
    probes: [
      { name: "textarea.box", select: feedbackBoxes, props: ["position", "height", "margin-bottom"], box: true },
      {
        name: "textarea",
        select: feedbackWrap,
        props: [
          ...typeProps,
          ...feedbackSpace,
          ...feedbackEdge,
          "display",
          "height",
          "box-sizing",
          "background-color",
          "outline-style",
          ...motionProps,
        ],
        box: true,
        position: true,
      },
      {
        name: "textarea.input",
        select: feedbackArea,
        props: [
          ...typeProps,
          ...feedbackSpace,
          ...feedbackEdge,
          "height",
          "min-height",
          "width",
          "box-sizing",
          "background-color",
          "resize",
          "outline-style",
          "overflow-y",
        ],
        box: true,
        position: true,
      },
      {
        name: "textarea.label",
        select: feedbackLabel,
        props: [...typeProps, "position", "top", "left", "pointer-events", "white-space", ...motionProps],
        box: true,
        position: true,
      },
      {
        name: "field.label",
        select: ".form-textbox:has(> .form-textbox-input) > .form-textbox-label",
        props: typeProps,
      },
      {
        name: "field.input",
        select: ".form-textbox > .form-textbox-input",
        props: [...typeProps, "border-top-color", "background-color"],
      },
    ],
  };
}
