import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { rewrote } from "../../scripts/dist.ts";
import {
  container,
  containerPathOf,
  git,
  keepWhileTheCheckoutExists,
  playwrightArgs,
  readCheckout,
  runArguments,
  runRecord,
} from "../../scripts/pw.ts";
import { appendRecord, safariRecord } from "../../scripts/records.ts";
import { failuresFile } from "../harness/environment.ts";
import { staleProject } from "../harness/page.ts";
import { root } from "../harness/parts.ts";
import { removeLeftBehind, scratchDirectory } from "../harness/scratch.ts";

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
    /^Error: pictures: git rev-parse --verify --quiet no-such-ref: /,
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

test("the command that watches a checkout ends once the checkout's .git is gone", async (context) => {
  const folder = join(scratchDirectory(context, "ciderui-checkout-"), "checkout");
  mkdirSync(folder);
  writeFileSync(join(folder, ".git"), "gitdir: elsewhere\n");
  const [program, ...args] = keepWhileTheCheckoutExists(folder, 0.05);
  assert.ok(program !== undefined, "keepWhileTheCheckoutExists returned no program");
  const child = spawn(program, args, { stdio: "ignore" });
  const ended = once(child, "close").then(([status]: unknown[]) => status);
  try {
    assert.equal(
      await Promise.race([ended, delay(300, "running")]),
      "running",
      "the command ended while its checkout was there",
    );
    rmSync(folder, { recursive: true, force: true });
    assert.equal(
      await Promise.race([ended, delay(5000, "still running")]),
      0,
      "the command kept running 5 s after its checkout was removed",
    );
  } finally {
    child.kill();
  }
});

test("run.json names who ran the browsers: the gate with its commit, npm run pw with the commit, the working tree and whether it is HEAD's", () => {
  assert.deepEqual(runRecord({ caller: "gate", args: [], firefox: false }, { head: "c0ffee" }, 0), {
    caller: "gate",
    args: [],
    head: "c0ffee",
    firefox: false,
    status: 0,
  });
  const narrow = runRecord({ caller: "pw", args: ["browser/look"], firefox: true }, { ...checkout, changed: true }, 1);
  assert.deepEqual(narrow, {
    caller: "pw",
    args: ["browser/look"],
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
  assert.deepEqual(playwrightArgs(["--grep-invert", "dark", "--part=pill-button", "--part=list"]), [
    "browser/look",
    "-g",
    String.raw`look\.spec\.ts (pill-button|list) `,
    "--grep-invert",
    "dark",
  ]);
  assert.throws(() => playwrightArgs(["--part=bnt"]), /^Error: no part bnt: a part is a directory of/);
  assert.throws(
    () => playwrightArgs(["--part", "pill-button"]),
    /^Error: pw: --part names its part after an equals sign: write --part=<name>$/,
  );
  assert.throws(
    () => playwrightArgs(["--part=pill-button", "-g", "default"]),
    /^Error: pw: -g beside --part=pill-button: --part writes the -g that selects a part's cases, and Playwright reads one: leave one out \(a case alone is the rerun line its failure prints\)$/,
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
  assert.deepEqual(readdirSync(cache).toSorted(), [
    "1-2026-12-13T00-00-00-000Z",
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
  ]);
});

test("the gate reads the failures npm run pw writes beside its report", () => {
  const gate = readFileSync(join(root, "Gate/Sources/CiderGate/Steps.swift"), "utf8");
  assert.ok(
    gate.includes(`let failuresFile = ${JSON.stringify(failuresFile)}`),
    `Gate/Sources/CiderGate/Steps.swift's failuresFile is not browser/harness/environment.ts's (${failuresFile}): write the one in the other`,
  );
});

test("the gate counts no test of the stale project as a browser test", () => {
  const gate = readFileSync(join(root, "Gate/Sources/CiderGate/Steps.swift"), "utf8");
  assert.ok(
    gate.includes(`let staleProject = ${JSON.stringify(staleProject.name)}`),
    `Gate/Sources/CiderGate/Steps.swift's staleProject is not browser/harness/page.ts's (${staleProject.name}): write the one in the other`,
  );
});

test("the gate's dist check reads the line npm run dist prints for each file it wrote again", () => {
  const gate = readFileSync(join(root, "Gate/Sources/CiderGate/Steps.swift"), "utf8");
  assert.ok(
    gate.includes(`let distRewrote = ${JSON.stringify(rewrote)}`),
    `Gate/Sources/CiderGate/Steps.swift's distRewrote is not scripts/dist.ts's rewrote (${JSON.stringify(rewrote)}): a stale dist/ would pass the gate; write the one in the other`,
  );
});
