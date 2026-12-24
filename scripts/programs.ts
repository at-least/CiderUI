// The one place a script starts a program and waits for its end (one-gate.json's check program-starts), so that one that
// could not start, was killed, ran past its bound or printed too much is said to have, and is never read as one that
// printed nothing.
import { spawnSync } from "node:child_process";

// what a program may print before it is ended: every commit's message of this repository is 1 MiB
export const keptAtMost = 64 * 1024 * 1024;

export interface Start {
  readonly cwd?: string;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly input?: string;
  // ms it may run before it is ended; without it, as long as it takes
  readonly bound?: number;
  // what goes to this process's own streams as it is printed, and so is in no answer nor error; without it, nothing
  readonly shows?: "errors" | "everything";
  // what to do where the program is not on this machine
  readonly toInstall?: string;
}

export interface Ended {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}

// the program's own end, whatever its status, which the caller judges; one that came to none is an error
export function endOf(who: string, command: string, args: readonly string[], start: Start = {}): Ended {
  const { cwd, env, input, bound, shows, toInstall } = start;
  const { error, signal, status, stdout, stderr } = spawnSync(command, args, {
    encoding: "utf8",
    ...(cwd === undefined ? {} : { cwd }),
    ...(env === undefined ? {} : { env }),
    ...(input === undefined ? {} : { input }),
    ...(bound === undefined ? {} : { timeout: bound }),
    maxBuffer: keptAtMost,
    // at its bound of time or of output; no program started here has anything to put away
    killSignal: "SIGKILL",
    stdio: [
      input === undefined ? "ignore" : "pipe",
      shows === "everything" ? "inherit" : "pipe",
      shows === undefined ? "pipe" : "inherit",
    ],
  });
  const called = `${who}: ${[command, ...args].join(" ")}`;
  if (error !== undefined) {
    const code = "code" in error ? error.code : undefined;
    if (code === "ENOBUFS") {
      throw new Error(
        `${called} printed more than ${String(keptAtMost / 1024 / 1024)} MiB and was ended: ask it for less, or raise keptAtMost in scripts/programs.ts`,
        { cause: error },
      );
    }
    if (code === "ETIMEDOUT") {
      throw new Error(`${called} had not ended after ${String((bound ?? 0) / 1000)}s and was ended`, { cause: error });
    }
    throw new Error(
      `${called} could not be started: ${error.message}${toInstall === undefined ? "" : `: ${toInstall}`}`,
      { cause: error },
    );
  }
  // node gives null for a stream that went to this process's own
  const printed = { stdout: shows === "everything" ? "" : stdout, stderr: shows === undefined ? stderr : "" };
  if (status === null) {
    throw new Error(`${called} was ended by ${String(signal)}${after(printed.stderr)}`);
  }
  return { status, ...printed };
}

// what the program printed, and an error where it failed
export function outputOf(who: string, command: string, args: readonly string[], start: Start = {}): string {
  const { status, stdout, stderr } = endOf(who, command, args, start);
  if (status !== 0) {
    const said = start.shows === undefined ? after(stderr.trim() === "" ? stdout : stderr) : ": its output is above";
    throw new Error(`${who}: ${[command, ...args].join(" ")} ended with status ${String(status)}${said}`);
  }
  return stdout;
}

const after = (printed: string): string => (printed.trim() === "" ? ", saying nothing" : `: ${printed.trim()}`);

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// for a caller that goes on past a failure: what it said, or undefined where there was none
export function failureOf(work: () => unknown): string | undefined {
  try {
    work();
    return undefined;
  } catch (error) {
    return messageOf(error);
  }
}
