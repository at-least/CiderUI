import type { Page } from "../spec.ts";
import { typeProps, boxProps, motionProps, linkProps, focusProps } from "../spec.ts";

// The page focuses the field on load, so it is blurred before its rest is read.
export function signin(): Page {
  const frame = "idmsa.apple.com";
  const checked =
    '<div class="form-checkbox"><input type="checkbox" id="cui-checked" class="form-checkbox-input" checked><label for="cui-checked" class="form-label"><span class="form-checkbox-indicator" aria-hidden="true"></span>Remember me</label></div>';
  return {
    url: "https://secure.store.apple.com/shop/account/home",
    waitMs: 5000,
    probes: [
      { name: "title", frame: frame, select: ".si-container-title", props: typeProps },
      {
        name: "field",
        frame: frame,
        select: ".form-textbox",
        props: [...boxProps, "width", "height", "position"],
        box: true,
      },
      {
        name: "field.input",
        frame: frame,
        blur: true,
        select: "#account_name_text_field",
        props: [...typeProps, ...boxProps, "height", ...focusProps, ...motionProps],
        box: true,
        states: ["focus", "focus-visible", "hover"],
      },
      {
        name: "field.label",
        frame: frame,
        blur: true,
        select: "#apple_id_field_label",
        stateOn: "#account_name_text_field",
        props: [...typeProps, "position", "top", "left", "transform", "transform-origin", ...motionProps],
        states: ["focus"],
      },
      {
        name: "checkbox",
        frame: frame,
        select: ".form-checkbox-indicator",
        props: [...boxProps, "width", "height", "position", "top", "left", "display", ...motionProps],
        box: true,
      },
      {
        name: "checkbox.label",
        frame: frame,
        select: "#remember-me-label",
        props: [...typeProps, "padding-top", "padding-left", "position", "display"],
      },
      { name: "checkbox.box", frame: frame, select: ".form-checkbox", props: ["position", "margin-bottom"], box: true },
      {
        name: "checkbox.input",
        frame: frame,
        select: "#remember-me",
        props: ["position", "top", "left", "width", "height", "opacity", "margin-top", "margin-left"],
      },
      // on a copy the probe adds beside the widget's own, which is not checked until clicked
      {
        name: "checkbox.checked",
        frame: frame,
        inject: checked,
        into: ":has(> .form-checkbox)",
        select: ".form-checkbox-indicator",
        stateOn: "#cui-checked",
        props: [...boxProps, "color", ...focusProps],
        states: ["focus-visible", "hover"],
      },
      {
        name: "checkbox.check",
        frame: frame,
        inject: checked,
        into: ":has(> .form-checkbox)",
        select: ".form-checkbox-indicator",
        pseudo: "::after",
        props: [
          "content",
          "font-family",
          "font-size",
          "line-height",
          "position",
          "top",
          "left",
          "width",
          "height",
          "color",
        ],
      },
      {
        name: "checkbox.unchecked-focus",
        frame: frame,
        select: ".form-checkbox-indicator",
        stateOn: "#remember-me",
        props: focusProps,
        states: ["focus-visible"],
      },
      {
        name: "continue",
        frame: frame,
        blur: true,
        select: "#sign-in",
        props: [...typeProps, ...boxProps, "width", "height", "opacity", ...focusProps],
        box: true,
        states: ["hover", "focus-visible"],
      },
      { name: "link", frame: frame, select: "#iforgot-link", props: [...typeProps, ...linkProps], states: ["hover"] },
    ],
  };
}
