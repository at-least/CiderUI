import assert from "node:assert/strict";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { installLocked } from "../../scripts/packages.ts";
import { readLines } from "../../scripts/pictures-lines.ts";
import {
  beginning,
  callerOf,
  container,
  containerPathOf,
  git,
  keepWhileTheCheckoutExists,
  openHere,
  playwrightArgs,
  readCheckout,
  runArguments,
  runRecord,
  statusOfRun,
} from "../../scripts/pw.ts";
import { appendRecord, safariRecord } from "../../scripts/records.ts";
import { readBuilds } from "../harness/built.ts";
import { kitNamesPath } from "../harness/lint.ts";
import { root } from "../harness/parts.ts";
import type { Report } from "../harness/report.ts";
import { isRunning, removeLeftBehind, scratchDirectory } from "../harness/scratch.ts";
import { sweepDir } from "../harness/sheets.ts";
import { slotTablePath } from "../harness/slots.ts";

// each check of one-gate.json's parts, with what it leaves unchanged
function checksOf(gate: unknown): { readonly name: unknown; readonly unchanged: readonly string[] }[] {
  const held = (from: unknown, key: string): unknown =>
    typeof from === "object" && from !== null ? Reflect.get(from, key) : undefined;
  const list = (from: unknown, key: string): unknown[] => {
    const value = held(from, key);
    return Array.isArray(value) ? value : [];
  };
  return list(gate, "parts")
    .flatMap((part) => list(part, "checks"))
    .map((check) => ({
      name: held(check, "check"),
      unchanged: list(check, "leaves-unchanged").filter((path) => typeof path === "string"),
    }));
}

// before any test reads the checkout
const indexAtStart = git(["write-tree"], "test");

test("a path of the checkout is the container's under its mount, and the container is the checkout's own", () => {
  assert.equal(containerPathOf(join(root, "browser", "look")), "/src/ciderui/browser/look");
  assert.match(container, /^ciderui-pw-[0-9a-f]{12}$/);
});

test("git's answer is its output trimmed, and a failure is refused naming who ran it and the command", () => {
  assert.equal(git(["rev-parse", "--show-toplevel"], "test"), root);
  assert.throws(
    () => git(["rev-parse", "--verify", "--quiet", "no-such-ref"], "pictures"),
    /^Error: pictures: git rev-parse --verify --quiet no-such-ref ended with status 1, saying nothing$/,
  );
});

const checkout = { head: "c0ffee", tree: "7ee", changed: false };

test("a record is a JSON line appended, its file's directory made, kept in this Mac's caches outside every checkout", (context) => {
  const record = join(scratchDirectory(context, "ciderui-record-"), "a", "b.jsonl");
  appendRecord(record, { n: 1 });
  appendRecord(record, { n: 2, text: "two\nlines" });
  assert.equal(readFileSync(record, "utf8"), '{"n":1}\n{"n":2,"text":"two\\nlines"}\n');
  assert.equal(safariRecord, join(homedir(), "Library", "Caches", "ciderui", "safari.jsonl"));
});

test("a pw container runs with --rm and the command that watches its checkout, so it goes once the checkout does", () => {
  const args = runArguments("/somewhere/checkout");
  assert.ok(args.includes("--rm"), `docker run's arguments have no --rm: ${args.join(" ")}`);
  assert.ok(args.includes("/somewhere/checkout:/src/ciderui:ro"), `the checkout is not mounted: ${args.join(" ")}`);
  assert.deepEqual(args.slice(-6), keepWhileTheCheckoutExists("/src/ciderui", 60));
});

test("the command that watches a checkout ends once the checkout's .git is gone", (context) => {
  const scratch = scratchDirectory(context, "ciderui-checkout-");
  const folder = join(scratch, "checkout");
  const programs = join(scratch, "programs");
  mkdirSync(folder);
  mkdirSync(programs);
  writeFileSync(join(folder, ".git"), "gitdir: elsewhere\n");
  // in sleep's place, so no time is counted: the checkout goes at the command's first wait, and a second, which it makes
  // only where it did not see that, ends it by a signal
  writeFileSync(
    join(programs, "sleep"),
    `#!/bin/sh
echo "slept $1"
if [ -e "${folder}/.git" ]; then rm -r "${folder}"; else kill "$PPID"; fi
`,
    { mode: 0o755 },
  );
  const [program, ...args] = keepWhileTheCheckoutExists(folder, 60);
  assert.ok(program !== undefined, "keepWhileTheCheckoutExists returned no program");
  const { status, signal, stdout } = spawnSync(program, args, {
    encoding: "utf8",
    env: { PATH: `${programs}:/usr/bin:/bin` },
  });
  assert.deepEqual({ status, signal, stdout }, { status: 0, signal: null, stdout: "slept 60\n" });
});

const startedAt = new Date("2026-01-02T03:04:05.000Z");

test("run.json names who runs the browsers, on which commit and since when, and how the run ended once it has", () => {
  const gate = { caller: "gate", args: [], firefox: false } as const;
  assert.deepEqual(runRecord(gate, { head: "c0ffee" }, startedAt), {
    caller: "gate",
    args: [],
    head: "c0ffee",
    firefox: false,
    started: "2026-01-02T03:04:05.000Z",
  });
  const narrow = { caller: "pw", args: ["browser/look"], firefox: true } as const;
  assert.deepEqual(runRecord(narrow, { ...checkout, changed: true }, startedAt, { status: 1, seconds: 2.5 }), {
    caller: "pw",
    args: ["browser/look"],
    head: "c0ffee",
    tree: "7ee",
    changed: true,
    firefox: true,
    started: "2026-01-02T03:04:05.000Z",
    status: 1,
    seconds: 2.5,
  });
});

test("a run's first line names its tests, whether Firefox is among its engines, its commit and its tree", () => {
  assert.equal(beginning({ args: [], firefox: true }, { head: "c0ffee" }), "every test, with Firefox, at c0ffee");
  assert.equal(
    beginning({ args: ["browser/axe", "-g", "a b"], firefox: false }, { ...checkout, changed: true }),
    "browser/axe -g 'a b', without Firefox, at c0ffee (tree 7ee, not HEAD's)",
  );
});

// npm run pw's run as in Playwright's image, a program of the test's in npx's place
function runWith(context: TestContext, npx: string): { readonly temporary: string; readonly run: ChildProcess } {
  const scratch = scratchDirectory(context, "ciderui-standin-");
  const [programs, temporary] = [join(scratch, "programs"), join(scratch, "temporary")];
  mkdirSync(programs);
  mkdirSync(temporary);
  writeFileSync(join(programs, "npx"), `#!/bin/sh\n${npx}\n`, { mode: 0o755 });
  const run = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { playwright } from ${JSON.stringify(pathToFileURL(join(root, "scripts", "pw.ts")).href)};
      const run = { caller: "pw", args: ["browser/none"], firefox: false, testSite: "none" };
      process.exit((await playwright(run, { head: "c0ffee" }, new Date())).status);`,
    ],
    {
      env: { CIDERUI_IN_IMAGE: "1", TMPDIR: temporary, PATH: `${programs}:/usr/bin:/bin` },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  // one that a failed assertion leaves would hold the test run open
  context.after(() => run.kill("SIGKILL"));
  return { temporary, run };
}

async function endOfRun(run: ChildProcess): Promise<{ readonly status: number | null; readonly printed: string }> {
  const printed: string[] = [];
  const keep = (chunk: Buffer): void => {
    printed.push(chunk.toString());
  };
  run.stdout?.on("data", keep);
  run.stderr?.on("data", keep);
  await once(run, "close");
  return { status: run.exitCode, printed: printed.join("") };
}

test("a run stopped by a signal ends its browsers, one in a session of its own too, and writes its end", async (context) => {
  // a browser in a session of its own, as Playwright starts one, then a run that writes its report when it is asked to end
  const { temporary, run } = runWith(
    context,
    `setsid -f sh -c 'echo $$ > "$CIDERUI_RUN_DIR/browser"; exec sleep 20'
while [ ! -s "$CIDERUI_RUN_DIR/browser" ]; do sleep 0.05; done
trap 'echo "{ \\"suites\\": [], \\"errors\\": [], \\"stats\\": { \\"duration\\": 1 } }" > "$CIDERUI_RUN_DIR/report.json"; exit 130' INT
echo ready
for i in $(seq 400); do sleep 0.05; done`,
  );
  const ended = endOfRun(run);
  await new Promise<void>((resolve) => {
    run.stdout?.on("data", (chunk: Buffer) => {
      if (chunk.toString().includes("ready")) {
        resolve();
      }
    });
    void ended.then(() => {
      resolve();
    });
  });
  run.kill("SIGTERM");
  const { status, printed } = await ended;
  assert.equal(status, 130, printed);
  assert.match(printed, /^pw: SIGTERM: ending the run\npw: SIGTERM: it ended$/m);
  const [folder = "no folder"] = readdirSync(temporary);
  const browser = Number(readFileSync(join(temporary, folder, "browser"), "utf8"));
  assert.equal(isRunning(browser), false, `the browser, pid ${String(browser)}, still runs`);
  assert.match(readFileSync(join(temporary, folder, "run.json"), "utf8"), /"status": 130/);
});

test("a run removes the folders of earlier ones but the newest ten, by when each started, and says how many", async (context) => {
  const { temporary, run } = runWith(context, "exit 1");
  // the newest have the lowest pids, and another kind's folder and one no run named stay
  const day = (n: number): string =>
    `ciderui-run-${String(900 - n)}-2026-12-${String(n).padStart(2, "0")}T00-00-00-000Z`;
  const planted = Array.from({ length: 12 }, (_, i) => day(i + 1));
  const others = ["ciderui-run-by-hand", "ciderui-pictures-7-2026-01-01T00-00-00-000Z"];
  for (const name of [...planted, ...others]) {
    mkdirSync(join(temporary, name));
    writeFileSync(join(temporary, name, "trace.zip"), "a trace");
  }
  const { printed } = await endOfRun(run);
  const [made = "no folder", ...rest] = readdirSync(temporary).filter(
    (name) => ![...planted, ...others].includes(name),
  );
  assert.deepEqual(rest, []);
  assert.deepEqual(readdirSync(temporary).toSorted(), [...planted.slice(2), ...others, made].toSorted());
  assert.match(printed, /^pw: removed 2 folders of earlier runs, .*\/ciderui-run-\*, all but the newest 10$/m);
});

const noReport = `{ "suites": [], "errors": [], "stats": { "duration": 1 } }`;

test("run.json is there while the run goes, with no end, and holds its end after", async (context) => {
  const { temporary, run } = runWith(
    context,
    `cp "$CIDERUI_RUN_DIR/run.json" "$CIDERUI_RUN_DIR/seen.json"; echo '${noReport}' > "$CIDERUI_RUN_DIR/report.json"`,
  );
  const { status, printed } = await endOfRun(run);
  assert.equal(status, 1, printed);
  const [folder = "no folder"] = readdirSync(temporary);
  const read = (file: string): unknown => JSON.parse(readFileSync(join(temporary, folder, file), "utf8"));
  const [seen, ended] = [read("seen.json"), read("run.json")];
  assert.match(JSON.stringify(seen), /^{"caller":"pw",.*"head":"c0ffee",.*"started":"[^"]+Z"}$/);
  assert.match(JSON.stringify(ended), /"started":"[^"]+Z","status":1,"seconds":[\d.]+}$/);
  assert.match(printed, new RegExp(`^pw: begins: browser/none, without Firefox, at c0ffee, in .*${folder}$`, "m"));
});

test("the checkout read is HEAD's commit, the working tree's own tree, and whether that is HEAD's", () => {
  const read = readCheckout("test");
  const dirty = git(["status", "--porcelain"], "test") !== "";
  assert.equal(read.head, git(["rev-parse", "HEAD"], "test"));
  assert.equal(read.tree === git(["rev-parse", "HEAD^{tree}"], "test"), !dirty);
  assert.match(read.tree, /^[0-9a-f]{40}$/);
  assert.equal(read.changed, dirty);
});

test("reading the checkout leaves git's index as it was, a change not staged by it", () => {
  readCheckout("test");
  assert.equal(
    git(["write-tree"], "test"),
    indexAtStart,
    "readCheckout staged the working tree in the checkout's own index",
  );
});

test("reading a checkout names the tree its commit will have and writes nothing into the repository's objects", (context) => {
  // a colon in its path, which git's list of object directories is split at
  const repository = join(scratchDirectory(context, "ciderui-tree-test-"), "a:b");
  mkdirSync(repository);
  const own = (...args: readonly string[]): string =>
    git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout: repository });
  own("init", "--quiet");
  writeFileSync(join(repository, "held"), "one");
  own("add", "--all");
  own("commit", "--quiet", "--message", "one");
  writeFileSync(join(repository, "held"), "two");
  writeFileSync(join(repository, "key"), "in no commit");
  const objects = (): string[] =>
    readdirSync(join(repository, ".git", "objects"), { recursive: true, encoding: "utf8" });
  const before = objects();
  const { tree, changed } = readCheckout("test", repository);
  assert.deepEqual(objects(), before, "readCheckout wrote into the repository's objects");
  assert.equal(changed, true);
  own("add", "--all");
  own("commit", "--quiet", "--message", "two");
  assert.equal(own("rev-parse", "HEAD^{tree}"), tree);
  assert.deepEqual(readCheckout("test", repository), { head: own("rev-parse", "HEAD"), tree, changed: false });
});

test("the commits a push to main would publish are read for their lines, and none that main holds", (context) => {
  const repository = scratchDirectory(context, "ciderui-lines-");
  const own = (...args: readonly string[]): string =>
    git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout: repository });
  const commit = (path: string, message: string): string => {
    mkdirSync(dirname(join(repository, path)), { recursive: true });
    writeFileSync(join(repository, path), message);
    own("add", "--all");
    own("commit", "--quiet", "--message", message);
    return own("rev-parse", "--short", "HEAD");
  };
  const refused = (): string[] =>
    [...readLines(repository).refused.matchAll(/^ {2}(\S+) "/gm)].map(([, id = ""]) => id);
  own("init", "--quiet", "--initial-branch", "main");
  commit("dist/site.css", "Published with no line");
  assert.throws(
    () => readLines(repository),
    /^Error: pictures: this clone has no origin\/main, .*: run git fetch origin$/,
  );
  own("update-ref", "refs/remotes/origin/main", "HEAD");
  assert.deepEqual(readLines(repository), { count: 0, refused: "" });
  const lacking = [
    "components/site/pill-button/pill-button.css",
    "components/site/pill-button/examples/default.html",
    "dist/site.css",
    "fonts/inter.woff2",
  ].map((path) => commit(path, `${path} drawn otherwise`));
  commit("components/site/pill-button/pill-button.css", "A line\n\nPictures-changed: none");
  for (const path of [
    "components/site/pill-button/pill-button.look.ts",
    "dist/console-confirm.js",
    "README.md",
    "styles/index.css",
  ]) {
    commit(path, "Nothing a picture is drawn from");
  }
  assert.deepEqual(refused(), lacking);
  // a merge that takes both sides as they are has nothing of its own, and one that writes another text has
  const side = (message: string): void => {
    own("checkout", "--quiet", "-b", "side", "HEAD~1");
    commit("dist/site.css", `The side's ${message}\n\nPictures-changed: none`);
    own("checkout", "--quiet", "main");
  };
  commit("README.md", "main goes on");
  side("one");
  own("merge", "--quiet", "--no-edit", "side");
  assert.deepEqual(refused(), lacking);
  own("branch", "--quiet", "-D", "side");
  commit("dist/site.css", "main's own\n\nPictures-changed: none");
  side("other");
  assert.throws(() => own("merge", "--quiet", "side"), /ended with status 1/);
  assert.deepEqual(refused(), lacking);
  assert.deepEqual([...lacking, commit("dist/site.css", "Both sides in one")], refused());
});

test("a scratch directory is removed when its test ends", () => {
  const endings: (() => void)[] = [];
  const dir = scratchDirectory(
    {
      after: (remove) => {
        endings.push(remove);
      },
    },
    "ciderui-scratch-",
  );
  writeFileSync(join(dir, "file"), "kept until the end");
  assert.equal(endings.length, 1);
  endings[0]?.();
  assert.equal(existsSync(dir), false);
});

test("no test makes a directory under the system's temporary one but through scratchDirectory, which removes it", () => {
  const read = globSync("{browser,reference}/**/*.ts", { cwd: root });
  assert.ok(read.includes("browser/scripts/scripts.test.ts"), "the glob reads no test file: point it at the tests");
  const own = read.filter(
    (file) => file !== "browser/harness/scratch.ts" && /\btmpdir\(/.test(readFileSync(join(root, file), "utf8")),
  );
  assert.deepEqual(own, [], "write scratchDirectory(context, prefix) (browser/harness/scratch.ts) in each");
});

test("npm run pw's --part=<name> is the part's look table alone, every other argument Playwright's unchanged", () => {
  assert.deepEqual(playwrightArgs(["browser/axe", "--project=chromium"]), ["browser/axe", "--project=chromium"]);
  assert.deepEqual(playwrightArgs([]), []);
  assert.deepEqual(playwrightArgs(["--part=pill-button", "--project=chromium"]), [
    "browser/look",
    "-g",
    String.raw`look\.spec\.ts (pill-button) `,
    "--project=chromium",
  ]);
  assert.deepEqual(playwrightArgs(["--grep-invert=dark", "--part=pill-button", "--part=list"]), [
    "browser/look",
    "-g",
    String.raw`look\.spec\.ts (pill-button|list) `,
    "--grep-invert=dark",
  ]);
  for (const own of ["browser/look", "browser/look/look.spec.ts"]) {
    assert.deepEqual(playwrightArgs(["--part=pill-button", own]), [
      "browser/look",
      "-g",
      String.raw`look\.spec\.ts (pill-button) `,
      own,
    ]);
  }
  assert.throws(() => playwrightArgs(["--part=bnt"]), /^Error: no part bnt: a part is a directory of/);
  assert.throws(
    () => playwrightArgs(["--part", "pill-button"]),
    /^Error: pw: --part names its part after an equals sign: write --part=<name>$/,
  );
  for (const [grep, ...rest] of [
    ["-g", "default"],
    ["--grep", "default"],
    ["--grep=default"],
    ["-g=default"],
    ["-gdefault"],
  ] as const) {
    assert.throws(() => playwrightArgs(["--part=pill-button", grep, ...rest]), {
      message: `pw: ${grep} beside --part=pill-button: --part writes the -g that selects a part's cases, and Playwright reads one: leave one out (a case alone is the rerun line its failure prints)`,
    });
  }
  for (const [args, word] of [
    [["browser/rules/outline.spec.ts", "--part=pill-button"], "browser/rules/outline.spec.ts"],
    [["--part=pill-button", "--project=chromium", "outline"], "outline"],
    [["--part=pill-button", "--headed", "browser/axe"], "browser/axe"],
    [["--part=pill-button", "-x", "axe"], "axe"],
    [["--part=pill-button", "--grep-invert", "dark"], "dark"],
    [["--part=pill-button", "browser/look/"], "browser/look/"],
    [["--part=pill-button", "look.spec.ts"], "look.spec.ts"],
  ] as const) {
    assert.throws(() => playwrightArgs(args), {
      message: `pw: ${word} beside --part=pill-button: --part runs browser/look by itself and no other test, and a word alone is read as a filter: where ${word} is a flag's value, write it after the flag's long name and an equals sign, --grep-invert=dark; where it is a filter that names browser/look, leave it out; where it is one of other tests, write two runs, npm run pw -- --part=pill-button and npm run pw -- ${word}`,
    });
  }
});

test("what a run no longer going left in a cache is removed, and a running one's kept, another user's too", (context) => {
  const cache = scratchDirectory(context, "ciderui-cache-");
  // no system has pid 99999999; pid 1 refuses the signal (EPERM)
  for (const entry of [
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
    String(process.pid),
    "1-2026-12-13T00-00-00-000Z",
    "99999999-2026-12-12T00-00-00-000Z",
    "99999999",
    "loose",
    "-no-pid",
    "0-no-pid",
  ]) {
    mkdirSync(join(cache, entry));
  }
  removeLeftBehind(cache);
  assert.deepEqual(readdirSync(cache).toSorted(), [
    "1-2026-12-13T00-00-00-000Z",
    String(process.pid),
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
  ]);
});

test("a run ends with Playwright's status, and with 1 where that is 0 and it left no report or one that is refused", () => {
  const report = (passed: number): Report => ({
    failures: [],
    errors: [],
    ranInNone: [],
    tally: { passed, failed: 0, skipped: 0, reasons: new Map(), files: new Map(), ms: 1 },
  });
  assert.equal(statusOfRun(0, report(1)), 0);
  assert.equal(statusOfRun(0, report(0)), 1);
  assert.equal(statusOfRun(0, undefined), 1);
  assert.equal(statusOfRun(130, report(1)), 130);
});

test("a run is the gate's where one-gate.json says so, by hand else, and any other caller is refused", () => {
  assert.equal(callerOf("gate"), "gate");
  assert.equal(callerOf(""), "pw");
  assert.equal(callerOf(undefined), "pw");
  assert.throws(() => callerOf("ci"), /^Error: CIDERUI_CALLER=ci is refused: /);
});

test("in Playwright's image a run's files are written, copied and removed in place, an error returned", (context) => {
  const folder = scratchDirectory(context, "ciderui-here-");
  const box = openHere(folder);
  const written = join(folder, "run", "run.json");
  assert.equal(box.place, "");
  assert.equal(box.write(written, "{}\n"), undefined);
  assert.equal(box.copyFrom(written, join(folder, "copy.json")), undefined);
  assert.equal(readFileSync(join(folder, "copy.json"), "utf8"), "{}\n");
  box.remove(join(folder, "run"));
  assert.match(box.copyFrom(written, join(folder, "copy.json")) ?? "copied", /^ENOENT/);
});

test("npm's packages are installed where node_modules is not what the lockfile pins, by npm's own word, and a failed install is tried again", (context) => {
  const folder = scratchDirectory(context, "ciderui-packages-");
  // a package's folder is all npm compares: nothing is fetched for one that is there
  const put = (name: string, version: string): void => {
    mkdirSync(join(folder, "node_modules", name), { recursive: true });
    writeFileSync(join(folder, "node_modules", name, "package.json"), JSON.stringify({ name, version }));
  };
  const pinned = { one: "1.0.0", two: "2.0.0" };
  const locked: Record<string, object> = { "": { dependencies: pinned } };
  for (const [name, version] of Object.entries(pinned)) {
    const resolved = `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`;
    locked[`node_modules/${name}`] = { version, resolved, integrity: "sha512-AA==" };
  }
  writeFileSync(join(folder, "package.json"), JSON.stringify({ dependencies: pinned }));
  writeFileSync(join(folder, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages: locked }));
  const printed = context.mock.method(console, "log", () => {});
  let installs = 0;
  const installed = (): string => {
    const before = installs;
    const said = installLocked(folder, () => {
      installs += 1;
      put("one", "1.0.0");
      put("two", "2.0.0");
    });
    assert.equal(said.endsWith("nothing installed"), installs === before, said);
    return installs === before ? "nothing installed" : String(printed.mock.calls.at(-1)?.arguments[0]);
  };
  const installing = (differs: string): string =>
    `packages: node_modules is not package-lock.json's: ${differs}: installing by npm ci`;
  assert.throws(
    () =>
      installLocked(folder, () => {
        throw new Error("npm ci failed");
      }),
    /^Error: npm ci failed$/,
  );
  assert.equal(installed(), installing("one 1.0.0 is missing, two 2.0.0 is missing"));
  assert.equal(installed(), "nothing installed");
  put("one", "1.2.0");
  assert.equal(installed(), installing("one 1.2.0 stands in the place of one 1.0.0"));
  rmSync(join(folder, "node_modules", "two"), { recursive: true });
  assert.equal(installed(), installing("two 2.0.0 is missing"));
  put("three", "3.0.0");
  assert.equal(installed(), installing("three 3.0.0 is in no lockfile"));
});

test("a script given a word it does not know refuses it, saying how it is called, before it does anything", () => {
  for (const [script, words, said] of [
    ["linux", ["aarch64"], "no word aarch64 is known: call scripts/linux.sh with none"],
    ["plugin", ["Shared"], "no target Shared of Tests/LintFixture holds a refusal: name one of Site Page Shop"],
    ["plugin", ["Page Shop"], "no target Page Shop of Tests/LintFixture holds a refusal"],
    ["plugin", ["Site", "Page"], "Page after Site: call scripts/plugin.sh with one target's name"],
    ["compile-fail", ["a", "b"], "b after a: call scripts/compile-fail.sh with one fixture's name"],
  ] as const) {
    // no program of a PATH but the shell's own: a script that went on would fail otherwise
    const ran = spawnSync("/bin/bash", [join(root, "scripts", `${script}.sh`), ...words], {
      encoding: "utf8",
      env: { PATH: "" },
    });
    assert.equal(ran.status, 2, `${script}: ${ran.stderr}`);
    assert.ok(ran.stderr.startsWith(`${script}: ${said}`), ran.stderr);
  }
  for (const [script, words, said] of [
    ["dist", ["site"], "no word site is known: call npm run dist with none, and it builds every sheet"],
    [
      "generate",
      ["icons"],
      "no word icons is known: call npm run generate with none, and it writes every generated file",
    ],
    [
      "packages",
      ["--force"],
      "no word --force is known: call node scripts/packages.ts with none, and it installs what package-lock.json pins",
    ],
    [
      "pictures",
      ["HEAD~1", "HEAD"],
      "no word HEAD is known: call npm run pictures -- <base> with one commit, or with none for origin/main",
    ],
  ] as const) {
    const ran = spawnSync(process.execPath, [join(root, "scripts", `${script}.ts`), ...words], {
      encoding: "utf8",
      env: { PATH: "" },
    });
    assert.deepEqual([ran.status, ran.stderr], [1, `${said}\n`], script);
  }
});

test("the gate's dist check holds every file of git's that npm run dist writes", () => {
  const gate: unknown = JSON.parse(readFileSync(join(root, "one-gate.json"), "utf8"));
  const held = checksOf(gate).find(({ name }) => name === "dist")?.unchanged ?? [];
  const written = [
    ...readBuilds()
      .map(({ output }) => output)
      .filter((output) => !join(root, output).startsWith(sweepDir)),
    slotTablePath,
    kitNamesPath,
  ];
  assert.ok(written.includes("dist/site.css"), `npm run dist writes no dist/site.css: ${written.join(" ")}`);
  assert.deepEqual(
    written.filter((path) => !held.some((place) => path === place || path.startsWith(`${place}/`))),
    [],
    'a stale one would pass the gate: add each to "leaves-unchanged" of the check dist in one-gate.json',
  );
});
