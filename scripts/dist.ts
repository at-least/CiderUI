// npm run dist (decisions 34, 104, 106)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { manifestPath, readBuilds, readBuiltHash, readSources } from "../browser/harness/built.ts";
import { kitNames, kitNamesPath, kitNamesSwift, readKitSources } from "../browser/harness/lint.ts";
import { root, sets } from "../browser/harness/parts.ts";
import { sweepDir } from "../browser/harness/sheets.ts";
import { slotBindings, slotTablePath, slotTableSwift, slotUtilities, themeColors } from "../browser/harness/slots.ts";
import { refuseWords } from "./words.ts";

// run in `empty`, a folder holding nothing, outside the repository: Tailwind's CLI scans the folder it runs in for class
// names where an entry does not import tailwindcss with source(none), as the Zola theme's sheet imports none, and in
// the repository's root it opened every file of the tree, which one-gate reads counts as the browsers step's reads; in
// a folder inside the repository it still read the .gitignore above it
function tailwind(input: string, output: string, empty: string): void {
  const result = spawnSync(join(root, "node_modules", ".bin", "tailwindcss"), ["-i", input, "-o", output, "--minify"], {
    cwd: empty,
    encoding: "utf8",
  });
  if (result.error !== undefined || result.status !== 0) {
    throw new Error(`tailwindcss -i ${input}: ${result.error?.message ?? result.stderr}`);
  }
}

const read = (path: string): string => (existsSync(path) ? readFileSync(path, "utf8") : "");

function slotTable(themeCSS: string, setSheets: readonly { readonly name: string; readonly css: string }[]): string {
  const { utilities, refusals } = slotUtilities(
    themeColors(themeCSS),
    ...setSheets.map(({ name, css }) => slotBindings(css, name)),
  );
  if (refusals.length > 0) {
    throw new Error(`dist: the sets' slots: ${refusals.join("; ")}`);
  }
  return slotTableSwift(utilities);
}

// a sheet is built to a temporary file first, so a failed build leaves the last one whole; the entries sit under
// node_modules, where their @import "tailwindcss" resolves; CiderLint's two tables (the slots', the kit's names) are each
// written only where they changed, so CiderLint's sources are not touched by a run that changed nothing
export function runDist(): void {
  const cache = join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  mkdirSync(sweepDir, { recursive: true });
  const work = mkdtempSync(join(cache, "ciderui-dist-"));
  const empty = mkdtempSync(join(tmpdir(), "ciderui-tailwind-"));
  try {
    const built = readBuilds().map((build, i) => {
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
      return { build, from, sources, css: readFileSync(from, "utf8") };
    });
    const changed: string[] = [];
    for (const { build, from, css } of built) {
      const to = join(root, build.output);
      if (!to.startsWith(sweepDir) && css !== read(to)) {
        changed.push(build.output);
      }
      mkdirSync(dirname(to), { recursive: true });
      renameSync(from, to);
    }
    const manifest = Object.fromEntries(
      built.map(({ build, sources }) => [build.output, { sheet: readBuiltHash(build.output), sources }]),
    );
    writeFileSync(join(root, manifestPath), `${JSON.stringify(manifest, null, 1)}\n`);
    const setSheets = sets.map((set) => {
      const sheet = built.find(({ build }) => build.output === `dist/${set}.css`);
      if (sheet === undefined) {
        throw new Error(`dist: no build writes dist/${set}.css (browser/harness/built.ts's builds)`);
      }
      return { name: `${set}.css`, css: sheet.css };
    });
    const table = slotTable(readFileSync(join(root, "styles", "theme.css"), "utf8"), setSheets);
    if (table !== read(join(root, slotTablePath))) {
      writeFileSync(join(root, slotTablePath), table);
      changed.push(slotTablePath);
    }
    const names = kitNamesSwift(
      kitNames(
        setSheets.map(({ css }) => css),
        readKitSources(),
      ),
    );
    if (names !== read(join(root, kitNamesPath))) {
      writeFileSync(join(root, kitNamesPath), names);
      changed.push(kitNamesPath);
    }
    for (const path of changed) {
      console.log(`dist: rewrote ${path}`);
    }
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
