// npm run dist (decisions 34, 104, 106)
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { manifestPath, readBuilds, readBuiltHash, readSources } from "../browser/harness/built.ts";
import { drawnNames, kitNames, kitNamesPath, kitNamesSwift, readKitSources } from "../browser/harness/lint.ts";
import { root, sets } from "../browser/harness/parts.ts";
import { sweepDir } from "../browser/harness/sheets.ts";
import { slotTablePath, slotTableSwift, slotUtilities, themeColors } from "../browser/harness/slots.ts";
import { outputOf } from "./programs.ts";
import { refuseWords } from "./words.ts";

// run in `empty`, a folder holding nothing, outside the repository: Tailwind's CLI scans the folder it runs in for class
// names where an entry does not import tailwindcss with source(none), as the Zola theme's sheet imports none, and in
// the repository's root it opened every file of the tree, which one-gate reads counts as the browsers step's reads; in
// a folder inside the repository it still read the .gitignore above it
function tailwind(input: string, output: string, empty: string): void {
  outputOf("dist", join(root, "node_modules", ".bin", "tailwindcss"), ["-i", input, "-o", output, "--minify"], {
    cwd: empty,
    // ms: every sheet together takes about a second
    bound: 60_000,
    toInstall: "run npm ci",
  });
}

const read = (path: string): string => (existsSync(path) ? readFileSync(path, "utf8") : "");

function slotTable(themeCSS: string, setSheets: readonly { readonly name: string; readonly css: string }[]): string {
  const { utilities, refusals } = slotUtilities(themeColors(themeCSS), ...setSheets);
  if (refusals.length > 0) {
    throw new Error(`dist: the sets' slots: ${refusals.join("; ")}`);
  }
  return slotTableSwift(utilities);
}

// Every sheet is built to a temporary file and CiderLint's two tables (the slots', the kit's names) are made from them
// before any file is written, so a run that is refused leaves the last one's files and its manifest whole; the manifest is
// written last, as it says that the sheets are up to date. The entries sit under node_modules, where their
// @import "tailwindcss" resolves; the two tables are each written only where they changed, so CiderLint's sources are not
// touched by a run that changed nothing
export function runDist(): void {
  const started = performance.now();
  const builds = readBuilds();
  // the sweeps' sheets are read by the browsers alone, so they are counted and not named
  const kept = builds.map(({ output }) => output).filter((output) => !join(root, output).startsWith(sweepDir));
  console.log(
    `dist: building ${String(builds.length)} sheets: ${kept.join(", ")} and ${String(builds.length - kept.length)} of the sweeps'`,
  );
  const cache = join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  mkdirSync(sweepDir, { recursive: true });
  const work = mkdtempSync(join(cache, "ciderui-dist-"));
  const empty = mkdtempSync(join(tmpdir(), "ciderui-tailwind-"));
  try {
    const built = builds.map((build, i) => {
      // hashed before Tailwind reads them, so a file changed during the build is stale after it
      const sources = readSources(build);
      let input = join(work, `${String(i)}.entry.css`);
      if ("text" in build.entry) {
        writeFileSync(input, build.entry.text);
      } else {
        input = join(root, build.entry.file);
      }
      const from = join(work, `${String(i)}.css`);
      tailwind(input, from, empty);
      const css = readFileSync(from, "utf8");
      return { build, from, sources, css, drawn: drawnNames(css, build.output) };
    });
    const setSheets = sets.map((set) => {
      const sheet = built.find(({ build }) => build.output === `dist/${set}.css`);
      if (sheet === undefined) {
        throw new Error(`dist: no build writes dist/${set}.css (browser/harness/built.ts's builds)`);
      }
      return { name: `${set}.css`, css: sheet.css, drawn: sheet.drawn };
    });
    const table = slotTable(readFileSync(join(root, "styles", "theme.css"), "utf8"), setSheets);
    const names = kitNamesSwift(
      kitNames(
        setSheets.flatMap(({ drawn }) => drawn),
        readKitSources(),
      ),
    );
    const changed: string[] = [];
    for (const { build, from, css } of built) {
      const to = join(root, build.output);
      if (!to.startsWith(sweepDir) && css !== read(to)) {
        changed.push(build.output);
      }
      mkdirSync(dirname(to), { recursive: true });
      renameSync(from, to);
    }
    for (const [path, text] of [
      [slotTablePath, table],
      [kitNamesPath, names],
    ] as const) {
      if (text !== read(join(root, path))) {
        writeFileSync(join(root, path), text);
        changed.push(path);
      }
    }
    const manifest = Object.fromEntries(
      built.map(({ build, sources }) => [build.output, { sheet: readBuiltHash(build.output), sources }]),
    );
    writeFileSync(join(root, manifestPath), `${JSON.stringify(manifest, null, 1)}\n`);
    const sources = new Set(built.flatMap((one) => Object.keys(one.sources)));
    console.log(
      `dist: built from ${String(sources.size)} files in ${((performance.now() - started) / 1000).toFixed(1)}s; rewrote ${changed.length === 0 ? "none, as each is as it was" : changed.join(", ")}`,
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
    rmSync(empty, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    refuseWords(process.argv.slice(2), "npm run dist with none, and it builds every sheet");
    runDist();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
