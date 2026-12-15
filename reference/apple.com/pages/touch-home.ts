import { type Page, touched } from "../spec.ts";
import { home } from "./home.ts";

export function touchHome(): Page {
  return touched(
    home(),
    [
      "nav.link",
      "nav.logo",
      "nav.search",
      "nav.bag",
      "nav.menutrigger",
      "button",
      "button.secondary",
      "gallery.dot",
      "footer.sosumi-link",
      "footer.link",
      "footer.legal-link",
      "footer.locale-link",
      "menu.open",
      "menu.link",
    ],
    ["hover"],
  );
}
