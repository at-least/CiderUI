import { type Page, touched } from "../spec.ts";
import { localnav } from "./localnav.ts";

export function touchLocalnav(): Page {
  return touched(
    localnav(),
    ["localnav.link", "localnav.button", "localnav.chevron-image", "tray.open", "tray.link"],
    ["hover"],
  );
}
