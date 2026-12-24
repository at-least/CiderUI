// npm run pictures [-- <base>] (decision 102): each side's dist/, fonts/ and components/ from its commit, drawn by
// the working tree's spec and harness
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { environment } from "../browser/harness/environment.ts";
import { readExamples, root } from "../browser/harness/parts.ts";
import { keepNewest, removeLeftBehind } from "../browser/harness/scratch.ts";
import { widths } from "../browser/harness/want.ts";
import {
  aheadOfHead,
  commitsIn,
  drawn,
  keptHolds,
  type Manifest,
  said,
  tally,
  uncommitted,
  verdict,
} from "../browser/pictures/verdict.ts";
import { outputOf } from "./programs.ts";
import { containerPathOf, git, image, openContainer, openHere, removeOlderRuns, runFolder } from "./pw.ts";
import { refuseWords } from "./words.ts";

function isManifest(value: unknown): value is Manifest {
  return (
    typeof value === "object" &&
    value !== null &&
    "compared" in value &&
    Array.isArray(value.compared) &&
    value.compared.every((one) => typeof one === "string") &&
    "changed" in value &&
    Array.isArray(value.changed) &&
    value.changed.every((one) => typeof one === "string") &&
    "base" in value &&
    typeof value.base === "number" &&
    "head" in value &&
    typeof value.head === "number"
  );
}

// kept under both trees' ids and readDrawnByHash, so a run after only messages were amended compares nothing again
interface Kept {
  readonly compared: readonly string[];
  readonly changed: readonly string[];
  readonly out: string;
}

function isKept(value: unknown): value is Kept {
  return (
    typeof value === "object" &&
    value !== null &&
    "compared" in value &&
    Array.isArray(value.compared) &&
    value.compared.every((one) => typeof one === "string") &&
    "changed" in value &&
    Array.isArray(value.changed) &&
    value.changed.every((one) => typeof one === "string") &&
    "out" in value &&
    typeof value.out === "string"
  );
}

// outside the trees' cache, which each run empties
const keptDir = join(root, "node_modules", ".cache", "ciderui-pictures-kept");
// one of an older pair of trees is compared again
const comparisonsKept = 20;

function readDrawnByHash(): string {
  const files = [
    "playwright.config.ts",
    ...["browser/pictures", "browser/harness"].flatMap((dir) =>
      readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(root, join(entry.parentPath, entry.name))),
    ),
  ].toSorted();
  const hash = createHash("sha256").update(image);
  for (const file of files) {
    hash.update(`\0${file}\0`).update(readFileSync(join(root, file)));
  }
  return hash.digest("hex").slice(0, 16);
}

async function takePictures(base: string, renames: ReadonlyMap<string, string>): Promise<Kept | undefined> {
  const kind = "ciderui-pictures";
  const folder = runFolder(kind, new Date());
  // under the checkout, which the container reads
  const cache = join(root, "node_modules", ".cache", "ciderui-pictures");
  removeLeftBehind(cache);
  // under its pid, which removeLeftBehind reads
  const trees = join(cache, folder.slice(kind.length + 1));
  const box = openContainer();
  const [out, inContainer] = [join(tmpdir(), folder), `${box.temporary}/${folder}`];
  // what a run copied out stays here, and what one that was killed had drawn, in the container
  removeOlderRuns(openHere(root), kind);
  removeOlderRuns(box, kind);
  const started = performance.now();
  const step = (what: string): void => {
    console.log(`pictures: ${((performance.now() - started) / 1000).toFixed(1)}s: ${what}`);
  };
  try {
    for (const [side, rev] of [
      ["base", base],
      ["head", "HEAD"],
    ] as const) {
      mkdirSync(join(trees, side), { recursive: true });
      const archive = join(trees, `${side}.tar`);
      git(["archive", "--output", archive, rev, ...drawn], "pictures");
      outputOf("pictures", "tar", ["-x", "-f", archive, "-C", join(trees, side)]);
    }
    const examples = { base: readExamples(join(trees, "base")).length, head: readExamples(join(trees, "head")).length };
    step(
      `${drawn.join(", ")} of both unpacked: drawing the base's ${String(examples.base)} examples and HEAD's ${String(examples.head)} at ${widths.join(", ")}px in ${box.name}`,
    );
    const args = ["browser/pictures/pictures.spec.ts", "--project=chromium"];
    const status = await box.playwright(args, `${inContainer}/run`, {
      [environment.pictures]: containerPathOf(trees),
      [environment.picturesOut]: inContainer,
      [environment.picturesRenamed]: JSON.stringify(Object.fromEntries(renames)),
    });
    if (status !== 0) {
      const uncopied = box.copyFrom(inContainer, out);
      console.error(
        `pictures: the run failed; its output ${uncopied === undefined ? `is ${out}` : `was not copied: ${uncopied}`}`,
      );
      return undefined;
    }
    step("drawn and compared");
    const uncopied = box.copyFrom(inContainer, out);
    if (uncopied !== undefined) {
      throw new Error(`pictures: the run's output was not copied: ${uncopied}`);
    }
    const read = readdirSync(join(out, "manifest")).map((file) => {
      const manifest: unknown = JSON.parse(readFileSync(join(out, "manifest", file), "utf8"));
      if (!isManifest(manifest)) {
        throw new Error(
          `pictures: ${join(out, "manifest", file)} is no manifest browser/pictures/pictures.spec.ts writes`,
        );
      }
      return manifest;
    });
    // the control: a run that compared nothing, or less than every example at every width, judges nothing
    const summed = tally(read, examples, widths.length);
    if ("wrong" in summed) {
      console.error(`pictures: ${summed.wrong}`);
      return undefined;
    }
    return { ...summed, out: join(out, "changed") };
  } finally {
    rmSync(trees, { recursive: true, force: true });
    const unremoved = box.remove(inContainer);
    if (unremoved !== undefined) {
      console.error(`pictures: ${inContainer} stays in the container: ${unremoved}`);
    }
  }
}

function changedFromHead(): string[] {
  return [
    git(["diff", "--name-only", "--no-renames", "-z", "HEAD"], "pictures"),
    git(["ls-files", "--others", "--exclude-standard", "-z"], "pictures"),
  ].flatMap((paths) => paths.split("\0").filter((path) => path !== ""));
}

async function main(base: string): Promise<number> {
  const ahead = Number(git(["rev-list", "--count", `HEAD..${base}`], "pictures"));
  const refused = [uncommitted(changedFromHead()), aheadOfHead(base, ahead)].filter((one) => one !== "").join("; ");
  if (refused !== "") {
    console.error(`pictures: ${refused}`);
    return 1;
  }
  // the commits compared, as base names a branch that moves on with each push
  const baseCommit = git(["rev-parse", "--short", base], "pictures");
  const headCommit = git(["rev-parse", "--short", "HEAD"], "pictures");
  const trees = `${git(["rev-parse", `${base}^{tree}`], "pictures")}-${git(["rev-parse", "HEAD^{tree}"], "pictures")}`;
  const commits = commitsIn(
    git(["log", "-z", "--reverse", "--topo-order", "--format=%h%n%B", `${base}..HEAD`], "pictures"),
  );
  console.log(
    `pictures: begins: ${base} (${baseCommit}) against HEAD (${headCommit}), ${String(commits.length)} commits from the one to the other`,
  );
  const renames = said(commits).parts;
  // the renames pair the pictures, so a run under other renames compares again
  const pairing = createHash("sha256")
    .update(JSON.stringify([...renames]))
    .digest("hex")
    .slice(0, 8);
  const keptPath = join(keptDir, `${trees}-${readDrawnByHash()}-${pairing}.json`);
  const before: unknown = existsSync(keptPath) ? JSON.parse(readFileSync(keptPath, "utf8")) : undefined;
  const kept = isKept(before) && keptHolds(before, existsSync(before.out)) ? before : undefined;
  let result = kept;
  if (result === undefined) {
    result = await takePictures(base, renames);
    if (result === undefined) {
      return 1;
    }
    mkdirSync(keptDir, { recursive: true });
    writeFileSync(keptPath, JSON.stringify(result));
    keepNewest(keptDir, comparisonsKept);
  }
  const changed = new Set(result.changed);
  console.log(
    `pictures: ${String(result.compared.length)} compared between ${base} (${baseCommit}) and HEAD (${headCommit}), ${String(changed.size)} changed${kept !== undefined ? " (kept from a run of the same trees)" : ""}`,
  );
  const { wrong, drawnBack } = verdict(changed, commits, new Set(result.compared));
  const read = `the messages of the ${String(commits.length)} commits from ${base} to HEAD`;
  if (drawnBack !== "") {
    console.log(`pictures: ${read}: ${drawnBack}`);
  }
  if (wrong !== "") {
    console.error(`pictures: ${read}: ${wrong}`);
  }
  if (changed.size > 0) {
    console.log(`pictures: before, after and diff of each changed picture are under ${result.out}`);
  }
  return wrong === "" ? 0 : 1;
}

if (import.meta.main) {
  try {
    refuseWords(process.argv.slice(3), "npm run pictures -- <base> with one commit, or with none for origin/main");
    process.exit(await main(process.argv[2] ?? "origin/main"));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
