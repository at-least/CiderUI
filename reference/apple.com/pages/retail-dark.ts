import { type Page, pick } from "../spec.ts";
import { retailProbes } from "./retail.ts";

export function retailDark(): Page {
  return {
    url: "https://www.apple.com/retail/",
    colorScheme: "dark",
    probes: pick(
      retailProbes(),
      "field.input",
      "field.label",
      "field.error",
      "field.error-label",
      "field.error-message",
      "field.error-icon",
      "field.disabled",
      "field.disabled-label",
      "textarea",
      "textarea.label",
      "textarea.error",
      "dropdown.error",
      "dropdown.disabled",
    ),
  };
}
