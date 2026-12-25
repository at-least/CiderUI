// npm run dist in a copy of the checkout: the paths it writes are the checkout's own
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { type Ended, endOf } from "../../scripts/programs.ts";
import { manifestPath, readBuilds } from "../harness/built.ts";
import { kitNamesPath } from "../harness/lint.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { sweepDir } from "../harness/sheets.ts";
import { slotTablePath } from "../harness/slots.ts";

interface Copy {
  readonly path: string;
  // what the stand-in for Tailwind builds a sheet as
  readonly builds: (output: string) => string;
  readonly dist: () => Ended;
}

// The copy holds what the run reads and writes, and in Tailwind's place a program that copies each sheet as the checkout
// has it built: what is tested is what the run does with the sheets, and Tailwind's own build of them is the gate's check
// dist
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
  mkdirSync(join(path, "node_modules", ".bin"), { recursive: true });
  for (const name of readdirSync(join(root, "node_modules")).filter((one) => !one.startsWith("."))) {
    symlinkSync(join(root, "node_modules", name), join(path, "node_modules", name));
  }
  const built = join(path, "built");
  mkdirSync(built);
  const builds = readBuilds().map(({ output }, i) => ({ output, from: join(built, `${String(i)}.css`) }));
  for (const { output, from } of builds) {
    // the sweeps' stand in node_modules, which a run of the browsers builds
    if (join(root, output).startsWith(sweepDir)) {
      writeFileSync(from, `/* ${output} */`);
    } else {
      copyFileSync(join(root, output), from);
    }
  }
  // called with -i <entry> -o <work>/<the build's number>.css --minify
  writeFileSync(
    join(path, "node_modules", ".bin", "tailwindcss"),
    `#!/bin/sh\nexec /bin/cp "${built}/\${4##*/}" "$4"\n`,
    { mode: 0o755 },
  );
  return {
    path,
    builds: (output) => builds.find((one) => one.output === output)?.from ?? `no build writes ${output}`,
    dist: () =>
      endOf("test", process.execPath, [join(path, "scripts", "dist.ts")], { env: { PATH: "" }, bound: 60_000 }),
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
  const { path, builds, dist } = copyOfTheCheckout(context);
  const first = dist();
  assert.equal(first.status, 0, first.stderr);
  const sheets = "dist/site.css, dist/console.css, zola/static/ciderui-zola.css and 5 of the sweeps'";
  assert.match(
    first.stdout,
    new RegExp(
      `^dist: building 8 sheets: ${sheets}\ndist: built from \\d+ files in [\\d.]+s; rewrote none, as each is`,
    ),
    "a run that changes nothing says what it did",
  );
  const before = writtenIn(path);
  const sheet = builds("dist/console.css");
  const css = readFileSync(sheet, "utf8");
  const bound = /--cui-set-[\w-]+:var\(--cui-c-[\w-]+\)/.exec(css)?.[0];
  assert.ok(bound !== undefined, "dist/console.css binds no --cui-set-* variable to a slot: plant the fault elsewhere");
  const [setVar = "", slot = ""] = bound.split(/:var\(|\)/);
  for (const [planted, refusal] of [
    [css.replaceAll(bound, ""), `no --cui-c-* slot is bound to ${setVar}, which `],
    [`${css}.x{${setVar}:red}`, `console.css: ${setVar} is bound to ${slot} and to red, which is no --cui-c-* slot: `],
    [
      `${css}.x{${setVar}:var(--cui-c-planted)}`,
      `console.css: ${setVar} is bound to two slots, ${slot} and --cui-c-planted: `,
    ],
  ] as const) {
    writeFileSync(sheet, planted);
    const refused = dist();
    assert.equal(refused.status, 1, `not refused: ${refusal}${refused.stdout}`);
    assert.ok(refused.stderr.startsWith(`dist: the sets' slots: ${refusal}`), refused.stderr);
    assert.deepEqual(writtenIn(path), before, refusal);
  }
});

test("a sheet that draws a cui- class of another spelling than the kit's is refused, whichever it is, and no file is changed", (context) => {
  const { path, builds, dist } = copyOfTheCheckout(context);
  assert.equal(dist().status, 0);
  const before = writtenIn(path);
  for (const output of readBuilds().map((build) => build.output)) {
    const sheet = builds(output);
    const css = readFileSync(sheet, "utf8");
    writeFileSync(sheet, String.raw`${css}.cui-badge-\[2px\]{color:red}`);
    const { status, stdout, stderr } = dist();
    assert.equal(status, 1, stdout);
    assert.ok(stderr.startsWith(String.raw`${output} draws .cui-badge-\[2px\] (write .cui-badge-2px): `), stderr);
    assert.deepEqual(writtenIn(path), before, output);
    writeFileSync(sheet, css);
  }
});

test("the manifest is written once every other file is, so a run that ends between them leaves the sheets stale", (context) => {
  const { path, builds, dist } = copyOfTheCheckout(context);
  assert.equal(dist().status, 0);
  const manifest = (): string => readFileSync(join(path, manifestPath), "utf8");
  const before = manifest();
  const sheet = builds("dist/site.css");
  writeFileSync(sheet, `${readFileSync(sheet, "utf8")}/* another */`);
  // a folder in the place of the last file before it, which no run can write
  rmSync(join(path, kitNamesPath));
  mkdirSync(join(path, kitNamesPath));
  const { status, stderr } = dist();
  assert.equal(status, 1, stderr);
  assert.match(stderr, /EISDIR/);
  assert.match(readFileSync(join(path, "dist/site.css"), "utf8"), /another/, "the run ended before it wrote a sheet");
  assert.equal(manifest(), before);
});
