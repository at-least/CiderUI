import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  existsSync,
  globSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";
import { removeLeftBehind, scratchDirectory } from "../harness/scratch.ts";
import { busyOn, gateLine, machineLine, passedOn, runGate, steps } from "../../scripts/gate.ts";
import { container, containerPathOf, git, playwrightArgs, readCheckout, runRecord } from "../../scripts/pw.ts";
import { appendRecord, gateRecord, safariRecord } from "../../scripts/records.ts";

// before any test reads the checkout
const indexAtStart = git(["write-tree"], "test");

test("the gate runs tsc, eslint, prettier, dist, the unit tests and the audit in that order, a failure of the first four stopping it, then the Swift kit's gate beside the browsers (decision 106)", () => {
  assert.deepEqual(
    steps.map((step) => [step.name, step.command.join(" "), step.runs]),
    [
      ["tsc", "npx tsc -p .", "stops"],
      ["eslint", "npx eslint --max-warnings=0 .", "stops"],
      ["prettier", "npx prettier --check .", "stops"],
      ["dist", "node scripts/dist.ts", "stops"],
      ["unit", "node --test test/**/*.test.ts reference/**/*.test.ts", "before"],
      ["audit", "npm audit", "before"],
      ["swift", "swift/scripts/gate.sh", "beside"],
    ],
  );
});

test("the gate's dist step fails where the build rewrote a committed file, naming npm run generate", () => {
  const dist = steps.find((step) => step.name === "dist");
  assert.ok(dist?.passes !== undefined, "scripts/gate.ts's dist step has no passes: a stale dist/ would pass");
  assert.equal(dist.passes(""), true);
  assert.equal(dist.passes("dist: rewrote dist/site.css\n"), false);
  assert.match(dist.mend, /npm run generate/);
});

test("the gate prints the Swift kit's own steps' seconds from its GATE PASS line, and nothing where the line is not there", () => {
  const swift = steps.find((step) => step.name === "swift");
  assert.ok(swift?.times !== undefined, "scripts/gate.ts's swift step has no times: its own steps go unprinted");
  assert.equal(
    swift.times("linux: steps x86_64 9.0s\nGATE PASS in 60.0s: format 1.0s, build 2.0s (x86_64 9.0s)\n"),
    "format 1.0s, build 2.0s (x86_64 9.0s)",
  );
  assert.equal(swift.times("swift gate: 400 tests passed on the host\n"), undefined);
});

test("the gate's first line names what else on the machine builds or runs browsers, the load and the free disk", () => {
  assert.deepEqual(
    busyOn([
      "101 node scripts/gate.ts",
      "102 docker exec ciderui-pw-1 npx playwright test",
      "103 docker exec ciderui-pw-2 npx playwright test --project=chromium",
      "104 /Library/Developer/Toolchains/swift.xctoolchain/usr/bin/swift-frontend -frontend -c",
      "105 /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild test",
      "106 vim swift/scripts/gate.sh",
    ]),
    ["1 other gate", "2 Playwright runs", "1 Swift compiler", "1 xcodebuild"],
  );
  assert.equal(
    machineLine({ load: 3.14, cpus: 15, freeGB: 1800, busy: [] }),
    "gate: on this machine: load 3.1 over 15 CPUs, 1800 GB free on the checkout's disk, nothing else building",
  );
  assert.equal(
    machineLine({ load: 20, cpus: 15, freeGB: 2, busy: ["1 other gate"] }),
    "gate: on this machine: load 20.0 over 15 CPUs, 2 GB free on the checkout's disk, running already: 1 other gate",
  );
});

test("a path of the checkout is the container's under its mount, and the container is the checkout's own", () => {
  assert.equal(containerPathOf(join(root, "test", "look")), "/src/ciderui/test/look");
  assert.match(container, /^ciderui-pw-[0-9a-f]{12}$/);
});

test("git's answer is its output trimmed, and a failure is refused naming who ran it and the command", () => {
  assert.equal(git(["rev-parse", "--show-toplevel"], "test"), root);
  assert.throws(
    () => git(["rev-parse", "--verify", "--quiet", "no-such-ref"], "pictures"),
    /^Error: pictures: git rev-parse --verify --quiet no-such-ref: /,
  );
});

const checkout = { head: "c0ffee", tree: "7ee", changed: false };

test("a gate run's line holds its commit, tree, each step's seconds and the browsers' output; a failed one every failed step and where their output is kept", () => {
  const steps = [
    ["tsc", 4.2],
    ["unit", 31],
  ] as const;
  const passed = { started: "2026-01-02T03:04:05.000Z", checkout, steps, seconds: 600.5, outputs: undefined };
  assert.deepEqual(gateLine({ ...passed, steps: [...steps, ["pw", 565.3]], failed: [], pwOutput: "box:/tmp/run" }), {
    started: "2026-01-02T03:04:05.000Z",
    head: "c0ffee",
    tree: "7ee",
    changed: false,
    status: "passed",
    seconds: 600.5,
    steps: { tsc: 4.2, unit: 31, pw: 565.3 },
    pw: "box:/tmp/run",
  });
  assert.deepEqual(gateLine({ ...passed, failed: ["swift", "pw"], pwOutput: undefined, outputs: "/kept" }), {
    started: "2026-01-02T03:04:05.000Z",
    head: "c0ffee",
    tree: "7ee",
    changed: false,
    status: "failed",
    failed: ["swift", "pw"],
    seconds: 600.5,
    steps: { tsc: 4.2, unit: 31 },
    outputs: "/kept",
  });
});

test("a failed step's output is kept beside the record, named in its run's line; a passed run keeps none", async (context) => {
  const record = join(scratchDirectory(context, "ciderui-gate-"), "gate.jsonl");
  const passing = () => Promise.resolve({ status: 0, output: "box:/tmp/run" });
  const planted = step("one", "sh", "before", "-c", "echo planted fault; exit 1");
  assert.equal(
    await runGate({
      steps: [planted, step("two", "true", "before")],
      browsers: passing,
      checkout: () => checkout,
      record,
    }),
    1,
  );
  assert.equal(
    await runGate({ steps: [step("two", "true", "before")], browsers: passing, checkout: () => checkout, record }),
    0,
  );
  const [failed, passed] = linesOf(record);
  assert.ok(typeof failed === "object" && failed !== null && "outputs" in failed && typeof failed.outputs === "string");
  assert.deepEqual(readdirSync(failed.outputs), ["one.out"]);
  assert.equal(readFileSync(join(failed.outputs, "one.out"), "utf8"), "planted fault\n");
  assert.ok(typeof passed === "object" && passed !== null && !("outputs" in passed), "a passed run names no outputs");
});

test("a tree is covered by a passed gate run of it, committed yet or not, a line cut short no run", () => {
  const line = (tree: string, changed: boolean, status: string): string => JSON.stringify({ tree, changed, status });
  assert.equal(passedOn([line("a", false, "failed"), line("a", false, "passed")], "a"), true);
  assert.equal(passedOn([line("a", false, "failed")], "a"), false);
  assert.equal(passedOn([line("a", true, "passed")], "a"), true, "a run before its commit holds that commit's tree");
  assert.equal(passedOn([line("b", false, "passed")], "a"), false);
  assert.equal(passedOn([line("a", false, "passed").slice(0, -3), "", "null"], "a"), false);
  assert.equal(passedOn([], "a"), false);
});

const step = (name: string, command: string, runs: "stops" | "before" | "beside" = "stops", ...args: string[]) => ({
  name,
  command: [command, ...args] as const,
  mend: "mend it",
  runs,
});

function linesOf(record: string): unknown[] {
  return readFileSync(record, "utf8")
    .trimEnd()
    .split("\n")
    .map((line): unknown => JSON.parse(line));
}

test("every gate run appends one line: passed, failed at the step that stops it, at every failed step the browsers ran after, at pw where the browsers fail or throw", async (context) => {
  const record = join(scratchDirectory(context, "ciderui-gate-"), "records", "gate.jsonl");
  const ran: string[] = [];
  const browsers = (status: number) => () => {
    ran.push("pw");
    return Promise.resolve({ status, output: "box:/tmp/run" });
  };
  assert.equal(
    await runGate({ steps: [step("one", "true")], browsers: browsers(0), checkout: () => checkout, record }),
    0,
  );
  const stopped = [step("one", "true"), step("two", "false"), step("three", "true")];
  assert.equal(await runGate({ steps: stopped, browsers: browsers(0), checkout: () => checkout, record }), 1);
  assert.deepEqual(ran, ["pw"], "the browsers ran after a failed step that stops the run");
  const went = [step("one", "false", "before"), step("two", "true"), step("three", "false", "before")];
  assert.equal(await runGate({ steps: went, browsers: browsers(1), checkout: () => checkout, record }), 1);
  assert.equal(await runGate({ steps: went, browsers: browsers(0), checkout: () => checkout, record }), 1);
  assert.deepEqual(ran, ["pw", "pw", "pw"], "the browsers did not run after failed steps that stop nothing");
  assert.equal(await runGate({ steps: [], browsers: browsers(1), checkout: () => checkout, record }), 1);
  const thrown = () => Promise.reject(new Error("docker run failed"));
  assert.equal(await runGate({ steps: [], browsers: thrown, checkout: () => checkout, record }), 1);
  const lines = linesOf(record);
  assert.deepEqual(
    lines.map((line) => {
      assert.ok(typeof line === "object" && line !== null && "steps" in line && "started" in line);
      assert.ok(typeof line.steps === "object" && line.steps !== null);
      assert.match(String(line.started), /^\d{4}-\d\d-\d\dT[\d:.]+Z$/);
      return [
        "status" in line && line.status,
        "failed" in line && line.failed,
        Object.keys(line.steps).join(" "),
        "pw" in line && line.pw,
        "tree" in line && line.tree,
      ];
    }),
    [
      ["passed", false, "one pw", "box:/tmp/run", "7ee"],
      ["failed", ["two"], "one two", false, "7ee"],
      ["failed", ["one", "three", "pw"], "one two three pw", "box:/tmp/run", "7ee"],
      ["failed", ["one", "three"], "one two three pw", "box:/tmp/run", "7ee"],
      ["failed", ["pw"], "pw", "box:/tmp/run", "7ee"],
      ["failed", ["pw"], "pw", false, "7ee"],
    ],
  );
});

// a step not run beside the browsers hangs on the pipe: the timeout fails it and the hook frees the pipe so the run exits
test(
  "a step beside the browsers runs at once with them, its failure the run's, and not at all after a step that stops the run",
  { timeout: 60_000 },
  async (context) => {
    // before the scratch directory's removal, which runs its hooks in the order they were added
    context.after(() => {
      spawnSync("pkill", ["-f", `^cat ${pipe}$`]);
      closeSync(openSync(pipe, constants.O_RDONLY | constants.O_NONBLOCK));
    });
    const dir = scratchDirectory(context, "ciderui-gate-");
    const record = join(dir, "gate.jsonl");
    const pipe = join(dir, "pipe");
    assert.equal(spawnSync("mkfifo", [pipe]).status, 0);
    const browsers = async () => {
      await writeFile(pipe, "from the browsers\n");
      return { status: 0, output: "box:/tmp/run" };
    };
    const reads = step("side", "cat", "beside", pipe);
    assert.equal(await runGate({ steps: [step("one", "true"), reads], browsers, checkout: () => checkout, record }), 0);
    const fails = step("side", "false", "beside");
    const passing = () => Promise.resolve({ status: 0, output: "box:/tmp/run" });
    assert.equal(await runGate({ steps: [fails], browsers: passing, checkout: () => checkout, record }), 1);
    assert.equal(
      await runGate({ steps: [step("one", "false"), fails], browsers: passing, checkout: () => checkout, record }),
      1,
    );
    assert.deepEqual(
      linesOf(record).map((line) => [
        typeof line === "object" && line !== null && "status" in line && line.status,
        typeof line === "object" && line !== null && "failed" in line && line.failed,
        typeof line === "object" && line !== null && "steps" in line && Object.keys(line.steps ?? {}).join(" "),
      ]),
      [
        ["passed", false, "one pw side"],
        ["failed", ["side"], "pw side"],
        ["failed", ["one"], "one"],
      ],
    );
  },
);

test("a gate run during which the working tree changed records no pass, naming both trees and the mend", async (context) => {
  const record = join(scratchDirectory(context, "ciderui-gate-"), "gate.jsonl");
  const trees = ["7ee", "8ee"];
  const read = () => ({ ...checkout, tree: trees.shift() ?? "9ee" });
  const browsers = () => Promise.resolve({ status: 0, output: "box:/tmp/run" });
  const errors: string[] = [];
  context.mock.method(console, "error", (line: string) => errors.push(line));
  assert.equal(await runGate({ steps: [step("one", "true")], browsers, checkout: read, record }), 1);
  assert.deepEqual(
    linesOf(record).map((line) => [
      typeof line === "object" && line !== null && "status" in line && line.status,
      typeof line === "object" && line !== null && "failed" in line && line.failed,
      typeof line === "object" && line !== null && "tree" in line && line.tree,
    ]),
    [["failed", ["tree"], "7ee"]],
  );
  assert.deepEqual(errors, [
    "gate: the working tree changed during the run, 7ee at its start and 8ee at its end, so the steps read both: run the gate again once nothing writes to the checkout",
  ]);
});

test("a gate run whose record cannot be written is refused naming the file and the mend", async (context) => {
  const dir = scratchDirectory(context, "ciderui-gate-");
  writeFileSync(join(dir, "file"), "");
  const record = join(dir, "file", "gate.jsonl");
  const browsers = () => Promise.resolve({ status: 0, output: "box:/tmp/run" });
  await assert.rejects(
    runGate({ steps: [], browsers, checkout: () => checkout, record }),
    (error: Error) =>
      error.message.startsWith(`the run's record was not written to ${record}: `) &&
      error.message.endsWith(`: make ${join(dir, "file")} a directory this user writes, then run again`),
  );
});

test("a record is a JSON line appended, its file's directory made, kept in this Mac's caches outside every checkout", (context) => {
  const record = join(scratchDirectory(context, "ciderui-record-"), "a", "b.jsonl");
  appendRecord(record, { n: 1 });
  appendRecord(record, { n: 2, text: "two\nlines" });
  assert.equal(readFileSync(record, "utf8"), '{"n":1}\n{"n":2,"text":"two\\nlines"}\n');
  assert.equal(gateRecord, join(homedir(), "Library", "Caches", "ciderui", "gate.jsonl"));
  assert.equal(safariRecord, join(homedir(), "Library", "Caches", "ciderui", "safari.jsonl"));
});

test("run.json names who ran the browsers, the gate or npm run pw, with the checkout's commit, tree and state", () => {
  assert.deepEqual(runRecord({ caller: "gate", args: [], firefox: false }, checkout, 0), {
    caller: "gate",
    args: [],
    head: "c0ffee",
    tree: "7ee",
    changed: false,
    firefox: false,
    status: 0,
  });
  const narrow = runRecord({ caller: "pw", args: ["test/look"], firefox: true }, { ...checkout, changed: true }, 1);
  assert.deepEqual(narrow, {
    caller: "pw",
    args: ["test/look"],
    head: "c0ffee",
    tree: "7ee",
    changed: true,
    firefox: true,
    status: 1,
  });
});

test("the checkout read is HEAD's commit, the working tree's own tree, and whether that is HEAD's", () => {
  const read = readCheckout("test");
  const dirty = git(["status", "--porcelain"], "test") !== "";
  assert.equal(read.head, git(["rev-parse", "HEAD"], "test"));
  assert.equal(read.tree === git(["rev-parse", "HEAD^{tree}"], "test"), !dirty);
  assert.equal(git(["cat-file", "-t", read.tree], "test"), "tree");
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

test("a scratch directory is removed when its test ends", () => {
  const endings: (() => void)[] = [];
  const dir = scratchDirectory({ after: (remove) => endings.push(remove) }, "ciderui-scratch-");
  writeFileSync(join(dir, "file"), "kept until the end");
  assert.equal(endings.length, 1);
  endings[0]?.();
  assert.equal(existsSync(dir), false);
});

test("no test makes a directory under the system's temporary one but through scratchDirectory, which removes it", () => {
  const own = globSync("{test,reference}/**/*.ts", { cwd: root }).filter(
    (file) => file !== "test/harness/scratch.ts" && /\btmpdir\(/.test(readFileSync(join(root, file), "utf8")),
  );
  assert.deepEqual(own, [], "write scratchDirectory(context, prefix) (test/harness/scratch.ts) in each");
});

test("a failed swift test's lines keep each issue's comment and values, the host's and the container's through one filter", () => {
  const output = [
    "Build complete! (1.44 sec)",
    "◇ Test run started.",
    "↳ Testing Library Version: 2403",
    "◇ Test aPartWritesItsExample() started.",
    "✔ Test aPartWritesItsExample() passed after 0.001 seconds.",
    "◇ Test scratchFailing() started.",
    '✘ Test scratchFailing() recorded an issue at Scratch.swift:5:3: Expectation failed: got == "right"',
    "↳ the comment an expectation carries: fix it so",
    '↳ got == "right" → false',
    '↳   got → "left',
    '    second line"',
    "✘ Test scratchFailing() failed after 0.003 seconds with 1 issue.",
    "✘ Test run with 2 tests in 0 suites failed after 0.003 seconds with 1 issue.",
    "Test Suite 'All tests' started at 2026-01-02 03:04:05.000.",
    "\t Executed 0 tests, with 0 failures (0 unexpected) in 0.000 (0.000) seconds",
    "",
  ];
  const filter = (input: string) =>
    spawnSync(join(root, "swift", "scripts", "test-failures.sh"), { input, encoding: "utf8" });
  const kept = filter(output.join("\n"));
  assert.equal(kept.status, 0, kept.stderr);
  assert.deepEqual(kept.stdout.split("\n"), [
    "Build complete! (1.44 sec)",
    "↳ Testing Library Version: 2403",
    ...output.slice(6, 13),
    "",
  ]);
  assert.deepEqual(
    [filter("✔ Test run with 2 tests in 0 suites passed after 0.003 seconds.\n")].map((run) => [
      run.status,
      run.stdout,
    ]),
    [[0, ""]],
    "a run whose every line is dropped is no failure of the filter",
  );
  for (const script of ["gate.sh", "linux.sh"]) {
    const text = readFileSync(join(root, "swift", "scripts", script), "utf8");
    assert.match(
      text,
      /swift\/scripts\/test-failures\.sh <<<"\$out" >&2/,
      `swift/scripts/${script} filters its own way`,
    );
    assert.doesNotMatch(text, /grep -vE/, `swift/scripts/${script} filters its own way`);
  }
});

test("npm run pw's --part=<name> is the part's look table alone, every other argument Playwright's unchanged", () => {
  assert.deepEqual(playwrightArgs(["test/axe", "--project=chromium"]), ["test/axe", "--project=chromium"]);
  assert.deepEqual(playwrightArgs([]), []);
  assert.deepEqual(playwrightArgs(["--part=btn", "--project=chromium"]), [
    "test/look",
    "-g",
    String.raw`look\.spec\.ts (btn) `,
    "--project=chromium",
  ]);
  assert.deepEqual(playwrightArgs(["--grep-invert", "dark", "--part=btn", "--part=list"]), [
    "test/look",
    "-g",
    String.raw`look\.spec\.ts (btn|list) `,
    "--grep-invert",
    "dark",
  ]);
  assert.throws(() => playwrightArgs(["--part=bnt"]), /^Error: no part bnt: a part is a directory of/);
  assert.throws(
    () => playwrightArgs(["--part", "btn"]),
    /^Error: pw: --part names its part after an equals sign: write --part=<name>$/,
  );
  assert.throws(
    () => playwrightArgs(["--part=btn", "-g", "default"]),
    /^Error: pw: -g beside --part=btn: --part writes the -g that selects a part's cases, and Playwright reads one: leave one out \(a case alone is the rerun line its failure prints\)$/,
  );
});

test("a pictures run removes the trees of a run no longer going and keeps a running one's, another user's too", (context) => {
  const cache = scratchDirectory(context, "ciderui-pictures-cache-");
  // no system has pid 99999999; pid 1 refuses the signal (EPERM)
  for (const entry of [
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
    "1-2026-12-13T00-00-00-000Z",
    "99999999-2026-12-12T00-00-00-000Z",
    "loose",
  ]) {
    mkdirSync(join(cache, entry));
  }
  removeLeftBehind(cache);
  assert.deepEqual(readdirSync(cache).sort(), [
    "1-2026-12-13T00-00-00-000Z",
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
  ]);
});
