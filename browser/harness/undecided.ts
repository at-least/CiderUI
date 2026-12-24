// What axe says of an example, one line each, and the texts it cannot decide the contrast of
import { type LetOff, type LetOffList, letOffVerdict } from "./letoff.ts";

export interface Finding {
  readonly rule: string;
  // axe's word for what kept it from deciding, none where the rule is broken
  readonly undecided?: string;
  readonly target: string;
  readonly said: string;
  // a text's and its ground's, #rrggbb, where axe read both
  readonly colors?: { readonly fg: string; readonly bg: string };
}

export function findingLine({ rule, undecided, target, said, colors }: Finding): string {
  if (undecided === undefined) {
    return `${rule} ${target}: ${said}`;
  }
  const read = colors === undefined ? "" : ` (${colors.fg} on ${colors.bg})`;
  return `${rule} (undecided: ${undecided}) ${target}: ${said}${read}`;
}

interface Undecidable extends LetOff {
  readonly rule: string;
  readonly undecided: string;
}

const fieldUnderItsLabel = "the field is empty and its label, which axe judges, lies over its middle";

export const undecidable: LetOffList<Undecidable> = {
  place: "browser/harness/undecided.ts's undecidable",
  said: ({ rule, undecided, target }) => `${rule} (undecided: ${undecided}) ${target}`,
  entries: [
    {
      example: "console-chart/empty",
      rule: "color-contrast",
      target: "p",
      undecided: "bgOverlap",
      reason:
        "the chart's drawing, which has no bar in it here, lies over the words; console-chart.look.ts holds their color",
    },
    {
      example: "text-field/error",
      rule: "color-contrast",
      target: "#recipient",
      undecided: "emptyValue",
      reason: fieldUnderItsLabel,
    },
    {
      example: "text-field/long",
      rule: "color-contrast",
      target: "#email",
      undecided: "emptyValue",
      reason: fieldUnderItsLabel,
    },
  ],
};

export interface Placed {
  // the surface and the pass it was read in
  readonly at: string;
  readonly finding: Finding;
}

export function undecidedVerdict(
  example: string,
  found: readonly Placed[],
  letOff: LetOffList<Undecidable> = undecidable,
): string[] {
  return letOffVerdict(
    example,
    found,
    letOff,
    (entry, { finding }) =>
      entry.rule === finding.rule && entry.undecided === finding.undecided && entry.target === finding.target,
    ({ at, finding }) =>
      `on the ${at}: ${findingLine(finding)}${finding.undecided === undefined ? "" : `: draw it so that axe can read it, or list it in ${letOff.place} with the reason`}`,
  );
}
