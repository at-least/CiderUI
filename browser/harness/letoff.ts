// A sweep's exceptions: each names its example, what in it is let off and why, and is refused once it lets nothing off
import type { Example } from "./parts.ts";

export interface LetOff {
  // <part>/<id>
  readonly example: string;
  readonly target: string;
  readonly reason: string;
}

// a sweep's list, for the one who mends it: where it stands, <file>'s <name>, and all that an entry must match
export interface LetOffList<Entry extends LetOff> {
  readonly place: string;
  readonly said: (entry: Entry) => string;
  readonly entries: readonly Entry[];
}

export const exampleName = (example: Pick<Example, "part" | "id">): string => `${example.part}/${example.id}`;

export function refuseUnknownExamples<Entry extends LetOff>(
  { place, entries }: LetOffList<Entry>,
  examples: readonly Pick<Example, "part" | "id">[],
): void {
  const names = new Set(examples.map(exampleName));
  for (const { example, target } of entries) {
    if (!names.has(example)) {
      throw new Error(
        `${target} of ${example} is let off, and there is no such example: name one, or take the entry out of ${place}`,
      );
    }
  }
}

// a line for each of the example's faults that no entry lets off, and for each of its entries that lets none off
export function letOffVerdict<Entry extends LetOff, Fault>(
  example: string,
  faults: readonly Fault[],
  { place, said, entries }: LetOffList<Entry>,
  lets: (entry: Entry, fault: Fault) => boolean,
  line: (fault: Fault) => string,
): string[] {
  const own = entries.filter((entry) => entry.example === example);
  return [
    ...faults.filter((fault) => !own.some((entry) => lets(entry, fault))).map(line),
    ...own
      .filter((entry) => !faults.some((fault) => lets(entry, fault)))
      .map(
        (entry) =>
          `${said(entry)} of ${example} is let off and no such fault is read: take its entry out of ${place}, or correct it where it names another`,
      ),
  ];
}
