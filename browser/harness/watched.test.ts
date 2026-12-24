import assert from "node:assert/strict";
import { type ChildProcess, spawn } from "node:child_process";
import { type TestContext, test } from "node:test";
import { watch } from "./watched.ts";

function sh(context: TestContext, script: string): ChildProcess {
  const program = spawn("sh", ["-c", script], { stdio: ["ignore", "pipe", "pipe"] });
  context.after(() => program.kill("SIGKILL"));
  return program;
}

test("a test waits for a program's words, on either stream, and for its end", async (context) => {
  const watched = watch(sh(context, "echo one; echo two >&2; exit 3"));
  await watched.says("one\n");
  await watched.says("two\n");
  assert.equal(await watched.ends(), 3);
  await watched.says("one\n");
});

test("a wait that is over says what did not come and what was printed, and one for words the program ended before", async (context) => {
  const program = sh(context, "echo so far; exec sleep 20");
  const goesOn = watch(program, 50);
  await watch(program).says("so far");
  await assert.rejects(
    goesOn.says("ready"),
    /^Error: waited 0\.05s for the program's "ready", which did not come: it had printed:\nso far\n$/,
  );
  await assert.rejects(goesOn.ends(), /^Error: waited 0\.05s for the program's end, which did not come: /);
  await assert.rejects(
    watch(sh(context, "exit 1")).says("ready"),
    /^Error: the program ended before it said "ready": it had printed nothing$/,
  );
});
