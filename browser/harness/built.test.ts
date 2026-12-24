import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { type TestContext, test } from "node:test";
import { type Manifest, readBuilds, readBuiltHash, readSources, refuseStale, stale } from "./built.ts";
import { readParts, root } from "./parts.ts";
import { scratchDirectory } from "./scratch.ts";
import { utilities } from "./sheets.ts";

const mend = "run npm run dist";

test("a sheet's sources are what Tailwind reads for it: its imports and theirs, and its @source directories' files", () => {
  const byOutput = new Map(readBuilds().map((build) => [build.output, Object.keys(readSources(build))]));
  const site = byOutput.get("dist/site.css") ?? [];
  for (const file of [
    "entry",
    "styles/index.css",
    "styles/tokens.css",
    "styles/base.css",
    "components/site/pill-button/pill-button.css",
  ]) {
    assert.ok(site.includes(file), `dist/site.css reads ${file}`);
  }
  assert.ok(site.includes("components/site/pill-button/examples/default.html"), JSON.stringify(site));
  assert.ok(!site.some((file) => file.startsWith("components/console/")), JSON.stringify(site));
  assert.deepEqual(byOutput.get("zola/static/ciderui-zola.css"), [
    "styles/type.css",
    "zola/css/ciderui-zola.css",
    "zola/css/directory.css",
    "zola/css/list.css",
  ]);
  const own = byOutput.get("node_modules/.cache/ciderui-sweeps/own.css") ?? [];
  assert.ok(own.includes("styles/utilities.css"), `own.css is built from ${own.join(", ")}`);
});

test("a built sheet is stale where its sheet or a source moved, a source came or went, or the manifest lacks it", () => {
  const recorded: Manifest = { "dist/site.css": { sheet: "s", sources: { entry: "e", "a.css": "1", "b.css": "2" } } };
  const now = (sheet: string, files: Record<string, string>): Manifest => ({
    "dist/site.css": { sheet, sources: files },
  });
  assert.deepEqual(stale(recorded, now("s", { entry: "e", "a.css": "1", "b.css": "2" })), []);
  assert.deepEqual(stale(recorded, now("t", { entry: "e", "a.css": "1", "b.css": "2" })), [
    `dist/site.css is not the sheet npm run dist built: ${mend}`,
  ]);
  assert.deepEqual(stale(recorded, now("s", { entry: "e", "a.css": "9", "b.css": "2" })), [
    `dist/site.css was built from another a.css: ${mend}`,
  ]);
  assert.deepEqual(stale(recorded, now("s", { entry: "f", "a.css": "1", "b.css": "2" })), [
    `dist/site.css was built from another entry: ${mend}`,
  ]);
  assert.deepEqual(stale(recorded, now("s", { entry: "e", "a.css": "1", "b.css": "2", "c.css": "3" })), [
    `dist/site.css was built before c.css was among its sources: ${mend}`,
  ]);
  assert.deepEqual(stale(recorded, now("s", { entry: "e", "a.css": "1" })), [
    `dist/site.css was built from b.css, which it no longer reads: ${mend}`,
  ]);
  assert.deepEqual(stale({}, now("s", {})), [`dist/site.css is not in node_modules/.cache/ciderui-dist.json: ${mend}`]);
});

function plantedTree(context: TestContext): string {
  const tree = scratchDirectory(context, "ciderui-built-");
  mkdirSync(join(tree, "parts", "a"), { recursive: true });
  writeFileSync(join(tree, "parts", "a", "a.html"), "<p>a</p>");
  writeFileSync(join(tree, "parts", "b.html"), "<p>b</p>");
  writeFileSync(join(tree, "inner.css"), `@import "./base.css";\n.inner {}`);
  writeFileSync(join(tree, "base.css"), `@import "./inner.css";\n.base {}`);
  writeFileSync(
    join(tree, "entry.css"),
    `@import "tailwindcss" source(none);\n@import "./inner.css";\n@source "./parts";`,
  );
  return tree;
}

const tailwind = "node_modules/tailwindcss/package.json";

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

test("a sheet's sources follow each @import and @source of a quoted path, once each, Tailwind's own its version and inline sources none", (context) => {
  const tree = plantedTree(context);
  const from = relative(root, tree);
  const entry = [
    `@import "tailwindcss" source(none);`,
    `@source inline("cui-x");`,
    `@import ${JSON.stringify(join(tree, "inner.css"))};`,
    `@source   ${JSON.stringify(join(tree, "parts"))};`,
  ].join("\n");
  assert.deepEqual(readSources({ output: "x.css", entry: { text: entry } }), {
    entry: sha256(entry),
    [join(from, "base.css")]: sha256(`@import "./inner.css";\n.base {}`),
    [join(from, "inner.css")]: sha256(`@import "./base.css";\n.inner {}`),
    [join(from, "parts", "a", "a.html")]: sha256("<p>a</p>"),
    [join(from, "parts", "b.html")]: sha256("<p>b</p>"),
    [tailwind]: sha256(readFileSync(join(root, tailwind), "utf8")),
  });
  const file = readSources({ output: "x.css", entry: { file: join(from, "entry.css") } });
  assert.deepEqual(Object.keys(file), [
    join(from, "base.css"),
    join(from, "entry.css"),
    join(from, "inner.css"),
    join(from, "parts", "a", "a.html"),
    join(from, "parts", "b.html"),
    tailwind,
  ]);
});

test("an @import, an @source and an @utility inside a comment are none, and a string's comment marks open none", (context) => {
  const tree = plantedTree(context);
  const from = relative(root, tree);
  writeFileSync(
    join(tree, "noted.css"),
    `/* @import "./gone.css"; @source "gone"; */\n@source inline("a/*b");\n@import "./inner.css"; /* c */`,
  );
  assert.deepEqual(
    Object.keys(readSources({ output: "x.css", entry: { file: join(from, "noted.css") } })),
    ["base.css", "inner.css", "noted.css"].map((file) => join(from, file)),
  );
  assert.deepEqual(utilities("/* @utility cui-old {} */\n@utility cui-h1 {}\n@utility cui-body-bold {}"), [
    "cui-h1",
    "cui-body-bold",
  ]);
});

test("a written entry's hash is its text with the root taken out, alike in any checkout", () => {
  const text = `@source inline("cui-x");\n/* ${root} */`;
  assert.equal(readSources({ output: "x.css", entry: { text } })["entry"], sha256(`@source inline("cui-x");\n/*  */`));
});

test("an @import of a path neither from / nor from . is refused, naming the statement", () => {
  assert.throws(
    () => readSources({ output: "x.css", entry: { text: `@import "inner.css" layer(base);` } }),
    /^Error: built\.ts follows an @import or @source of a quoted path from \/ or \., or of tailwindcss: write @import "inner\.css" layer\(base\); so$/,
  );
});

test("an at-rule that names a file and is not followed is refused, naming it, in an imported sheet too", (context) => {
  const tree = scratchDirectory(context, "ciderui-built-");
  for (const statement of [`@reference "./x.css"`, `@plugin "./x.js"`, `@config "./x.js"`]) {
    writeFileSync(join(tree, "inner.css"), `.a {}\n${statement};`);
    const message = `built.ts follows an @import and an @source alone: ${statement} names a file whose change would leave the sheet taken for fresh: write it without, or have readBy (browser/harness/built.ts) follow it`;
    const entry = { text: `@import ${JSON.stringify(join(tree, "inner.css"))};` };
    assert.throws(() => readSources({ output: "x.css", entry }), { message });
    assert.throws(() => readSources({ output: "x.css", entry: { text: `${statement} { a: b }` } }), { message });
  }
});

function setEntry(output: string): { readonly lines: string[]; readonly inline: string[] } {
  const build = readBuilds().find((one) => one.output === output);
  if (build === undefined || !("text" in build.entry)) {
    throw new Error(`${output} is not built from a written entry`);
  }
  const lines = build.entry.text.split("\n");
  return { lines, inline: /^@source inline\("([^"]*)"\);$/.exec(lines[1] ?? "")?.[1]?.split(" ") ?? [] };
}

test("a set's sheet is built from Tailwind's base, every class of its type and of its parts' @utility rules, and its parts' examples", () => {
  const console = setEntry("dist/console.css");
  assert.equal(console.lines[0], `@import "tailwindcss" source(none);`);
  for (const name of ["cui-console-h1", "cui-console-h1-plus-emph"]) {
    assert.ok(console.inline.includes(name), `dist/console.css builds no ${name}`);
  }
  assert.ok(!console.inline.includes("cui-headline"), "dist/console.css builds the site set's type");
  assert.ok(
    console.lines.includes(`@source ${JSON.stringify(join(root, "components/console/console-page/examples"))};`),
    "dist/console.css reads no example of console-page",
  );
  const sheets = readParts()
    .filter((part) => part.set === "console")
    .map((part) => `${part.dir}/${part.name}.css`);
  assert.deepEqual(
    console.lines.filter((line) => line.startsWith('@import "/')),
    ["styles/fonts.css", "styles/index.css", ...sheets, "styles/console.css"].map(
      (sheet) => `@import ${JSON.stringify(join(root, sheet))};`,
    ),
    "dist/console.css imports the base, its parts by name, then its slots",
  );
  const site = setEntry("dist/site.css");
  assert.ok(site.inline.includes("cui-headline"), "dist/site.css builds no type class");
  assert.ok(
    site.lines.includes(`@import ${JSON.stringify(join(root, "styles", "type.css"))};`),
    "dist/site.css imports no type.css",
  );
  assert.ok(!site.inline.includes("cui-console-h1"), "dist/site.css builds another set's class");
});

test("a sheet just built reads as its hash, and one not written is refused", () => {
  assert.equal(readBuiltHash("dist/site.css"), sha256(readFileSync(join(root, "dist", "site.css"), "utf8")));
  assert.throws(() => readBuiltHash("dist/none.css"), /^Error: dist: dist\/none\.css was not written$/);
});

test("the sheets npm run dist built from this tree are not refused as stale", () => {
  assert.doesNotThrow(refuseStale, "the gate's dist step runs before the unit tests: run npm run dist");
});
