// Content hashes, not times: a checkout or a mount keeps neither.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { withoutComments } from "./css.ts";
import { readParts, root, sets } from "./parts.ts";
import { readSweepEntries, readUtilities, sweepDir } from "./sheets.ts";

export interface Build {
  readonly output: string;
  readonly entry: { readonly text: string } | { readonly file: string };
}

// decision 34
function setEntry(set: string): string {
  const own = readParts().filter((part) => part.set === set);
  // the site set's type is apple.com's; the console's is console-page.css's
  const sheets = [...(set === "site" ? ["styles/type.css"] : []), ...own.map((part) => `${part.dir}/${part.name}.css`)];
  const classes = sheets.flatMap(readUtilities).join(" ");
  return [
    `@import "tailwindcss" source(none);`,
    `@source inline(${JSON.stringify(classes)});`,
    ...own.map((part) => `@source ${JSON.stringify(join(root, part.dir, "examples"))};`),
    ...["styles/fonts.css", "styles/index.css", ...sheets, `styles/${set}.css`].map(
      (sheet) => `@import ${JSON.stringify(join(root, sheet))};`,
    ),
    "",
  ].join("\n");
}

export function readBuilds(): Build[] {
  return [
    ...sets.map((set) => ({ output: `dist/${set}.css`, entry: { text: setEntry(set) } })),
    { output: "zola/static/ciderui-zola.css", entry: { file: "zola/css/ciderui-zola.css" } },
    ...Object.entries(readSweepEntries()).map(([name, text]) => ({
      output: relative(root, join(sweepDir, `${name}.css`)),
      entry: { text },
    })),
  ];
}

export const manifestPath = "node_modules/.cache/ciderui-dist.json";

// "entry" is a written entry's text with the root taken out, so it hashes alike in any checkout
export type Manifest = Readonly<
  Record<string, { readonly sheet: string; readonly sources: Readonly<Record<string, string>> }>
>;

const hash = (text: string | Buffer): string => createHash("sha256").update(text).digest("hex");

// in every tree that has Tailwind; its version stands for the stylesheets of its own that an @import reads
const tailwind = "node_modules/tailwindcss/package.json";

// a form this does not follow is refused, so no file Tailwind reads is left out of the hashes
function readBy(css: string, from: string, found: Set<string>): void {
  const read = withoutComments(css);
  const [unfollowed] = /@(?:reference|plugin|config)\b[^;{}]*/.exec(read) ?? [];
  if (unfollowed !== undefined) {
    throw new Error(
      `built.ts follows an @import and an @source alone: ${unfollowed.trim()} names a file whose change would leave the sheet taken for fresh: write it without, or have readBy (browser/harness/built.ts) follow it`,
    );
  }
  for (const [statement, path = ""] of read.matchAll(/@(?:import|source)\s+(?:"([^"]*)")?[^;]*;/g)) {
    if (/^@source\s+inline\(/.test(statement)) {
      continue;
    }
    if (path.startsWith("tailwindcss")) {
      found.add(tailwind);
      continue;
    }
    if (!path.startsWith("/") && !path.startsWith(".")) {
      throw new Error(
        `built.ts follows an @import or @source of a quoted path from / or ., or of tailwindcss: write ${statement} so`,
      );
    }
    const absolute = resolve(from, path);
    if (statSync(absolute).isDirectory()) {
      for (const file of readdirSync(absolute, { recursive: true, withFileTypes: true })) {
        if (file.isFile()) {
          found.add(relative(root, join(file.parentPath, file.name)));
        }
      }
    } else if (!found.has(relative(root, absolute))) {
      found.add(relative(root, absolute));
      readBy(readFileSync(absolute, "utf8"), dirname(absolute), found);
    }
  }
}

export function readSources(build: Build): Record<string, string> {
  const found = new Set<string>();
  const hashes: Record<string, string> = {};
  if ("text" in build.entry) {
    hashes["entry"] = hash(build.entry.text.replaceAll(root, ""));
    readBy(build.entry.text, root, found);
  } else {
    found.add(build.entry.file);
    readBy(readFileSync(join(root, build.entry.file), "utf8"), dirname(join(root, build.entry.file)), found);
  }
  for (const path of [...found].toSorted()) {
    hashes[path] = hash(readFileSync(join(root, path)));
  }
  return hashes;
}

function readSheetHash(output: string): string | undefined {
  const path = join(root, output);
  return existsSync(path) ? hash(readFileSync(path)) : undefined;
}

export function readBuiltHash(output: string): string {
  const digest = readSheetHash(output);
  if (digest === undefined) {
    throw new Error(`dist: ${output} was not written`);
  }
  return digest;
}

function readTreeManifest(): Manifest {
  return Object.fromEntries(
    readBuilds().map((build) => [
      build.output,
      { sheet: readSheetHash(build.output) ?? "", sources: readSources(build) },
    ]),
  );
}

export function stale(recorded: Manifest, now: Manifest): string[] {
  const mend = "run npm run dist";
  return Object.entries(now).flatMap(([output, { sheet, sources: nowSources }]) => {
    const was = recorded[output];
    if (was === undefined) {
      return [`${output} is not in ${manifestPath}: ${mend}`];
    }
    if (was.sheet !== sheet) {
      return [`${output} is not the sheet npm run dist built: ${mend}`];
    }
    for (const [path, digest] of Object.entries(nowSources)) {
      const before = was.sources[path];
      if (before === undefined) {
        return [`${output} was built before ${path} was among its sources: ${mend}`];
      }
      if (before !== digest) {
        return [`${output} was built from another ${path}: ${mend}`];
      }
    }
    const gone = Object.keys(was.sources).find((path) => nowSources[path] === undefined);
    return gone === undefined ? [] : [`${output} was built from ${gone}, which it no longer reads: ${mend}`];
  });
}

function isManifest(value: unknown): value is Manifest {
  const isHashes = (hashes: unknown): boolean =>
    typeof hashes === "object" &&
    hashes !== null &&
    Object.values(hashes).every((digest) => typeof digest === "string");
  return (
    typeof value === "object" &&
    value !== null &&
    Object.values(value).every(
      (one: unknown) =>
        typeof one === "object" &&
        one !== null &&
        "sheet" in one &&
        typeof one.sheet === "string" &&
        "sources" in one &&
        isHashes(one.sources),
    )
  );
}

export function refuseStale(): void {
  const path = join(root, manifestPath);
  if (!existsSync(path)) {
    throw new Error(`${manifestPath} is not written: run npm run dist, which builds the sheets a run reads`);
  }
  const recorded: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isManifest(recorded)) {
    throw new Error(`${manifestPath} is no manifest npm run dist writes: run npm run dist`);
  }
  const lines = stale(recorded, readTreeManifest());
  if (lines.length > 0) {
    throw new Error(`the built stylesheets are stale:\n${lines.join("\n")}`);
  }
}
