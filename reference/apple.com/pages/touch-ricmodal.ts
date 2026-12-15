import { type Page, touched } from "../spec.ts";
import { ricmodal } from "./ricmodal.ts";

export function touchRicmodal(): Page {
  return touched(ricmodal(), ["modal", "close.icon-states"], ["hover"]);
}
