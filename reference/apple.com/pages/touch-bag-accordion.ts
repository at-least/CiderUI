import { type Page, touched } from "../spec.ts";
import { bagAccordion } from "./bag-accordion.ts";

export function touchBagAccordion(): Page {
  return touched(bagAccordion(), ["accordion.open", "compact.icon-hover"], ["hover"]);
}
