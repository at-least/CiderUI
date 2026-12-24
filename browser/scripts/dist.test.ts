// npm run dist whole, in a copy of the checkout: the paths it writes are the checkout's own
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { manifestPath, readBuilds } from "../harness/built.ts";
import { kitNamesPath } from "../harness/lint.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { slotTablePath } from "../harness/slots.ts";

interface Copy {
  readonly path: string;
  readonly dist: () => { readonly status: number | null; readonly stdout: string; readonly stderr: string };
}

function copyOfTheCheckout(context: TestContext): Copy {
  const path = scratchDirectory(context, "ciderui-dist-test-");
  for (const read of [
    "browser",
    "components",
    "dist",
    "reference",
    "scripts",
    "Sources",
    "styles",
    "zola",
    "package.json",
  ]) {
    cpSync(join(root, read), join(path, read), { recursive: true, verbatimSymlinks: true });
  }
  // the packages are the checkout's, and the cache beside them the copy's own
  mkdirSync(join(path, "node_modules"));
  for (const name of readdirSync(join(root, "node_modules")).filter((one) => one !== ".cache")) {
    symlinkSync(join(root, "node_modules", name), join(path, "node_modules", name));
  }
  return {
    path,
    dist: () =>
      spawnSync(process.execPath, [join(path, "scripts", "dist.ts")], {
        encoding: "utf8",
        env: { PATH: dirname(process.execPath) },
      }),
  };
}

// every file npm run dist writes, by its hash
function writtenIn(copy: string): Record<string, string> {
  const outputs = [...readBuilds().map(({ output }) => output), slotTablePath, kitNamesPath, manifestPath];
  return Object.fromEntries(
    outputs.map((path) => [
      path,
      createHash("sha256")
        .update(readFileSync(join(copy, path)))
        .digest("hex"),
    ]),
  );
}

test("a run says what it builds and what it wrote, and one whose slots are refused changes no file, the manifest that calls the sheets fresh among them", (context) => {
  const { path, dist } = copyOfTheCheckout(context);
  const first = dist();
  assert.equal(first.status, 0, first.stderr);
  const again = dist();
  const sheets = "dist/site.css, dist/console.css, zola/static/ciderui-zola.css and 5 of the sweeps'";
  assert.match(
    again.stdout,
    new RegExp(
      `^dist: building 8 sheets: ${sheets}\ndist: built from \\d+ files in [\\d.]+s; rewrote none, as each is`,
    ),
    "a run that changes nothing says what it did",
  );
  const before = writtenIn(path);
  const sheet = join(path, "styles", "console.css");
  const css = readFileSync(sheet, "utf8");
  const bound = /--cui-set-[\w-]+:\s*var\(--cui-c-[\w-]+\);/.exec(css)?.[0];
  assert.ok(
    bound !== undefined,
    "styles/console.css binds no --cui-set-* variable to a slot: plant the fault elsewhere",
  );
  writeFileSync(sheet, css.replace(bound, ""));
  const refused = dist();
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stderr, /^dist: the sets' slots: no --cui-c-\* slot is bound to --cui-set-[\w-]+, which /);
  assert.deepEqual(writtenIn(path), before);
});
