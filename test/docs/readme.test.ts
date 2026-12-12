// README.md's own utilities, as a site does it: its css block as the entry at a package's root, the kit where SwiftPM
// checks it out, Tailwind installed at that root, and a class the site's sources write in the sheet built.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";

test("README's own utilities build a site's classes on the kit's theme", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const entry = readme.split("```css\n")[1]?.split("```")[0];
  assert.ok(entry !== undefined, "README.md holds no css block");
  const site = mkdtempSync(join(tmpdir(), "ciderui-readme-"));
  try {
    const kit = join(site, ".build", "checkouts", "ciderui");
    mkdirSync(kit, { recursive: true });
    for (const sheet of ["utilities.css", "theme.css"]) {
      copyFileSync(join(root, sheet), join(kit, sheet));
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
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test("README's package line names the newest tag, so a site copying it gets the kit as it is", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const named = readme.match(/CiderUI\.git", from: "(\d+)\.(\d+)\.(\d+)"/);
  assert.ok(named !== null, 'README.md holds no `.package(url: "https://github.com/newlix/CiderUI.git", from: …)`');
  const tags = spawnSync("git", ["tag", "--merged", "HEAD", "--list", "[0-9]*.[0-9]*.[0-9]*"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(tags.status, 0, tags.stderr);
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
  const newest = tags.stdout
    .trim()
    .split("\n")
    .filter((tag) => tag !== "")
    .map(version)
    .reduce((best, tag) => (newer(tag, best) ? tag : best), [0, 0, 0]);
  assert.ok(
    !newer(newest, readmeVersion),
    `README.md's \`from: "${readmeVersion.join(".")}"\` is older than the tag ${newest.join(".")}: write from: "${newest.join(".")}"`,
  );
});
