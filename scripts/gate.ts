// npm run gate (decision 106)
import { spawnSync } from "node:child_process";
import { environment } from "../test/harness/environment.ts";
import { root } from "../test/harness/parts.ts";
import { buildTestSite } from "../test/zola/site.ts";
import { rewrote } from "./dist.ts";
import { playwright } from "./pw.ts";

interface Step {
  readonly name: string;
  readonly command: readonly [string, ...string[]];
  readonly mend: string;
  readonly passes?: (stdout: string) => boolean;
}

export const steps: readonly Step[] = [
  { name: "tsc", command: ["npx", "tsc", "-p", "."], mend: "fix the types it names" },
  { name: "eslint", command: ["npx", "eslint", "--max-warnings=0", "."], mend: "fix what it names" },
  { name: "prettier", command: ["npx", "prettier", "--check", "."], mend: "npx prettier --write ." },
  {
    name: "dist",
    command: ["node", "scripts/dist.ts"],
    mend: "the files it names above were stale and are rewritten now: keep them with the change (npm run generate writes every generated file), or mend the error above",
    passes: (stdout) => !stdout.includes(rewrote),
  },
  {
    name: "unit",
    command: ["node", "--test", "test/**/*.test.ts", "reference/**/*.test.ts"],
    mend: "fix what the failing test names",
  },
  {
    name: "audit",
    command: ["npm", "audit"],
    mend: "an advisory in a package the lockfile pins: a fixed version (package.json's overrides, tried with what needs it) or the reason it stays",
  },
  { name: "swift", command: ["swift/scripts/gate.sh"], mend: "the Swift kit's gate: its output is above" },
];

function run(step: Step): string | undefined {
  const started = Date.now();
  const [command, ...args] = step.command;
  // a Swift build's log runs past spawnSync's 1 MiB
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const passed = result.status === 0 && (step.passes?.(result.stdout) ?? true);
  if (passed) {
    console.log(`gate: ${step.name} ${seconds}s`);
    return `${step.name} ${seconds}s`;
  }
  if (result.error !== undefined) {
    console.error(`gate: ${step.name}: ${command} did not run: ${result.error.message}`);
    return undefined;
  }
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  console.error(`gate: ${step.name} failed in ${seconds}s: ${step.mend}`);
  return undefined;
}

async function main(): Promise<number> {
  const started = Date.now();
  const times: string[] = [];
  for (const step of steps) {
    const time = run(step);
    if (time === undefined) {
      return 1;
    }
    times.push(time);
  }
  const browsers = Date.now();
  await buildTestSite();
  const status = playwright({ args: [], firefox: process.env[environment.firefox] ?? "" });
  times.push(`pw ${((Date.now() - browsers) / 1000).toFixed(1)}s`);
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  console.log(`gate: ${status === 0 ? "passed" : "failed"} in ${seconds}s (${times.join(", ")})`);
  return status;
}

if (import.meta.main) {
  try {
    process.exit(await main());
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
