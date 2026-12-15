// npm run safari -- [--mac | --ios] [<part>...] (decision 66): a locked screen's Safari draws no frame and takes no input
import { spawn, spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { refuseStale } from "../browser/harness/built.ts";
import { root } from "../browser/harness/parts.ts";
import type { PlannedLook } from "../browser/harness/plan.ts";
import { type Parts, tables } from "../browser/harness/tables.ts";
import { runSafari, screenLocked, skipLines, type Tally, type Target } from "../browser/safari/safari.ts";
import { runDist } from "./dist.ts";
import { type Checkout, readCheckout } from "./pw.ts";
import { appendRecord, safariRecord } from "./records.ts";

// a device of this checkout's own: one another checkout boots or erases would be taken from under a run
export function deviceName(checkout: string): string {
  return `ciderui-${basename(checkout)}`;
}

// an iPhone that lays out 390px wide, apple.com's phone width
const deviceType = "com.apple.CoreSimulator.SimDeviceType.iPhone-17e";

function run(command: string, args: readonly string[]): string {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`safari: ${command} ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

interface SimDevice {
  readonly name: string;
  readonly udid: string;
  readonly state: string;
  readonly isAvailable: boolean;
}

export interface SimRuntime {
  readonly identifier: string;
  readonly platform: string;
  readonly version: string;
  readonly isAvailable: boolean;
}

interface Simctl {
  readonly devices: ReadonlyMap<string, readonly SimDevice[]>;
  readonly runtimes: readonly SimRuntime[];
}

function field(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }
  const read: unknown = Reflect.get(value, key);
  return read;
}

function text(value: unknown, key: string): string {
  const read = field(value, key);
  if (typeof read !== "string") {
    throw new Error(`safari: xcrun simctl list --json wrote no ${key} where a device or a runtime has one`);
  }
  return read;
}

export function parseSimctl(json: unknown): Simctl {
  const devices = field(json, "devices");
  const runtimes = field(json, "runtimes");
  if (typeof devices !== "object" || devices === null || !Array.isArray(runtimes)) {
    throw new Error("safari: xcrun simctl list --json wrote no devices and runtimes");
  }
  const lists: [string, unknown][] = Object.entries(devices);
  const listed: unknown[] = runtimes;
  return {
    devices: new Map(
      lists.map(([runtime, list]) => [
        runtime,
        items(list).map(
          (one): SimDevice => ({
            name: text(one, "name"),
            udid: text(one, "udid"),
            state: text(one, "state"),
            isAvailable: field(one, "isAvailable") === true,
          }),
        ),
      ]),
    ),
    runtimes: listed.map(
      (one): SimRuntime => ({
        identifier: text(one, "identifier"),
        platform: text(one, "platform"),
        version: text(one, "version"),
        isAvailable: field(one, "isAvailable") === true,
      }),
    ),
  };
}

function items(list: unknown): unknown[] {
  return Array.isArray(list) ? list : [];
}

function newer(a: SimRuntime, b: SimRuntime): number {
  return b.version.localeCompare(a.version, "en", { numeric: true });
}

// a device of a removed runtime is not available
export function chooseDevice(
  listed: Simctl,
  name: string,
): { readonly device: SimDevice } | { readonly create: string } {
  const runtimes = listed.runtimes.filter((one) => one.platform === "iOS" && one.isAvailable).toSorted(newer);
  for (const runtime of runtimes) {
    const device = listed.devices.get(runtime.identifier)?.find((one) => one.name === name && one.isAvailable);
    if (device !== undefined) {
      return { device };
    }
  }
  const newest = runtimes[0];
  if (newest === undefined) {
    throw new Error("safari: no iOS simulator runtime is installed (Xcode's Settings, Components)");
  }
  return { create: newest.identifier };
}

// a run that boots the device shuts it down when it ends, however it ended; one booted before it is left on, as
// someone else's
export function bootsDevice(chosen: ReturnType<typeof chooseDevice>): boolean {
  return !("device" in chosen) || chosen.device.state !== "Booted";
}

// the work runs on the device, then what the device was given back is given back: one this run booted is shut down,
// failed or stopped by a signal (whose handler's process.exit runs the exit listener), a SIGKILL alone leaving it on
export async function holdDevice<T>(
  udid: string,
  giveBack: () => void,
  work: (udid: string) => Promise<T>,
): Promise<T> {
  process.once("exit", giveBack);
  try {
    return await work(udid);
  } finally {
    process.off("exit", giveBack);
    giveBack();
  }
}

// the checkout's iPhone, booted and set for Safari's automation, light for the work's length (decision 35)
export async function onDevice<T>(checkout: string, work: (udid: string) => Promise<T>): Promise<T> {
  const name = deviceName(checkout);
  const listed: unknown = JSON.parse(run("xcrun", ["simctl", "list", "--json", "devices", "runtimes"]));
  const chosen = chooseDevice(parseSimctl(listed), name);
  const udid =
    "device" in chosen
      ? chosen.device.udid
      : run("xcrun", ["simctl", "create", name, deviceType, chosen.create]).trim();
  const bootedHere = bootsDevice(chosen);
  if (bootedHere) {
    run("xcrun", ["simctl", "boot", udid]);
  }
  const appearance = bootedHere ? "light" : run("xcrun", ["simctl", "ui", udid, "appearance"]).trim();
  return holdDevice(
    udid,
    () => {
      giveBackDevice(udid, bootedHere ? { shutDown: true } : { appearance });
    },
    async () => {
      run("xcrun", ["simctl", "ui", udid, "appearance", "light"]);
      const automation = ["com.apple.mobilesafari", "RemoteAutomationEnabled", "-bool", "true"];
      run("xcrun", ["simctl", "spawn", udid, "defaults", "write", ...automation]);
      return work(udid);
    },
  );
}

// logged, not thrown, so the error that ended the run stays the one it reports
function giveBackDevice(udid: string, back: { readonly shutDown: true } | { readonly appearance: string }): void {
  const args = "shutDown" in back ? ["shutdown", udid] : ["ui", udid, "appearance", back.appearance];
  const result = spawnSync("xcrun", ["simctl", ...args], { encoding: "utf8" });
  if (result.status !== 0) {
    console.error(
      `safari: xcrun simctl ${args.join(" ")} failed, so the simulator is left as the run set it: ${result.stderr.trim()}`,
    );
  }
}

const appearanceScript = 'tell application "System Events" to tell appearance preferences to';

export interface Appearance {
  dark: () => boolean;
  setDark: (dark: boolean) => void;
}

const macAppearance: Appearance = {
  dark: () => run("osascript", ["-e", `${appearanceScript} get dark mode`]).trim() === "true",
  setDark: (dark) => {
    run("osascript", ["-e", `${appearanceScript} set dark mode to ${String(dark)}`]);
  },
};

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

// a child lockf holds it until this process's pipe to it closes, so a SIGKILL releases it too; in a process group of
// its own, so a ^C does not end it before this run's handler has given the appearance back
export async function holdLock(path: string, waiting: (line: string) => void): Promise<() => Promise<void>> {
  if (spawnSync("/usr/bin/lockf", ["-k", "-t", "0", path, "/usr/bin/true"]).status !== 0) {
    waiting(`safari: waiting for another run on this Mac's screen to finish (${path}: macOS UI tests share it)`);
  }
  const holder = spawn("/usr/bin/lockf", ["-k", path, "/bin/sh", "-c", "echo held; exec cat >/dev/null"], {
    detached: true,
    stdio: ["pipe", "pipe", "inherit"],
  });
  const exited = new Promise<void>((resolve) => {
    holder.once("exit", () => {
      resolve();
    });
  });
  await new Promise<void>((resolve, reject) => {
    holder.stdout.once("data", () => {
      resolve();
    });
    holder.once("error", reject);
    holder.once("exit", (code) => {
      reject(new Error(`safari: lockf ${path} exited ${String(code)} before it held the lock`));
    });
  });
  return async () => {
    holder.stdin.end();
    await exited;
  };
}

interface Screen {
  readonly lock: string;
  readonly marker: string;
  readonly appearance: Appearance;
  readonly held: "light" | "as it is";
  readonly owner: string;
}

// not Safari's user agent, which names a frozen iOS version
export function deviceRuntime(udid: string): string {
  return run("xcrun", ["simctl", "getenv", udid, "SIMULATOR_RUNTIME_VERSION"]).trim();
}

export const stopSignals: readonly NodeJS.Signals[] = ["SIGINT", "SIGTERM"];

// handed to onScreen's work alone, so only a caller holding the screen's lock drives Safari
const heldScreen: unique symbol = Symbol("held screen");
export interface HeldScreen {
  readonly [heldScreen]: true;
}

export async function onScreen<T>(
  screen: Screen,
  exitOn: readonly NodeJS.Signals[],
  work: (held: HeldScreen) => Promise<T>,
): Promise<T> {
  const release = await holdLock(screen.lock, (line) => {
    console.error(line);
  });
  let giveBack = (): void => undefined;
  // exiting closes the pipe to the lock's holder, which releases it
  const stop = (): void => {
    giveBack();
    process.exit(1);
  };
  for (const signal of exitOn) {
    process.once(signal, stop);
  }
  try {
    restoreLeft(screen.marker, screen.appearance);
    if (screen.held === "light") {
      giveBack = holdLight(screen.marker, screen.appearance, screen.owner);
    }
    return await work({ [heldScreen]: true });
  } finally {
    giveBack();
    for (const signal of exitOn) {
      process.off(signal, stop);
    }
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
  console.log(
    `safari ${target}: ${String(tally.passed)} passed, ${String(tally.failed)} failed, ${String(skipped)} skipped in ${seconds.toFixed(0)}s`,
  );
}

export function macScreen(owner: string, held: Screen["held"]): Screen {
  return { lock: screenLockPath, marker: appearanceMarker, appearance: macAppearance, held, owner };
}

export function macScreenLocked(): boolean {
  return screenLocked(run("ioreg", ["-n", "Root", "-d1", "-a"]));
}

export const lockedScreen =
  "the screen is locked: Safari draws no frame and takes no input until it is unlocked and shown";

interface Arguments {
  readonly targets: readonly Target[];
  readonly parts: Parts;
}

export function parseArguments(args: readonly string[]): Arguments {
  const flags = args.filter((arg) => arg.startsWith("-"));
  const unknown = flags.filter((flag) => flag !== "--mac" && flag !== "--ios");
  if (unknown.length > 0) {
    throw new Error(`safari: no option ${unknown.join(", ")}: write --mac, --ios or neither (both, the Mac first)`);
  }
  if (flags.includes("--mac") && flags.includes("--ios")) {
    throw new Error("safari: --mac and --ios together: write neither to read both");
  }
  const only = (["mac", "ios"] as const).filter((target) => flags.includes(`--${target}`));
  const targets: Target[] = only.length === 0 ? ["mac", "ios"] : [...only];
  const [first, ...rest] = args.filter((arg) => !arg.startsWith("-"));
  return { targets, parts: first === undefined ? "every part" : [first, ...rest] };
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
}

// the target's own result is said before its line is appended, so a record not written hides neither
export async function recordTarget(recorded: Recorded, work: () => Promise<Ran>): Promise<boolean> {
  const started = new Date();
  let outcome: Outcome;
  let thrown: unknown;
  try {
    outcome = await work();
  } catch (error) {
    thrown = error;
    outcome = { error: error instanceof Error ? error.message : String(error) };
  }
  const seconds = Math.round((Date.now() - started.getTime()) / 100) / 10;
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
  return "tally" in outcome && outcome.tally.failed === 0;
}

async function runTarget(target: Target, looks: readonly PlannedLook[], checkout: Checkout): Promise<boolean> {
  const screen = macScreen(
    `npm run safari in ${root}, pid ${String(process.pid)}`,
    target === "mac" ? "light" : "as it is",
  );
  return recordTarget({ record: safariRecord, target, checkout }, async () =>
    onScreen(screen, stopSignals, async (held) =>
      macScreenLocked()
        ? { refused: lockedScreen }
        : {
            tally:
              target === "mac"
                ? await runSafari(held, { target }, looks)
                : await onDevice(root, async (device) => runSafari(held, { target, device }, looks)),
          },
    ),
  );
}

if (import.meta.main) {
  try {
    const { targets, parts } = parseArguments(process.argv.slice(2));
    const looks = await tables(parts).catch((error: unknown) => {
      throw new Error(`safari: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    });
    runDist();
    refuseStale();
    const checkout = readCheckout("safari");
    let passed = true;
    for (const target of targets) {
      passed = (await runTarget(target, looks, checkout)) && passed;
    }
    process.exit(passed ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
