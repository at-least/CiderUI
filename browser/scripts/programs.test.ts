import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { endOf, failureOf, keptAtMost, outputOf } from "../../scripts/programs.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";

const sh = (script: string): readonly ["test", "sh", readonly string[]] => ["test", "sh", ["-c", script]];

test("a program's output is what it printed, and its end its status with both streams, whatever that is", () => {
  assert.equal(outputOf(...sh("echo one; echo two >&2")), "one\n");
  assert.equal(outputOf("test", "cat", [], { input: "given" }), "given");
  assert.deepEqual(endOf(...sh("echo one; echo two >&2; exit 3")), { status: 3, stdout: "one\n", stderr: "two\n" });
});

test("a program that failed is refused with its status and what it said, on either stream or on none", () => {
  assert.throws(() => outputOf(...sh("echo why >&2; exit 3")), {
    message: "test: sh -c echo why >&2; exit 3 ended with status 3: why",
  });
  assert.throws(() => outputOf(...sh("echo why; exit 3")), { message: /ended with status 3: why$/ });
  assert.throws(() => outputOf(...sh("exit 3")), { message: /ended with status 3, saying nothing$/ });
});

test("a program that is not there, cannot be run or was killed is said to be so, with what to do where that is known", (context) => {
  assert.throws(() => endOf("test", "no-such-program", ["--now"], { toInstall: "install it" }), {
    message: "test: no-such-program --now could not be started: spawnSync no-such-program ENOENT: install it",
  });
  // a binary on a file system mounted noexec is refused so too
  const notToRun = join(scratchDirectory(context, "ciderui-program-"), "zola");
  writeFileSync(notToRun, "#!/bin/sh\n", { mode: 0o644 });
  assert.throws(() => endOf("zola", notToRun, ["build"]), {
    message: `zola: ${notToRun} build could not be started: spawnSync ${notToRun} EACCES`,
  });
  assert.throws(() => endOf(...sh("echo last words >&2; kill -KILL $$")), {
    message: /was ended by SIGKILL: last words$/,
  });
});

test("a program that runs past its bound, or prints more than is kept, is ended and said to have", () => {
  assert.throws(() => endOf("test", "sleep", ["600"], { bound: 50 }), {
    message: "test: sleep 600 had not ended after 0.05s and was ended",
  });
  assert.throws(() => endOf("test", "head", ["-c", String(keptAtMost + 1), "/dev/zero"]), {
    message: /printed more than 64 MiB and was ended: ask it for less, or raise keptAtMost in scripts\/programs\.ts$/,
  });
});

test("a caller that goes on past a failure is handed its words, and nothing where there was none", () => {
  assert.equal(
    failureOf(() => outputOf(...sh("exit 0"))),
    undefined,
  );
  assert.match(failureOf(() => outputOf(...sh("echo why >&2; exit 1"))) ?? "no failure", /: why$/);
});

test("npm run pictures on a machine with no git says that git could not be started", () => {
  const { status, stderr } = spawnSync(process.execPath, [join(root, "scripts", "pictures.ts")], {
    encoding: "utf8",
    env: { PATH: "" },
  });
  assert.equal(status, 1);
  assert.match(
    stderr,
    /^pictures: git rev-list --count HEAD\.\.origin\/main could not be started: spawnSync git ENOENT$/m,
  );
});
