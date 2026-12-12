// npm run gate (decision 106)
import { spawnSync } from "node:child_process";
import { environment, switchOn } from "../test/harness/environment.ts";
import { root } from "../test/harness/parts.ts";
import { buildTestSite } from "../test/zola/site.ts";
import { rewrote } from "./dist.ts";
import { playwright, readCheckout } from "./pw.ts";
import type { Checkout } from "./pw.ts";
import { appendRecord, gateRecord } from "./records.ts";

interface Step {
  readonly name: string;
  readonly command: readonly [string, ...string[]];
  readonly mend: string;
  // a failure leaves a tree the later steps and the browsers would misread: the run ends there
  readonly stops: boolean;
  readonly passes?: (stdout: string) => boolean;
  // the line of a passing step's output printed after its seconds: its own steps' seconds
  readonly times?: (stdout: string) => string | undefined;
}

export const steps: readonly Step[] = [
  { name: "tsc", command: ["npx", "tsc", "-p", "."], mend: "fix the types it names", stops: true },
  { name: "eslint", command: ["npx", "eslint", "--max-warnings=0", "."], mend: "fix what it names", stops: true },
  { name: "prettier", command: ["npx", "prettier", "--check", "."], mend: "npx prettier --write .", stops: true },
  {
    name: "dist",
    command: ["node", "scripts/dist.ts"],
    mend: "the files it names above were stale and are rewritten now: keep them with the change (npm run generate writes every generated file), or mend the error above",
    stops: true,
    passes: (stdout) => !stdout.includes(rewrote),
  },
  {
    name: "unit",
    command: ["node", "--test", "test/**/*.test.ts", "reference/**/*.test.ts"],
    mend: "fix what the failing test names",
    stops: true,
  },
  {
    name: "audit",
    command: ["npm", "audit"],
    mend: "an advisory in a package the lockfile pins: a fixed version (package.json's overrides, tried with what needs it) or the reason it stays",
    stops: false,
  },
  {
    name: "swift",
    command: ["swift/scripts/gate.sh"],
    mend: "the Swift kit's gate: its output is above",
    stops: false,
    times: (stdout) => /^GATE PASS in [\d.]+s: (.*)$/m.exec(stdout)?.[1],
  },
];

function run(step: Step): { readonly passed: boolean; readonly seconds: number } {
  const started = Date.now();
  const [command, ...args] = step.command;
  // a Swift build's log runs past spawnSync's 1 MiB
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const seconds = secondsSince(started);
  const passed = result.status === 0 && (step.passes?.(result.stdout) ?? true);
  if (passed) {
    const times = step.times?.(result.stdout);
    console.log(`gate: ${step.name} ${seconds.toFixed(1)}s${times === undefined ? "" : ` (${times})`}`);
  } else if (result.error !== undefined) {
    console.error(`gate: ${step.name}: ${command} did not run: ${result.error.message}`);
  } else {
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    console.error(`gate: ${step.name} failed in ${seconds.toFixed(1)}s: ${step.mend}`);
  }
  return { passed, seconds };
}

function secondsSince(started: number): number {
  return Math.round((Date.now() - started) / 100) / 10;
}

interface GateRun {
  readonly started: string;
  readonly checkout: Checkout;
  readonly steps: readonly (readonly [name: string, seconds: number])[];
  readonly failed: readonly string[];
  readonly seconds: number;
  readonly pwOutput: string | undefined;
}

export function gateLine(run: GateRun) {
  return {
    started: run.started,
    ...run.checkout,
    status: run.failed.length === 0 ? "passed" : "failed",
    ...(run.failed.length === 0 ? {} : { failed: run.failed }),
    seconds: run.seconds,
    steps: Object.fromEntries(run.steps),
    ...(run.pwOutput === undefined ? {} : { pw: run.pwOutput }),
  };
}

// a line cut short by a run killed while it wrote is no pass
export function passedOn(lines: readonly string[], tree: string): boolean {
  return lines.some((line) => {
    let read: unknown;
    try {
      read = JSON.parse(line);
    } catch {
      return false;
    }
    return (
      typeof read === "object" &&
      read !== null &&
      "tree" in read &&
      read.tree === tree &&
      "status" in read &&
      read.status === "passed"
    );
  });
}

interface Gate {
  readonly steps: readonly Step[];
  readonly browsers: () => Promise<{ readonly status: number; readonly output: string }>;
  // read at the start and again at the end: a pass is recorded only for a tree every step read
  readonly checkout: () => Checkout;
  readonly record: string;
}

export async function runGate(gate: Gate): Promise<number> {
  const started = new Date();
  const checkout = gate.checkout();
  const times: [string, number][] = [];
  const failed: string[] = [];
  let pwOutput: string | undefined;
  let stopped = false;
  for (const step of gate.steps) {
    const { passed, seconds } = run(step);
    times.push([step.name, seconds]);
    if (!passed) {
      failed.push(step.name);
      if (step.stops) {
        stopped = true;
        break;
      }
    }
  }
  if (!stopped) {
    const browsers = Date.now();
    try {
      const ran = await gate.browsers();
      pwOutput = ran.output;
      if (ran.status !== 0) {
        failed.push("pw");
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      failed.push("pw");
    }
    times.push(["pw", secondsSince(browsers)]);
  }
  const after = gate.checkout();
  if (after.tree !== checkout.tree) {
    console.error(
      `gate: the working tree changed during the run, ${checkout.tree} at its start and ${after.tree} at its end, so the steps read both: run the gate again once nothing writes to the checkout`,
    );
    failed.push("tree");
  }
  const seconds = secondsSince(started.getTime());
  const line = gateLine({
    started: started.toISOString(),
    checkout,
    steps: times,
    failed,
    seconds,
    pwOutput,
  });
  const each = times.map(([name, time]) => `${name} ${time.toFixed(1)}s`).join(", ");
  console.log(
    `gate: ${line.status}${failed.length === 0 ? "" : ` at ${failed.join(", ")}`} in ${seconds.toFixed(0)}s (${each})`,
  );
  appendRecord(gate.record, line);
  console.log(`gate: recorded as the last line of ${gate.record}, the working tree's id ${checkout.tree}`);
  return failed.length === 0 ? 0 : 1;
}

if (import.meta.main) {
  try {
    const firefox = switchOn(environment.firefox, process.env[environment.firefox], "at integration");
    process.exit(
      await runGate({
        steps,
        browsers: async () => {
          await buildTestSite();
          return playwright({ caller: "gate", args: [], firefox });
        },
        checkout: () => readCheckout("gate"),
        record: gateRecord,
      }),
    );
  } catch (error) {
    console.error(`gate: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
