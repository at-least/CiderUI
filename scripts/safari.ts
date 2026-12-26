// npm run safari -- [--mac | --ios] [<part>...] (decision 66): a locked screen's Safari draws no frame and takes no input
import { spawn } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { refuseStale } from "../browser/harness/built.ts";
import { root } from "../browser/harness/parts.ts";
import type { PlannedLook } from "../browser/harness/plan.ts";
import { type Parts, readLookFiles, tables } from "../browser/harness/tables.ts";
import { runSafari, screenLocked, skipLines, type Tally, type Target } from "../browser/safari/safari.ts";
import { runDist } from "./dist.ts";
import { macRefusal } from "./mac.ts";
import { endOf, failureOf, messageOf, outputOf } from "./programs.ts";
import { type Checkout, readCheckout } from "./pw.ts";
import { appendRecord, safariRecord } from "./records.ts";

// an iPhone that lays out 390px wide, apple.com's phone width
export const simulatorDevice = "iPhone 17e";

// the simulator's id a run on the iPhone is given: `one-gate simulator` makes the device for that run alone and
// deletes it after, however the run ended
export const deviceFlag = "--ios-device=";

const deviceIsGiven = (who: string): string =>
  `${who}: ${deviceFlag}<udid> names the iPhone of an --ios run, which one-gate simulator gives it`;

// the iPhone `one-gate simulator` gave this run, if it was given one: every script that runs on an iPhone asks here
export function givenDevice(who: string, args: readonly string[]): string | undefined {
  const given = args.filter((arg) => arg.startsWith(deviceFlag));
  if (given.length > 1) {
    throw new Error(`${deviceIsGiven(who)}: it names one, and here are ${given.join(" and ")}: run it without them`);
  }
  const device = given[0]?.slice(deviceFlag.length);
  if (device === "") {
    throw new Error(`${deviceIsGiven(who)}: run it without the flag`);
  }
  return device;
}

export function simulatorWords(node: string, script: string, args: readonly string[]): string[] {
  return ["simulator", simulatorDevice, "newest", "--", node, script, `${deviceFlag}{udid}`, ...args];
}

// the script again under `one-gate simulator`, which hands it the new iPhone's id: whether that run passed. `who`, here and
// below, is the name of the run that calls, with which a failure of what is started for it begins
export function onNewSimulator(who: string, script: string, args: readonly string[]): boolean {
  const { status } = endOf(who, "one-gate", simulatorWords(process.execPath, script, args), {
    cwd: root,
    shows: "everything",
    toInstall: "install OneGate's one-gate on PATH",
  });
  return status === 0;
}

// a case reads a light page, as Playwright's are (the console follows the system's appearance, decision 35), in a
// Safari that takes automation
export function prepareDevice(who: string, udid: string): void {
  outputOf(who, "xcrun", ["simctl", "ui", udid, "appearance", "light"]);
  outputOf(who, "xcrun", [
    "simctl",
    "spawn",
    udid,
    "defaults",
    "write",
    "com.apple.mobilesafari",
    "RemoteAutomationEnabled",
    "-bool",
    "true",
  ]);
}

const appearanceScript = 'tell application "System Events" to tell appearance preferences to';

export interface Appearance {
  dark: () => boolean;
  setDark: (dark: boolean) => void;
}

const macAppearance = (who: string): Appearance => ({
  dark: () => outputOf(who, "osascript", ["-e", `${appearanceScript} get dark mode`]).trim() === "true",
  setDark: (dark) => {
    outputOf(who, "osascript", ["-e", `${appearanceScript} set dark mode to ${String(dark)}`]);
  },
});

// left by a run killed (SIGKILL) while it held a dark Mac light, so the next run gives the dark back first
const appearanceMarker = join(homedir(), "Library", "Caches", "ciderui-safari-dark-mode");

export function restoreLeft(marker: string, appearance: Appearance): boolean {
  if (!existsSync(marker)) {
    return false;
  }
  appearance.setDark(true);
  rmSync(marker);
  return true;
}

export function holdLight(marker: string, appearance: Appearance, owner: string): () => void {
  if (!appearance.dark()) {
    return () => undefined;
  }
  writeFileSync(marker, `${owner}\n`);
  appearance.setDark(false);
  return () => {
    restoreLeft(marker, appearance);
  };
}

// the lock every project's macOS UI tests take (the mini's xcodebuild, by lockf): XCUITest clicks the one screen, a
// run switches the Mac's appearance, and a Safari session quits a Safari another runs
export const screenLockPath = join(homedir(), "Library", "Caches", "macos-ui-tests.lock");

// what a run drives on the screen, for the words it is told by
export interface Driven {
  // the run's name, which its lines on the screen, the lock and its end begin with
  readonly run: string;
  readonly program: string;
  // what may run on where a session's end failed or did not come, and what to do about it
  readonly left: string;
}

export const safariDriven: Driven = {
  run: "safari",
  program: "Safari",
  left: "safaridriver may run on, and hold Safari from the next run: look with pgrep -l safaridriver",
};

export interface Screen {
  // macOS's lockf, or a program that takes its words
  readonly lockf: string;
  readonly lock: string;
  readonly marker: string;
  readonly appearance: Appearance;
  readonly held: "light" | "as it is";
  readonly owner: string;
  readonly driven: Driven;
}

interface ScreenLock {
  // once lockf has the lock; rejected where lockf ended before
  readonly held: Promise<void>;
  // ends the hold, or the wait for it, and comes back once lockf has gone
  readonly release: () => Promise<void>;
}

// a child lockf holds it until this process's pipe to it closes, so a SIGKILL releases it too; in a process group of
// its own, so a ^C does not end it before this run's handler has given the appearance back
export function holdLock(
  { lockf, lock, driven }: Pick<Screen, "lockf" | "lock" | "driven">,
  waiting: (line: string) => void,
): ScreenLock {
  if (endOf(driven.run, lockf, ["-k", "-t", "0", lock, "/usr/bin/true"]).status !== 0) {
    waiting(`${driven.run}: waiting for another run on this Mac's screen to finish (${lock}: macOS UI tests share it)`);
  }
  const holder = spawn(lockf, ["-k", lock, "/bin/sh", "-c", "echo held; exec cat >/dev/null"], {
    detached: true,
    stdio: ["pipe", "pipe", "inherit"],
  });
  const held = Promise.withResolvers<undefined>();
  const gone = Promise.withResolvers<undefined>();
  let holds = false;
  holder.stdout.once("data", () => {
    holds = true;
    held.resolve(undefined);
  });
  holder.once("error", held.reject);
  // it comes after the error of one that could not be started too
  holder.once("close", (code) => {
    held.reject(new Error(`${driven.run}: lockf ${lock} exited ${String(code)} before it held the lock`));
    gone.resolve(undefined);
  });
  return {
    held: held.promise,
    release: async () => {
      holder.stdin.end();
      // one that waits for the lock reads no end of its pipe
      if (!holds) {
        holder.kill();
      }
      await gone.promise;
    },
  };
}

// not Safari's user agent, which names a frozen iOS version
export function deviceRuntime(who: string, udid: string): string {
  return outputOf(who, "xcrun", ["simctl", "getenv", udid, "SIMULATOR_RUNTIME_VERSION"]).trim();
}

export const stopSignals: readonly NodeJS.Signals[] = ["SIGINT", "SIGTERM"];

// handed to onScreen's work alone, so only a caller holding the screen's lock drives Safari
const heldScreen: unique symbol = Symbol("held screen");
export interface HeldScreen {
  readonly [heldScreen]: true;
  // the session `open` makes, which a signal to the run ends by `end`; refused once one came
  session: <S>(open: () => Promise<S>, end: (session: S) => Promise<void>) => Promise<S>;
}

// ms a run asked to stop gives its session's end: a command under way is answered first, and safaridriver then ends
const sessionEndBound = 15_000;

// the screen as a run holds it, and what ends the session that is open on it, or being opened, once and for all
export function heldSessions(
  driven: Driven,
  bound = sessionEndBound,
): {
  readonly held: HeldScreen;
  readonly end: () => Promise<void>;
} {
  let ending: Promise<void> | undefined;
  const none = async (): Promise<void> => Promise.resolve();
  let endLast = none;
  const held: HeldScreen = {
    [heldScreen]: true,
    session: async (open, end) => {
      if (ending !== undefined) {
        throw new Error(`${driven.run}: no session is opened, as the run was asked to stop`);
      }
      const opened = open();
      // one that does not open says itself what became of its program, which no end is asked of
      endLast = async () =>
        opened.then(end, (error: unknown) => {
          console.error(`${driven.run}: the session being opened did not open: ${messageOf(error)}`);
        });
      try {
        return await opened;
      } catch (error) {
        endLast = none;
        throw error;
      }
    },
  };
  const endInTime = async (): Promise<void> => {
    const late = new AbortController();
    const ended = await Promise.race([
      endLast().then(
        () => "",
        (error: unknown) => `failed: ${messageOf(error)}`,
      ),
      setTimeout(bound, `had not come after ${String(bound / 1000)}s`, { signal: late.signal }),
    ]);
    late.abort();
    if (ended !== "") {
      console.error(`${driven.run}: the end of its session ${ended}: ${driven.left}`);
    }
  };
  return { held, end: async () => (ending ??= endInTime()) };
}

// the work, which a signal ends: what it holds is given back, its session ended, and it fails naming the signal, so its
// caller records that end as any other. Each later signal is heard too, as npm hands on the one a terminal gave the run
// already, and one that nobody listened for would end the program with the session open
export async function untilStopped<T>(
  signals: readonly NodeJS.Signals[],
  driven: Driven,
  giveBack: () => void,
  work: (held: HeldScreen) => Promise<T>,
): Promise<T> {
  const { held, end } = heldSessions(driven);
  const stopped = Promise.withResolvers<never>();
  let stopping: Promise<never> | undefined;
  const stop = (signal: NodeJS.Signals): void => {
    if (stopping !== undefined) {
      console.error(`${driven.run}: ${signal}: the run is ending already`);
      return;
    }
    console.error(`${driven.run}: ${signal}: ending its session, then the run`);
    const kept = failureOf(giveBack);
    if (kept !== undefined) {
      console.error(`${driven.run}: the appearance is not given back yet: ${kept}`);
    }
    stopping = end().then(() => {
      throw new Error(`${driven.run}: stopped by ${signal}`);
    });
    void stopping.catch(stopped.reject);
  };
  for (const signal of signals) {
    process.on(signal, stop);
  }
  try {
    return await Promise.race([work(held), stopped.promise]);
  } finally {
    try {
      // the work may fail, or end, as its session does: the run was stopped all the same
      await stopping;
    } finally {
      for (const signal of signals) {
        process.off(signal, stop);
      }
    }
  }
}

// the work on the screen this run holds. The error that ended it, the signal's among them, stands first in what is thrown,
// and an appearance that could not be given back is said after it
export async function onScreen<T>(
  screen: Screen,
  exitOn: readonly NodeJS.Signals[],
  work: (held: HeldScreen) => Promise<T>,
): Promise<T> {
  const { driven } = screen;
  let giveBack = (): void => undefined;
  let release = async (): Promise<void> => Promise.resolve();
  let stopped = false;
  const onHeld = async (held: HeldScreen): Promise<T> => {
    const lock = holdLock(screen, (line) => {
      console.error(line);
    });
    ({ release } = lock);
    await lock.held;
    // the lock may come as the signal does, when nobody is left to give back what is begun here
    if (stopped) {
      throw new Error(`${driven.run}: nothing is begun on the screen, as the run was asked to stop`);
    }
    restoreLeft(screen.marker, screen.appearance);
    if (screen.held === "light") {
      giveBack = holdLight(screen.marker, screen.appearance, screen.owner);
    }
    return work(held);
  };
  const atStop = (): void => {
    stopped = true;
    giveBack();
  };
  try {
    const [ended] = await Promise.allSettled([untilStopped(exitOn, driven, atStop, onHeld)]);
    const kept = failureOf(() => {
      giveBack();
    });
    if (kept !== undefined) {
      const said = `${driven.run}: the Mac's appearance is not given back: ${kept}: the next run on this screen gives it back, as ${screen.marker} stands`;
      throw ended.status === "rejected"
        ? new Error(`${messageOf(ended.reason)}\n${said}`, { cause: ended.reason })
        : new Error(said);
    }
    if (ended.status === "rejected") {
      throw ended.reason;
    }
    return ended.value;
  } finally {
    await release();
  }
}

function report(target: Target, tally: Tally, seconds: number): void {
  for (const line of tally.failures) {
    console.log(line);
  }
  for (const line of skipLines(tally.skips)) {
    console.log(line);
  }
  const skipped = [...tally.skips.values()].reduce((a, b) => a + b, 0);
  const inPart = tally.inPart === 0 ? "" : `, ${String(tally.inPart)} read in part`;
  console.log(
    `safari ${target}: ${String(tally.passed)} passed${inPart}, ${String(tally.failed)} failed, ${String(skipped)} skipped in ${seconds.toFixed(0)}s`,
  );
}

export function macScreen(driven: Driven, owner: string, held: Screen["held"]): Screen {
  return {
    lockf: "/usr/bin/lockf",
    lock: screenLockPath,
    marker: appearanceMarker,
    appearance: macAppearance(driven.run),
    held,
    owner,
    driven,
  };
}

export function macScreenLocked(who: string): boolean {
  return screenLocked(outputOf(who, "ioreg", ["-n", "Root", "-d1", "-a"]));
}

export function lockedFor(program: string): string {
  return `the screen is locked: ${program} draws no frame and takes no input until it is unlocked and shown`;
}

export const lockedScreen = lockedFor(safariDriven.program);

interface Arguments {
  readonly device?: string;
  readonly targets: readonly Target[];
  readonly parts: Parts;
}

export function parseArguments(args: readonly string[]): Arguments {
  const flags = args.filter((arg) => arg.startsWith("-"));
  const device = givenDevice(safariDriven.run, flags);
  const unknown = flags.filter((flag) => flag !== "--mac" && flag !== "--ios" && !flag.startsWith(deviceFlag));
  if (unknown.length > 0) {
    throw new Error(`safari: no option ${unknown.join(", ")}: write --mac, --ios or neither (both, the Mac first)`);
  }
  if (flags.includes("--mac") && flags.includes("--ios")) {
    throw new Error("safari: --mac and --ios together: write neither to read both");
  }
  if (device !== undefined && flags.includes("--mac")) {
    throw new Error(deviceIsGiven(safariDriven.run));
  }
  // the iPhone given is an --ios run's
  const only: Target[] =
    device === undefined ? (["mac", "ios"] as const).filter((target) => flags.includes(`--${target}`)) : ["ios"];
  const targets: Target[] = only.length === 0 ? ["mac", "ios"] : [...only];
  const [first, ...rest] = args.filter((arg) => !arg.startsWith("-"));
  const parts: Parts = first === undefined ? "every part" : [first, ...rest];
  return device === undefined ? { targets, parts } : { targets, parts, device };
}

function refuseUnknownParts(parts: Parts): void {
  try {
    readLookFiles(parts);
  } catch (error) {
    throw new Error(`safari: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

type Ran = { readonly tally: Tally } | { readonly refused: string };

type Outcome = Ran | { readonly error: string };

interface TargetRun {
  readonly started: string;
  readonly checkout: Checkout;
  readonly target: Target;
  readonly seconds: number;
  readonly outcome: Outcome;
}

export function safariLine(ran: TargetRun): object {
  const { outcome } = ran;
  return {
    started: ran.started,
    ...ran.checkout,
    target: ran.target,
    seconds: ran.seconds,
    ...("tally" in outcome
      ? {
          passed: outcome.tally.passed,
          inPart: outcome.tally.inPart,
          failed: outcome.tally.failed,
          skipped: Object.fromEntries(outcome.tally.skips),
          failures: outcome.tally.failures,
        }
      : outcome),
  };
}

interface Recorded {
  readonly record: string;
  readonly target: Target;
  readonly checkout: Checkout;
  // what the run reads, for its first line
  readonly reads: string;
  // read as the run starts and as it ends, for the line's start and its seconds
  readonly now: () => Date;
}

// the target's own result is said before its line is appended, so a record not written hides neither
export async function recordTarget(recorded: Recorded, work: () => Promise<Ran>): Promise<boolean> {
  const started = recorded.now();
  const { head, tree, changed } = recorded.checkout;
  console.log(
    `safari ${recorded.target}: begins: ${recorded.reads}, at ${head} (tree ${tree}, ${changed ? "not " : ""}HEAD's); its end is appended to ${recorded.record}`,
  );
  let outcome: Outcome;
  let thrown: unknown;
  try {
    outcome = await work();
  } catch (error) {
    thrown = error;
    outcome = { error: error instanceof Error ? error.message : String(error) };
  }
  const seconds = Math.round((recorded.now().getTime() - started.getTime()) / 100) / 10;
  if ("tally" in outcome) {
    report(recorded.target, outcome.tally, seconds);
  } else if ("refused" in outcome) {
    console.error(`safari: ${outcome.refused}`);
  }
  const line = safariLine({
    started: started.toISOString(),
    checkout: recorded.checkout,
    target: recorded.target,
    seconds,
    outcome,
  });
  if ("error" in outcome) {
    try {
      appendRecord(recorded.record, line);
    } catch (unwritten) {
      throw new Error(`${outcome.error}\n${unwritten instanceof Error ? unwritten.message : String(unwritten)}`, {
        cause: unwritten,
      });
    }
    throw thrown;
  }
  appendRecord(recorded.record, line);
  console.log(`safari ${recorded.target}: recorded as the last line of ${recorded.record}`);
  if (!("tally" in outcome) || outcome.tally.failed > 0) {
    return false;
  }
  if (outcome.tally.passed + outcome.tally.inPart === 0) {
    console.error(`safari ${recorded.target}: refused: no case was read, for the reasons above`);
    return false;
  }
  return true;
}

async function runTarget(
  target: Target,
  device: string | undefined,
  looks: readonly PlannedLook[],
  checkout: Checkout,
): Promise<boolean> {
  const screen = macScreen(
    safariDriven,
    `npm run safari in ${root}, pid ${String(process.pid)}`,
    target === "mac" ? "light" : "as it is",
  );
  const cases = looks.reduce((sum, look) => sum + look.cases.length, 0);
  const reads = `${String(cases)} cases of ${String(looks.length)} look tables`;
  return recordTarget({ record: safariRecord, target, checkout, reads, now: () => new Date() }, async () =>
    onScreen(screen, stopSignals, async (held) => {
      if (macScreenLocked(safariDriven.run)) {
        return { refused: lockedScreen };
      }
      if (device === undefined) {
        return { tally: await runSafari(held, { target: "mac" }, looks) };
      }
      prepareDevice(safariDriven.run, device);
      return { tally: await runSafari(held, { target: "ios", device }, looks) };
    }),
  );
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const { targets, parts, device } = parseArguments(args);
    // before the system: the command to run on the Mac is one the Mac takes, and no iPhone is made for a name of no part
    refuseUnknownParts(parts);
    const refusal = macRefusal(
      "safari: Safari is read on macOS alone, on the Mac and on an iPhone's simulator",
      ["npm run safari", ...(args.length > 0 ? ["--", ...args] : [])].join(" "),
      process.platform,
    );
    if (refusal !== undefined) {
      throw new Error(refusal);
    }
    const here = targets.includes("mac") || device !== undefined;
    const looks = here
      ? await tables(parts).catch((error: unknown) => {
          throw new Error(`safari: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
        })
      : [];
    if (here) {
      runDist();
      refuseStale();
    }
    const checkout = readCheckout("safari");
    let passed = true;
    for (const target of targets) {
      const ran =
        target === "ios" && device === undefined
          ? onNewSimulator(
              safariDriven.run,
              import.meta.filename,
              args.filter((arg) => arg !== "--ios"),
            )
          : await runTarget(target, device, looks, checkout);
      passed = ran && passed;
    }
    process.exit(passed ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
