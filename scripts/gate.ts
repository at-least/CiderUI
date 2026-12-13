// npm run gate (decision 106)
import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  statfsSync,
} from "node:fs";
import { availableParallelism, loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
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
  // stops: a format, build or rule check, whose failure leaves what later steps would misread; a test step stops nothing
  // beside: runs with the browsers, writing nothing they read
  readonly runs: "stops" | "before" | "beside";
  readonly passes?: (output: string) => boolean;
  readonly times?: (output: string) => string | undefined;
}

export const steps: readonly Step[] = [
  { name: "tsc", command: ["npx", "tsc", "-p", "."], mend: "fix the types it names", runs: "stops" },
  { name: "eslint", command: ["npx", "eslint", "--max-warnings=0", "."], mend: "fix what it names", runs: "stops" },
  { name: "prettier", command: ["npx", "prettier", "--check", "."], mend: "npx prettier --write .", runs: "stops" },
  {
    name: "dist",
    command: ["node", "scripts/dist.ts"],
    mend: "the files it names above were stale and are rewritten now: keep them with the change (npm run generate writes every generated file), or mend the error above",
    runs: "stops",
    passes: (output) => !output.includes(rewrote),
  },
  {
    name: "unit",
    command: ["node", "--test", "test/**/*.test.ts", "reference/**/*.test.ts"],
    mend: "fix what the failing test names",
    runs: "before",
  },
  {
    name: "audit",
    command: ["npm", "audit"],
    mend: "an advisory in a package the lockfile pins: a fixed version (package.json's overrides, tried with what needs it) or the reason it stays",
    runs: "before",
  },
  {
    name: "swift",
    command: ["swift/scripts/gate.sh"],
    mend: "the Swift kit's gate: its output is above",
    runs: "beside",
    times: (output) => /^GATE PASS in [\d.]+s: (.*)$/m.exec(output)?.[1],
  },
];

interface Ran {
  readonly passed: boolean;
  readonly seconds: number;
}

// a file, not a pipe: a step beside the browsers stalls on a full pipe while Playwright writes
async function run(step: Step, scratch: string): Promise<Ran> {
  const started = Date.now();
  const [command, ...args] = step.command;
  const path = join(scratch, `${step.name}.out`);
  const out = openSync(path, "w");
  const ended = await new Promise<{ readonly status: number | null; readonly error?: Error }>((resolve) => {
    const child = spawn(command, args, { cwd: root, stdio: ["ignore", out, out] });
    child.on("error", (error) => {
      resolve({ status: null, error });
    });
    child.on("close", (status) => {
      resolve({ status });
    });
  });
  closeSync(out);
  const seconds = secondsSince(started);
  const output = readFileSync(path, "utf8");
  const passed = ended.status === 0 && (step.passes?.(output) ?? true);
  if (passed) {
    const times = step.times?.(output);
    console.log(`gate: ${step.name} ${seconds.toFixed(1)}s${times === undefined ? "" : ` (${times})`}`);
  } else if (ended.error !== undefined) {
    console.error(`gate: ${step.name}: ${command} did not run: ${ended.error.message}`);
  } else {
    process.stdout.write(output);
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
  readonly outputs: string | undefined;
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
    ...(run.outputs === undefined ? {} : { outputs: run.outputs }),
  };
}

// a failed step's output outlives the run: an intermittent failure is traced from the run it happened in
function keepOutputs(scratch: string, failed: readonly string[], dir: string): string | undefined {
  const outs = failed.filter((name) => existsSync(join(scratch, `${name}.out`)));
  if (outs.length === 0) {
    return undefined;
  }
  mkdirSync(dir, { recursive: true });
  for (const name of outs) {
    copyFileSync(join(scratch, `${name}.out`), join(dir, `${name}.out`));
  }
  return dir;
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
  readonly browsers: (checkout: Checkout) => Promise<{ readonly status: number; readonly output: string }>;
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
  let outputs: string | undefined;
  const scratch = mkdtempSync(join(tmpdir(), "ciderui-gate-"));
  try {
    for (const step of gate.steps.filter((one) => one.runs !== "beside")) {
      const { passed, seconds } = await run(step, scratch);
      times.push([step.name, seconds]);
      if (!passed) {
        failed.push(step.name);
        if (step.runs === "stops") {
          stopped = true;
          break;
        }
      }
    }
    if (!stopped) {
      const beside = gate.steps
        .filter((one) => one.runs === "beside")
        .map(async (step) => ({ step, ...(await run(step, scratch)) }));
      const browsers = Date.now();
      try {
        const ran = await gate.browsers(checkout);
        pwOutput = ran.output;
        if (ran.status !== 0) {
          failed.push("pw");
        }
      } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        failed.push("pw");
      }
      times.push(["pw", secondsSince(browsers)]);
      for (const { step, passed, seconds } of await Promise.all(beside)) {
        times.push([step.name, seconds]);
        if (!passed) {
          failed.push(step.name);
        }
      }
    }
  } finally {
    outputs = keepOutputs(
      scratch,
      failed,
      join(dirname(gate.record), "gate-runs", started.toISOString().replaceAll(":", "-")),
    );
    rmSync(scratch, { recursive: true, force: true });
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
    outputs,
  });
  const each = times.map(([name, time]) => `${name} ${time.toFixed(1)}s`).join(", ");
  console.log(
    `gate: ${line.status}${failed.length === 0 ? "" : ` at ${failed.join(", ")}`} in ${seconds.toFixed(0)}s (${each})`,
  );
  appendRecord(gate.record, line);
  console.log(`gate: recorded as the last line of ${gate.record}, the working tree's id ${checkout.tree}`);
  return failed.length === 0 ? 0 : 1;
}

const busy: readonly (readonly [name: string, command: RegExp])[] = [
  ["other gate", /\bscripts\/gate\.ts\b/],
  ["Playwright run", /\bplaywright test\b/],
  ["Swift compiler", /\/swift-frontend /],
  ["xcodebuild", /\/xcodebuild /],
];

export function busyOn(commands: readonly string[]): string[] {
  return busy.flatMap(([name, command]) => {
    const count = commands.filter((line) => command.test(line)).length;
    return count === 0 ? [] : [`${String(count)} ${name}${count === 1 ? "" : "s"}`];
  });
}

export function machineLine(machine: {
  readonly load: number;
  readonly cpus: number;
  readonly freeGB: number;
  readonly busy: readonly string[];
}): string {
  const running = machine.busy.length === 0 ? "nothing else building" : `running already: ${machine.busy.join(", ")}`;
  return `gate: on this machine: load ${machine.load.toFixed(1)} over ${String(machine.cpus)} CPUs, ${String(machine.freeGB)} GB free on the checkout's disk, ${running}`;
}

function readMachine(): string {
  const listed = spawnSync("ps", ["-Ao", "pid=,command="], { encoding: "utf8" });
  // this run's own process and the shell npm started it in
  const own = [process.pid, process.ppid].map((pid) => `${String(pid)} `);
  const commands = listed.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !own.some((pid) => line.startsWith(pid)));
  const disk = statfsSync(root);
  return machineLine({
    load: loadavg()[0] ?? 0,
    cpus: availableParallelism(),
    freeGB: Math.floor((disk.bavail * disk.bsize) / 1e9),
    busy: busyOn(commands),
  });
}

if (import.meta.main) {
  try {
    console.log(readMachine());
    process.exit(
      await runGate({
        steps,
        browsers: async (checkout) => {
          const testSite = await buildTestSite();
          return playwright({ caller: "gate", args: [], firefox: true, testSite }, checkout, new Date());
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
