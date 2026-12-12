import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { gateLine, passedOn, runGate, steps } from "../../scripts/gate.ts";
import { container, containerPathOf, git, readCheckout, runRecord } from "../../scripts/pw.ts";
import { appendRecord, gateRecord, safariRecord } from "../../scripts/records.ts";

test("the gate runs tsc, eslint, prettier, dist, the unit tests, the audit and the Swift kit's gate, in that order (decision 106)", () => {
  assert.deepEqual(
    steps.map((step) => [step.name, step.command.join(" ")]),
    [
      ["tsc", "npx tsc -p ."],
      ["eslint", "npx eslint --max-warnings=0 ."],
      ["prettier", "npx prettier --check ."],
      ["dist", "node scripts/dist.ts"],
      ["unit", "node --test test/**/*.test.ts reference/**/*.test.ts"],
      ["audit", "npm audit"],
      ["swift", "swift/scripts/gate.sh"],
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

test("a gate run's line holds its commit, tree, each step's seconds and the browsers' output; a failed one its step", () => {
  const steps = [
    ["tsc", 4.2],
    ["unit", 31],
  ] as const;
  const passed = { started: "2026-01-02T03:04:05.000Z", checkout, steps, seconds: 600.5 };
  assert.deepEqual(
    gateLine({ ...passed, steps: [...steps, ["pw", 565.3]], failed: undefined, pwOutput: "box:/tmp/run" }),
    {
      started: "2026-01-02T03:04:05.000Z",
      head: "c0ffee",
      tree: "7ee",
      changed: false,
      status: "passed",
      seconds: 600.5,
      steps: { tsc: 4.2, unit: 31, pw: 565.3 },
      pw: "box:/tmp/run",
    },
  );
  assert.deepEqual(gateLine({ ...passed, failed: "unit", pwOutput: undefined }), {
    started: "2026-01-02T03:04:05.000Z",
    head: "c0ffee",
    tree: "7ee",
    changed: false,
    status: "failed",
    failed: "unit",
    seconds: 600.5,
    steps: { tsc: 4.2, unit: 31 },
  });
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

const step = (name: string, command: string) => ({ name, command: [command] as const, mend: "mend it" });

function linesOf(record: string): unknown[] {
  return readFileSync(record, "utf8")
    .trimEnd()
    .split("\n")
    .map((line): unknown => JSON.parse(line));
}

test("every gate run appends one line: passed, failed at the step that stops it, failed at pw where the browsers fail or throw", async (context) => {
  const record = join(scratchDirectory(context, "ciderui-gate-"), "records", "gate.jsonl");
  const ran: string[] = [];
  const browsers = (status: number) => () => {
    ran.push("pw");
    return Promise.resolve({ status, output: "box:/tmp/run" });
  };
  assert.equal(await runGate({ steps: [step("one", "true")], browsers: browsers(0), checkout, record }), 0);
  const stopped = [step("one", "true"), step("two", "false"), step("three", "true")];
  assert.equal(await runGate({ steps: stopped, browsers: browsers(0), checkout, record }), 1);
  assert.deepEqual(ran, ["pw"], "the browsers ran after a failed step");
  assert.equal(await runGate({ steps: [], browsers: browsers(1), checkout, record }), 1);
  const thrown = () => Promise.reject(new Error("docker run failed"));
  assert.equal(await runGate({ steps: [], browsers: thrown, checkout, record }), 1);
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
      ["failed", "two", "one two", false, "7ee"],
      ["failed", "pw", "pw", "box:/tmp/run", "7ee"],
      ["failed", "pw", "pw", false, "7ee"],
    ],
  );
});

test("a gate run whose record cannot be written is refused naming the file and the mend", async (context) => {
  const dir = scratchDirectory(context, "ciderui-gate-");
  writeFileSync(join(dir, "file"), "");
  const record = join(dir, "file", "gate.jsonl");
  const browsers = () => Promise.resolve({ status: 0, output: "box:/tmp/run" });
  await assert.rejects(
    runGate({ steps: [], browsers, checkout, record }),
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
  assert.deepEqual(runRecord({ caller: "gate", args: [], firefox: "" }, checkout, 0), {
    caller: "gate",
    args: [],
    head: "c0ffee",
    tree: "7ee",
    changed: false,
    firefox: false,
    status: 0,
  });
  const narrow = runRecord({ caller: "pw", args: ["test/look"], firefox: "1" }, { ...checkout, changed: true }, 1);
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
