// A sweep's exceptions: each names its example, what in it is let off and why, and is refused once it lets nothing off
import type { Example } from "./parts.ts";

export interface LetOff {
  // <part>/<id>
  readonly example: string;
  readonly target: string;
  readonly reason: string;
}

export const exampleName = (example: Pick<Example, "part" | "id">): string => `${example.part}/${example.id}`;

export function refuseUnknownExamples(
  letOff: readonly LetOff[],
  examples: readonly Pick<Example, "part" | "id">[],
): void {
  const names = new Set(examples.map(exampleName));
  for (const { example, target } of letOff) {
    if (!names.has(example)) {
      throw new Error(
        `${target} of ${example} is let off, and there is no such example: name one, or take the entry out`,
      );
    }
  }
}

// a line for each of the example's faults that no entry lets off, and for each of its entries that lets none off
export function letOffVerdict<Entry extends LetOff, Fault>(
  example: string,
  faults: readonly Fault[],
  letOff: readonly Entry[],
  lets: (entry: Entry, fault: Fault) => boolean,
  line: (fault: Fault) => string,
): string[] {
  const own = letOff.filter((entry) => entry.example === example);
  return [
    ...faults.filter((fault) => !own.some((entry) => lets(entry, fault))).map(line),
    ...own
      .filter((entry) => !faults.some((fault) => lets(entry, fault)))
      .map((entry) => `${entry.target} of ${example} is let off and has no such fault now: take its entry out`),
  ];
}
