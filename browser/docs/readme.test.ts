import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { test } from "node:test";
import { git } from "../../scripts/pw.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";

const read = (path: string): string => readFileSync(join(root, path), "utf8");

// the name SwiftPM knows the first package by that the file takes by an address: the address's last part
function nameIn(path: string): string {
  const url = read(path).match(/\.package\(url: "([^"]+)"/)?.[1];
  assert.ok(url !== undefined, `${path} holds no \`.package(url: "…"\``);
  return posix.basename(url, ".git");
}

test("README's own utilities build a site's classes on the kit's theme", (context) => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const entry = readme.split("```css\n")[1]?.split("```")[0];
  assert.ok(entry !== undefined, "README.md holds no css block");
  const site = scratchDirectory(context, "ciderui-readme-");
  const url = readme.match(/\.package\(url: "([^"]+)"/)?.[1];
  assert.ok(url !== undefined, 'README.md holds no `.package(url: "…"`');
  // SwiftPM names a checkout by its URL's last path component, case kept
  const checkout = posix.basename(url, ".git");
  const imported = entry.match(/@import "\.\/\.build\/checkouts\/([^/"]+)\//)?.[1];
  assert.equal(
    imported,
    checkout,
    `README.md's \`@import "./.build/checkouts/${imported ?? ""}/…"\` names another directory than SwiftPM's checkout of its \`.package(url: "${url}"\`: write the @import with .build/checkouts/${checkout}/`,
  );
  const kit = join(site, ".build", "checkouts", checkout);
  mkdirSync(kit, { recursive: true });
  mkdirSync(join(kit, "styles"));
  for (const sheet of ["utilities.css", "theme.css"]) {
    copyFileSync(join(root, "styles", sheet), join(kit, "styles", sheet));
  }
  symlinkSync(join(root, "node_modules"), join(site, "node_modules"));
  mkdirSync(join(site, "Sources"));
  writeFileSync(join(site, "Sources", "Page.swift"), `let note = Div(class: ["mt-[13px]", "text-secondary"])\n`);
  writeFileSync(join(site, "entry.css"), entry);
  const built = spawnSync(
    join(root, "node_modules", ".bin", "tailwindcss"),
    ["-i", join(site, "entry.css"), "-o", join(site, "own.css")],
    { cwd: site, encoding: "utf8" },
  );
  assert.equal(built.status, 0, built.stderr);
  const css = readFileSync(join(site, "own.css"), "utf8");
  assert.match(css, /\.mt-\\\[13px\\\]/, "the site's own utility");
  assert.match(css, /\.text-secondary/, "a set's utility color, from the kit's theme");
});

test("each package: a document shows a site, and each checkout's folder, is the last part of an address", () => {
  const kit = nameIn("README.md");
  const typedHTML = nameIn("Package.swift");
  const wrong = ["README.md", "DESIGN.md"].flatMap((path) => {
    const shown = [...read(path).matchAll(/package: "([^"]+)"|\.build\/checkouts\/([\w-]+(?:\.[\w-]+)*)/g)];
    assert.ok(
      shown.length > 0,
      `${path} shows no \`package: "…"\` and no .build/checkouts/ folder: take it off this test's list`,
    );
    return shown
      .filter(([, name, folder]) => ![kit, typedHTML].includes(name ?? folder ?? ""))
      .map(
        ([whole]) =>
          `${path}: ${whole}: SwiftPM knows no package by that name: write ${kit} for the kit, ${typedHTML} for TypedHTML`,
      );
  });
  assert.deepEqual(wrong, []);
});

test("Package.swift's name is the last part of the kit's address, the package: a site writes", () => {
  const name = read("Package.swift").match(/^let package = Package\(\n {2}name: "([^"]+)"/m)?.[1];
  assert.ok(
    name !== undefined,
    'Package.swift holds no `let package = Package(` with its `name: "…"` on the next line',
  );
  const known = nameIn("README.md");
  assert.equal(
    name,
    known,
    `Package.swift's \`name: "${name}"\` is not the name SwiftPM takes from the address in README.md, and a site that copies it into a \`package:\` is refused: write name: "${known}"`,
  );
});

const lacksTags =
  "this clone holds no version tag of HEAD's to read README's version against: run git fetch --tags (--unshallow too, in a shallow clone)";

test("README's package line names the newest tag, so a site copying it gets the kit as it is", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const named = readme.match(/at-least\/cider-ui\.git", from: "(\d+)\.(\d+)\.(\d+)"/);
  assert.ok(named !== null, 'README.md holds no `.package(url: "https://github.com/at-least/cider-ui.git", from: …)`');
  const tags = git(["tag", "--merged", "HEAD", "--list", "[0-9]*.[0-9]*.[0-9]*"], "readme");
  const version = (text: string): number[] => text.split(".").map(Number);
  const newer = (a: number[], b: number[]): boolean => {
    for (const [at, part] of a.entries()) {
      const other = b[at] ?? 0;
      if (part !== other) {
        return part > other;
      }
    }
    return false;
  };
  const readmeVersion = named.slice(1, 4).map(Number);
  const newest = tags
    .split("\n")
    .filter((tag) => tag !== "")
    .map(version)
    .reduce((best, tag) => (newer(tag, best) ? tag : best), [0, 0, 0]);
  assert.notDeepEqual(newest, [0, 0, 0], lacksTags);
  assert.ok(
    !newer(newest, readmeVersion),
    `README.md's \`from: "${readmeVersion.join(".")}"\` is older than the tag ${newest.join(".")}: write from: "${newest.join(".")}"`,
  );
});

test("each version README names is the one the repository takes", () => {
  const readme = read("README.md");
  const versions = [
    {
      inReadme: /with Swift ([\d.]+) and the standard library/,
      from: "Package.swift",
      at: /swift-tools-version: ([\d.]+)/,
    },
    { inReadme: /Tailwind ([\d.]+)'s CLI/, from: "package.json", at: /"tailwindcss": "([\d.]+)"/ },
    { inReadme: /Tailwind ([\d.]+)'s CLI/, from: "package.json", at: /"@tailwindcss\/cli": "([\d.]+)"/ },
    { inReadme: /\(([\d.]+) or later\) in the same look/, from: "zola/theme.toml", at: /^min_version = "([\d.]+)"$/m },
    { inReadme: /Node\.js (\d+) or later/, from: "one-gate.Dockerfile", at: /nodejs\.org\/dist\/v(\d+)\./ },
  ];
  for (const { inReadme, from, at } of versions) {
    const taken = read(from).match(at)?.[1];
    assert.ok(taken !== undefined, `${from} holds nothing ${String(at)} matches: mend the pattern of this test`);
    assert.equal(
      readme.match(inReadme)?.[1],
      taken,
      `README.md's version at ${String(inReadme)} is not ${from}'s: write ${taken}`,
    );
  }
});

// A site writes the kit's version of that step and TypedHTML's beside it, so both are of one manifest: that of the
// version's tag; before it is tagged, that of the commit that wrote the version here, as AGENTS.md's "Tagging a version"
// has it; and before that is committed, the tree's. The commit at a shallow clone's edge seems to have written every line.
function manifestOf(kit: string, checkout = root): { readonly from: string; readonly manifest: string } {
  const ask = (...args: readonly string[]): string => git(args, "readme", { checkout });
  const isTagged = ask("tag", "--list", kit) === kit;
  assert.ok(isTagged || ask("rev-parse", "--is-shallow-repository") === "false", lacksTags);
  const written = ask("log", "--reverse", "--format=%H", `-Scider-ui.git", from: "${kit}"`, "--", "README.md");
  const commit = isTagged ? kit : (written.split("\n")[0] ?? "");
  return commit === ""
    ? { from: "the tree's Package.swift", manifest: readFileSync(join(checkout, "Package.swift"), "utf8") }
    : { from: `Package.swift at ${commit}`, manifest: ask("show", `${commit}:Package.swift`) };
}

test("the manifest of a version is its tag's, before the tag that of the commit that wrote it in README, and a shallow clone that has no tag of it is refused", (context) => {
  const scratch = scratchDirectory(context, "ciderui-manifest-");
  const [origin, clone] = [join(scratch, "origin"), join(scratch, "clone")];
  mkdirSync(origin);
  const at =
    (checkout: string) =>
    (...args: readonly string[]): string =>
      git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout });
  const own = at(origin);
  own("init", "--quiet", "--initial-branch", "main");
  const commit = (manifest: string): void => {
    writeFileSync(join(origin, "README.md"), 'cider-ui.git", from: "0.2.0"\n');
    writeFileSync(join(origin, "Package.swift"), manifest);
    own("add", "--all");
    own("commit", "--quiet", "--message", manifest);
  };
  commit("the version's");
  commit("a later one");
  assert.equal(manifestOf("0.2.0", origin).manifest, "the version's");
  assert.deepEqual(manifestOf("0.3.0", origin), { from: "the tree's Package.swift", manifest: "a later one" });
  // a clone by a path is never shallow
  at(scratch)("clone", "--quiet", "--depth", "1", `file://${origin}`, clone);
  assert.throws(() => manifestOf("0.2.0", clone), { message: lacksTags });
  own("tag", "0.2.0", "HEAD~1");
  at(clone)("fetch", "--quiet", "--tags");
  assert.deepEqual(manifestOf("0.2.0", clone), { from: "Package.swift at 0.2.0", manifest: "the version's" });
});

test("README's step 1 pairs the kit's version with the TypedHTML that this version of the kit takes", () => {
  const step = read("README.md").match(
    /, from ([\d.]+), and TypedHTML's, .*typed-html\.git`, at ([\d.]+) or a later patch of it/,
  );
  const [kit, paired] = [step?.[1], step?.[2]];
  assert.ok(
    kit !== undefined && paired !== undefined,
    'README.md\'s step 1 of "From the old addresses" pairs no version of the kit with one of TypedHTML: mend the pattern of this test',
  );
  const { from, manifest } = manifestOf(kit);
  const taken = manifest.match(/typed-html\.git", \.upToNextMinor\(from: "([\d.]+)"\)/)?.[1];
  assert.ok(taken !== undefined, `${from} takes no TypedHTML .upToNextMinor: mend the pattern of this test`);
  assert.equal(
    paired,
    taken,
    `README.md's step 1 of "From the old addresses" pairs the kit's ${kit} with TypedHTML ${paired}, and ${from} takes ${taken}: write ${taken}`,
  );
});
