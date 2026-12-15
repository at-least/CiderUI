// decision 102

const trailer = "Pictures-changed";

export const sides = ["base", "head"] as const;

export type Side = (typeof sides)[number];

export const pictureName = (part: string, example: string, width: number): string =>
  `${part}/${example} at ${String(width)}`;

// every Pictures-changed: line read wherever it stands: git reads trailers in the last paragraph alone, which holds
// the Gate: and Untested: lines
export function named(message: string): Set<string> | undefined {
  const lines = message.split("\n").filter((each) => each.startsWith(`${trailer}:`));
  if (lines.length === 0) {
    return undefined;
  }
  return new Set(
    lines
      .flatMap((each) => each.slice(trailer.length + 1).split(","))
      .map((one) => one.trim())
      .filter((one) => one !== "" && one !== "none"),
  );
}

const renamedTrailer = "Pictures-renamed";

// each Pictures-renamed: line's `<base part> -> <head part>` pairs, comma-separated: a part renamed, or folded into
// another, is compared with what it was, its examples paired by id
export function renamed(message: string): Map<string, string> {
  const pairs = message
    .split("\n")
    .filter((each) => each.startsWith(`${renamedTrailer}:`))
    .flatMap((each) => each.slice(renamedTrailer.length + 1).split(","))
    .map((one) => one.trim())
    .filter((one) => one !== "");
  return new Map(
    pairs.map((pair) => {
      const [from = "", to = "", ...rest] = pair.split("->").map((side) => side.trim());
      if (from === "" || to === "" || rest.length > 0) {
        throw new Error(`${renamedTrailer}: ${pair} is not <base part> -> <head part>: write it as btn -> pill-button`);
      }
      return [from, to];
    }),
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

export const drawn = ["dist", "fonts", "components"] as const;

// changed holds untracked paths too
export function uncommitted(changed: readonly string[]): string {
  const under = changed.filter((path) => drawn.some((dir) => path.startsWith(`${dir}/`))).toSorted();
  return under.length === 0
    ? ""
    : `${under.join(", ")} hold changes HEAD does not: commit them (the pictures are HEAD's), then run again`;
}

// the system empties its temporary directory, where a kept result's changed pictures are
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
