import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";
import { steps } from "../../scripts/gate.ts";
import { container, containerPathOf, git } from "../../scripts/pw.ts";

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
