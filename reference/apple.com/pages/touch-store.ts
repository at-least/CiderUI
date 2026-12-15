import { type Page, touched } from "../spec.ts";
import { store } from "./store.ts";

export function touchStore(): Page {
  return touched(
    store(),
    ["button", "button.secondary", "button.neutral", "button.secondary-neutral", "card", "card.dark", "card.link"],
    ["hover", "focus-within"],
  );
}
