// npm run pictures [-- <base>] (decision 102): each side's dist/, fonts/ and components/ from its commit, drawn by
// the working tree's spec and harness
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { environment } from "../test/harness/environment.ts";
import { readExamples, root } from "../test/harness/parts.ts";
import { drawn, keptHolds, tally, uncommitted, verdict } from "../test/pictures/verdict.ts";
import type { Manifest } from "../test/pictures/verdict.ts";
import { widths } from "../test/harness/want.ts";
import { container, containerPathOf, git, image, openContainer } from "./pw.ts";

function untar(archive: string, dir: string): void {
  const result = spawnSync("tar", ["-x", "-f", archive, "-C", dir], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`pictures: tar -x -f ${archive} -C ${dir}: ${result.stderr}`);
  }
}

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

// kept under both trees' ids and readDrawnByHash, so a run after only HEAD's message was amended compares nothing again
interface Kept {
  readonly compared: number;
  readonly changed: readonly string[];
  readonly out: string;
}

function isKept(value: unknown): value is Kept {
  return (
    typeof value === "object" &&
    value !== null &&
    "compared" in value &&
    typeof value.compared === "number" &&
    "changed" in value &&
    Array.isArray(value.changed) &&
    value.changed.every((one) => typeof one === "string") &&
    "out" in value &&
    typeof value.out === "string"
  );
}

// outside the trees' cache, which each run empties
const keptDir = join(root, "node_modules", ".cache", "ciderui-pictures-kept");

function readDrawnByHash(): string {
  const files = [
    "playwright.config.ts",
    ...["test/pictures", "test/harness"].flatMap((dir) =>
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

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process is there, another user's
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

// the trees a run cut off before its cleanup left, each named for its run's pid: another run's, still going, stay
export function removeLeftBehind(cache: string): void {
  for (const entry of existsSync(cache) ? readdirSync(cache) : []) {
    const pid = Number(entry.split("-")[0]);
    if (!Number.isInteger(pid) || !isRunning(pid)) {
      rmSync(join(cache, entry), { recursive: true, force: true });
    }
  }
}

async function takePictures(base: string): Promise<Kept | undefined> {
  const stamp = new Date().toISOString().replaceAll(/[:.]/g, "-");
  // under the checkout, which the container reads
  const cache = join(root, "node_modules", ".cache", "ciderui-pictures");
  removeLeftBehind(cache);
  const trees = join(cache, `${String(process.pid)}-${stamp}`);
  const out = join(tmpdir(), `ciderui-pictures-${stamp}`);
  const inContainer = `/tmp/ciderui-pictures-${stamp}`;
  const box = openContainer();
  try {
    for (const [side, rev] of [
      ["base", base],
      ["head", "HEAD"],
    ] as const) {
      mkdirSync(join(trees, side), { recursive: true });
      const archive = join(trees, `${side}.tar`);
      git(["archive", "--output", archive, rev, ...drawn], "pictures");
      untar(archive, join(trees, side));
    }
    const examples = { base: readExamples(join(trees, "base")).length, head: readExamples(join(trees, "head")).length };
    const status = await box.playwright(["test/pictures/pictures.spec.ts", "--project=chromium"], {
      [environment.pictures]: containerPathOf(trees),
      [environment.picturesOut]: inContainer,
      [environment.runDir]: `${inContainer}/run`,
    });
    if (status !== 0) {
      const copied = box.copyFrom(inContainer, out) === undefined;
      console.error(`pictures: the run failed${copied ? `; its output is ${out}` : ", writing nothing"}`);
      return undefined;
    }
    const uncopied = box.copyFrom(inContainer, out);
    if (uncopied !== undefined) {
      throw new Error(`pictures: docker cp ${container}:${inContainer} ${out}: ${uncopied}`);
    }
    const read = readdirSync(join(out, "manifest")).map((file) => {
      const manifest: unknown = JSON.parse(readFileSync(join(out, "manifest", file), "utf8"));
      if (!isManifest(manifest)) {
        throw new Error(
          `pictures: ${join(out, "manifest", file)} is no manifest test/pictures/pictures.spec.ts writes`,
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
    box.remove(inContainer);
  }
}

function changedFromHead(): string[] {
  return [
    git(["diff", "--name-only", "--no-renames", "-z", "HEAD"], "pictures"),
    git(["ls-files", "--others", "--exclude-standard", "-z"], "pictures"),
  ].flatMap((paths) => paths.split("\0").filter((path) => path !== ""));
}

async function main(base: string): Promise<number> {
  const refused = uncommitted(changedFromHead());
  if (refused !== "") {
    console.error(`pictures: ${refused}`);
    return 1;
  }
  // the commits compared, as base names a branch that moves on with each push
  const baseCommit = git(["rev-parse", "--short", base], "pictures");
  const headCommit = git(["rev-parse", "--short", "HEAD"], "pictures");
  const trees = `${git(["rev-parse", `${base}^{tree}`], "pictures")}-${git(["rev-parse", "HEAD^{tree}"], "pictures")}`;
  const keptPath = join(keptDir, `${trees}-${readDrawnByHash()}.json`);
  const before: unknown = existsSync(keptPath) ? JSON.parse(readFileSync(keptPath, "utf8")) : undefined;
  const kept = isKept(before) && keptHolds(before, existsSync(before.out)) ? before : undefined;
  let result = kept;
  if (result === undefined) {
    result = await takePictures(base);
    if (result === undefined) {
      return 1;
    }
    mkdirSync(keptDir, { recursive: true });
    writeFileSync(keptPath, JSON.stringify(result));
  }
  const changed = new Set(result.changed);
  console.log(
    `pictures: ${String(result.compared)} compared between ${base} (${baseCommit}) and HEAD (${headCommit}), ${String(changed.size)} changed${kept !== undefined ? " (kept from a run of the same trees)" : ""}`,
  );
  const wrong = verdict(changed, git(["log", "-1", "--format=%B", "HEAD"], "pictures"));
  if (wrong !== "") {
    console.error(`pictures: HEAD's message: ${wrong}`);
  }
  if (changed.size > 0) {
    console.log(`pictures: before, after and diff of each changed picture are under ${result.out}`);
  }
  return wrong === "" ? 0 : 1;
}

if (import.meta.main) {
  try {
    process.exit(await main(process.argv[2] ?? "origin/main"));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
