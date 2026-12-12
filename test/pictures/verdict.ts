// decision 102

const trailer = "Pictures-changed";

export const sides = ["base", "head"] as const;

export type Side = (typeof sides)[number];

export const pictureName = (part: string, example: string, width: number): string =>
  `${part}/${example} at ${String(width)}`;

// every Pictures-changed: line read wherever it stands: git reads trailers in the last paragraph alone, which holds
// the Gate: and Untested: lines
export function named(message: string): Set<string> | undefined {
  const lines = message.split("\n").filter((line) => line.startsWith(`${trailer}:`));
  if (lines.length === 0) {
    return undefined;
  }
  return new Set(
    lines
      .flatMap((line) => line.slice(trailer.length + 1).split(","))
      .map((one) => one.trim())
      .filter((one) => one !== "" && one !== "none"),
  );
}

export function line(changed: ReadonlySet<string>): string {
  return `${trailer}: ${changed.size === 0 ? "none" : [...changed].toSorted().join(", ")}`;
}

export function verdict(changed: ReadonlySet<string>, message: string): string {
  const said = named(message);
  const want = line(changed);
  if (said === undefined) {
    return `the commit names no ${trailer}: line: write ${want}`;
  }
  const unnamed = [...changed].filter((one) => !said.has(one));
  const unchanged = [...said].filter((one) => !changed.has(one));
  if (unnamed.length === 0 && unchanged.length === 0) {
    return "";
  }
  return [
    ...(unnamed.length > 0 ? [`${String(unnamed.length)} changed and not named`] : []),
    ...(unchanged.length > 0 ? [`${String(unchanged.length)} named and not changed`] : []),
    `write ${want}`,
  ].join("; ");
}

// what each side's pictures are drawn from, taken from its commit
export const drawn = ["dist", "fonts", "components"] as const;

// changed: every path of the working tree that differs from HEAD, untracked ones too
export function uncommitted(changed: readonly string[]): string {
  const under = changed.filter((path) => drawn.some((dir) => path.startsWith(`${dir}/`))).toSorted();
  return under.length === 0
    ? ""
    : `${under.join(", ")} hold changes HEAD does not: commit them (the pictures are HEAD's), then run again`;
}

// a kept result that changed pictures points at their directory, which the system empties from its temporary directory
export function keptHolds(kept: { readonly changed: readonly string[] }, outExists: boolean): boolean {
  return kept.changed.length === 0 || outExists;
}

export interface Manifest {
  readonly compared: readonly string[];
  readonly changed: readonly string[];
  readonly base: number;
  readonly head: number;
}

export function tally(
  manifests: readonly Manifest[],
  examples: Readonly<Record<Side, number>>,
  widths: number,
): { readonly compared: number; readonly changed: readonly string[] } | { readonly wrong: string } {
  for (const side of sides) {
    const want = examples[side] * widths;
    const taken = manifests.reduce((sum, one) => sum + one[side], 0);
    if (want === 0 || taken !== want) {
      return { wrong: `${side} took ${String(taken)} pictures, want ${String(want)}` };
    }
  }
  return {
    compared: manifests.reduce((sum, one) => sum + one.compared.length, 0),
    changed: [...new Set(manifests.flatMap((one) => one.changed))].toSorted(),
  };
}
