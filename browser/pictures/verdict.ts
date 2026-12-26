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

export interface Drawing extends Commit {
  // the paths it changes that a picture is drawn from
  readonly paths: readonly string[];
}

// the commits after the base that change what a picture is drawn from and say nothing of the pictures, or nothing
export function lineless(commits: readonly Drawing[], base: string): string {
  const silent = commits.filter(({ message, paths }) => paths.length > 0 && named(message) === undefined);
  const told = silent.map(({ id, message, paths }) => {
    const [first = "", ...rest] = paths;
    const more = rest.length === 0 ? "" : ` and ${String(rest.length)} more`;
    return `\n  ${id} "${message.split("\n")[0] ?? ""}" changes ${first}${more}`;
  });
  return silent.length === 0
    ? ""
    : `each commit after ${base} that changes a stylesheet, an example or a font names the pictures it changed, and these have no ${trailer}: line:${told.join("")}\nrun npm run pictures, and write in the message of each the pictures it changed, or ${line(new Set())}, by git commit --amend, or by git rebase where it is not the last. A pushed commit keeps its message, and no later one gives it its line: go on in a new branch, git switch --create <branch> ${base}, onto which each commit is picked, git cherry-pick <commit>, and given its line there`;
}

const renamedTrailer = "Pictures-renamed";

export interface Commit {
  readonly id: string;
  readonly message: string;
}

// what `git log -z --format=%h%n%B` prints
export function commitsIn(log: string): Commit[] {
  return log
    .split("\0")
    .filter((one) => one.trim() !== "")
    .map((one) => {
      const [id = "", ...lines] = one.split("\n");
      return { id, message: lines.join("\n") };
    });
}

// each Pictures-renamed: line's `<base part> -> <head part>` pairs, comma-separated: a part renamed, or folded into
// another, is compared with what it was, its examples paired by id
export function renamed({ id, message }: Commit): Map<string, string> {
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
        throw new Error(
          `${id}'s ${renamedTrailer}: ${pair} is not <base part> -> <head part>: write it as btn -> pill-button`,
        );
      }
      return [from, to];
    }),
  );
}

export function line(changed: ReadonlySet<string>): string {
  return `${trailer}: ${changed.size === 0 ? "none" : [...changed].toSorted().join(", ")}`;
}

interface Said {
  // each picture named, as HEAD names it, with the commits that name it; undefined where no commit has a line
  readonly pictures: ReadonlyMap<string, ReadonlySet<string>> | undefined;
  // each part renamed, as the base names it, with HEAD's name of it
  readonly parts: ReadonlyMap<string, string>;
}

// the commits oldest first: what one names is renamed by each after it
export function said(commits: readonly Commit[]): Said {
  let pictures: Map<string, Set<string>> | undefined;
  let parts = new Map<string, string>();
  for (const commit of commits) {
    const pairs = renamed(commit);
    parts = new Map([...pairs, ...[...parts].map(([from, to]) => [from, pairs.get(to) ?? to] as const)]);
    const names = named(commit.message);
    if (pictures === undefined && names === undefined) {
      continue;
    }
    const next = new Map<string, Set<string>>();
    for (const [picture, ids] of pictures ?? []) {
      const now = underItsNewPart(picture, pairs);
      next.set(now, new Set([...(next.get(now) ?? []), ...ids]));
    }
    for (const picture of names ?? []) {
      next.set(picture, new Set([...(next.get(picture) ?? []), commit.id]));
    }
    pictures = next;
  }
  return { pictures, parts };
}

function underItsNewPart(picture: string, pairs: ReadonlyMap<string, string>): string {
  const slash = picture.indexOf("/");
  // no picture's name, and refused as it was written
  if (slash === -1) {
    return picture;
  }
  const part = picture.slice(0, slash);
  return `${pairs.get(part) ?? part}${picture.slice(slash)}`;
}

export interface Verdict {
  // what fails the run, or nothing
  readonly wrong: string;
  // a picture two commits name and HEAD draws as the base does, which one of them drew back: said, and no failure
  readonly drawnBack: string;
}

const whichMessage = "in the message of the commit that changes them, or of HEAD";

// drawnOnASide holds every picture of the base's and of HEAD's, as HEAD names them
export function verdict(
  changed: ReadonlySet<string>,
  commits: readonly Commit[],
  drawnOnASide: ReadonlySet<string>,
): Verdict {
  // HEAD against itself
  if (commits.length === 0) {
    return { wrong: "", drawnBack: "" };
  }
  const { pictures, parts } = said(commits);
  if (pictures === undefined) {
    const [first, ...others] = commits;
    const wrong =
      first !== undefined && others.length === 0
        ? `${first.id}, the one commit, names no ${trailer}: line: write ${line(changed)} in its message`
        : `no commit names a ${trailer}: line: write ${line(changed)} ${whichMessage}`;
    return { wrong, drawnBack: "" };
  }
  const unnamed = [...changed].filter((one) => !pictures.has(one));
  const wrong =
    unnamed.length === 0
      ? []
      : [`${String(unnamed.length)} changed and named by no commit: write ${line(new Set(unnamed))} ${whichMessage}`];
  const drawnBack: string[] = [];
  for (const [picture, ids] of pictures) {
    if (changed.has(picture)) {
      continue;
    }
    // in the commits' order, which a rename that joins two names does not keep
    const namedBy = commits.map(({ id }) => id).filter((id) => ids.has(id));
    const start = `${picture} is named by ${namedBy.join(", ")} and`;
    if (!drawnOnASide.has(picture)) {
      const last = namedBy.at(-1) ?? "";
      wrong.push(
        `${start} is a picture neither at the base nor at HEAD: write the name of the picture meant in its place in each one's ${trailer}: line, or take it out, as where the branch added the picture and took it away again; where a commit is pushed and its message stays, mend all else this run says, then run npm run pictures -- ${last}, which reads the commits after ${last} alone`,
      );
    } else if (ids.size === 1) {
      wrong.push(
        `${start} HEAD draws it as the base does: take it out of that commit's ${trailer}: line, or, where a later commit draws it as it was, name it in that later commit's line too`,
      );
    } else {
      drawnBack.push(
        `${start} HEAD draws it as the base does: the last of them is taken to draw it as it was, so nothing is to be written; where it does not, take the picture out of each one's ${trailer}: line`,
      );
    }
  }
  if (wrong.length > 0 && parts.size > 0) {
    wrong.push(`these are HEAD's names: a commit before a part's ${renamedTrailer}: line writes its former one`);
  }
  return { wrong: wrong.join("; "), drawnBack: drawnBack.join("; ") };
}

export const drawn = ["dist", "fonts", "components"] as const;

// changed holds untracked paths too
export function uncommitted(changed: readonly string[]): string {
  const under = changed.filter((path) => drawn.some((dir) => path.startsWith(`${dir}/`))).toSorted();
  return under.length === 0
    ? ""
    : `${under.join(", ")} hold changes HEAD does not: commit them (the pictures are HEAD's), then run again`;
}

// what main changed since the branch began would be read as the branch's: the count is of the commits of the base's that
// HEAD does not hold
export function aheadOfHead(base: string, count: number): string {
  return count === 0
    ? ""
    : `${base} holds commits HEAD does not (${String(count)}), and the pictures they change would be told as this branch's: run git merge ${base}, then run again`;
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
): { readonly compared: readonly string[]; readonly changed: readonly string[] } | { readonly wrong: string } {
  for (const side of sides) {
    const want = examples[side] * widths;
    const taken = manifests.reduce((sum, one) => sum + one[side], 0);
    if (want === 0 || taken !== want) {
      return { wrong: `${side} took ${String(taken)} pictures, want ${String(want)}` };
    }
  }
  return {
    compared: manifests.flatMap((one) => one.compared).toSorted(),
    changed: [...new Set(manifests.flatMap((one) => one.changed))].toSorted(),
  };
}
