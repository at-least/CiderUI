import { type Page, touched } from "../spec.ts";
import { search } from "./search.ts";

export function touchSearch(): Page {
  return touched(search(), ["nav", "nav.phone", "results.link"], ["hover"]);
}
