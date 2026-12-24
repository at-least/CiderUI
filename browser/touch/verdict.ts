import type { LetOff } from "../harness/letoff.ts";

// the HIG's control sizes (Accessibility, Mobility): 44x44pt the default on iOS, 28x28pt the minimum. A target is read
// up to 0.5px short each way, so 43 holds a 44px one
const defaultTarget = 43;
const minimumTarget = 28;

export type Verdict = "ok" | "text" | "MIN" | "SHORT";

// a link inside a sentence is WCAG 2.5.8's inline exception: listed, not judged
export function verdictOf(target: readonly [number, number], linkInText: boolean): Verdict {
  const least = Math.min(...target);
  if (linkInText) {
    return "text";
  }
  if (least < minimumTarget) {
    return "SHORT";
  }
  return least < defaultTarget ? "MIN" : "ok";
}

export function fails(verdict: Verdict): boolean {
  return verdict === "MIN" || verdict === "SHORT";
}

// controls under 44x44 that stay so until the user decides: mending one changes its example's picture
export const knownShort: readonly LetOff[] = [
  {
    example: "global-nav/after",
    target: "a.after",
    reason: "the link the example writes after the bar for a Tab to land on, no part's, and an inline text 20px high",
  },
  {
    example: "global-nav/scrolled",
    target: "a.to",
    reason: "the link the example writes for a click to scroll the page by, no part's, and an inline text 20px high",
  },
];
