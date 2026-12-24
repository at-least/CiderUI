// apple.com's buttons a press is read on, by a mouse (probe.ts) and under a finger (ios.ts)
import type { Asked } from "../answer.ts";
import { digestOf } from "../records.ts";

export function askedOf(url: string): Asked {
  return { url, mend: (reached) => `where that is the page meant, write ${reached} in reference/press/targets.ts` };
}

export interface Target {
  readonly probe: string;
  readonly select: string;
}

export interface Added {
  readonly into: string;
  readonly html: string;
}

// the digest of what each button is read by: its selector, and the markup added to its page
export function readBy(targets: readonly Target[], inject: Added | undefined): Record<string, string> {
  return Object.fromEntries(
    targets.map(({ probe, select }) => [probe, digestOf(inject === undefined ? { select } : { select, inject })]),
  );
}

export const homeUrl = "https://www.apple.com/";
export const storeUrl = "https://www.apple.com/store";

export const darkTile: readonly Target[] = [
  { probe: "tile.dark-button", select: ".tile-wrapper.theme-dark .button:not(.button-secondary)" },
  { probe: "tile.dark-button-secondary", select: ".tile-wrapper.theme-dark .button-secondary" },
];

const storeClasses = ["", "button-secondary", "button-secondary-neutral"] as const;

export const storeButtons: readonly Target[] = storeClasses.map((c) => ({
  probe: c === "" ? "button" : `button.${c.replace("button-", "")}`,
  select: `.cui-press-probe .button${c === "" ? ":not([class*=' button-'])" : `.${c}`}`,
}));

// the store draws no button of each class at rest: they are added to its page, in the box given
export const storeInto = ".rs-page-content, main, body";

export function storeMarkup(style: string): string {
  return `<div class="cui-press-probe" style="${style}">${storeClasses.map((c) => `<a href="#cui-press" class="button ${c}">Buy</a>`).join(" ")}</div>`;
}
