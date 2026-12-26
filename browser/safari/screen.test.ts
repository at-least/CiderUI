// How a run gives the Mac's screen back however it ends, on a lock and an appearance of the test's own. Linux has no
// lockf: a program over util-linux's flock takes its words there, so what a run does is tested on both systems.
import assert from "node:assert/strict";
import { ChildProcess, spawnSync } from "node:child_process";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { keptAtMost } from "../../scripts/programs.ts";
import { safariRecord } from "../../scripts/records.ts";
import {
  holdLock,
  logPredicate,
  logsKept,
  logWords,
  macReaders,
  onScreen,
  recordTarget,
  type Screen,
  safariDriven,
  writeLog,
} from "../../scripts/safari.ts";
import { inheritedEnvironment } from "../harness/environment.ts";
import { root } from "../harness/parts.ts";
import { isRunning, scratchDirectory } from "../harness/scratch.ts";

const onMac = process.platform === "darwin";

// flock closes the lock in the command it runs, as lockf does
const flockAsLockf = `#!/bin/sh
shift
if [ "$1" = -t ]; then
  shift 2
  exec flock -n -o "$@"
fi
exec flock -o "$@"
`;

const lockers = [
  { by: "macOS's lockf", skip: !onMac && "/usr/bin/lockf is macOS's own, and this is another system" },
  { by: "flock in lockf's place", skip: onMac && "flock is util-linux's, which macOS has none of" },
] as const;

interface Tried {
  readonly screen: Screen;
  readonly mac: () => string;
}

// a dark Mac that a file stands for, which cannot be made dark again where `stuck`
function darkMac(t: TestContext, stuck = false): Tried {
  const dir = scratchDirectory(t, "ciderui-screen-");
  let lockf = "/usr/bin/lockf";
  if (!onMac) {
    lockf = join(dir, "lockf");
    writeFileSync(lockf, flockAsLockf);
    chmodSync(lockf, 0o755);
  }
  const file = join(dir, "appearance");
  writeFileSync(file, "dark");
  const mac = (): string => readFileSync(file, "utf8");
  const appearance = {
    dark: () => mac() === "dark",
    setDark: (dark: boolean): void => {
      if (dark && stuck) {
        throw new Error("no osascript");
      }
      writeFileSync(file, dark ? "dark" : "light");
    },
  };
  const [lock, marker] = [join(dir, "ui.lock"), join(dir, "marker")];
  return {
    screen: { lockf, lock, marker, appearance, held: "light", owner: "a test", driven: safariDriven },
    mac,
  };
}

// not one of stopSignals, which node's own test runner listens for
const signal = "SIGHUP";
const stop = (): void => {
  process.emit(signal, signal);
};

const thrownBy = async (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => "nothing",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

const unheard = (): void => undefined;

// a run that waits for the lock another holds, what it ends in, and the number of the lockf it started
function waitingRun(
  t: TestContext,
  screen: Screen,
  work: () => Promise<void>,
): { readonly thrown: Promise<string>; readonly lockf: number } {
  const started: ChildProcess[] = [];
  const keep = (message: unknown): void => {
    if (typeof message === "object" && message !== null && "process" in message) {
      assert.ok(message.process instanceof ChildProcess, "node hands no process it started");
      started.push(message.process);
    }
  };
  const said = t.mock.method(console, "error", unheard);
  subscribe("child_process", keep);
  const thrown = thrownBy(onScreen(screen, [signal], work));
  unsubscribe("child_process", keep);
  assert.match(String(said.mock.calls[0]?.arguments[0]), /^safari: waiting for another run on this Mac's screen/);
  const lockf = started.at(-1)?.pid;
  assert.ok(lockf !== undefined, "the run started no lockf");
  // one that a failed assertion leaves would hold the test run open
  t.after(() => {
    if (isRunning(lockf)) {
      process.kill(-lockf, "SIGKILL");
    }
  });
  return { thrown, lockf };
}

test("what is started for a run fails by that run's own name", (t) => {
  const url = (path: string): string => JSON.stringify(pathToFileURL(join(root, "scripts", path)).href);
  const program = `
import { failureOf } from ${url("programs.ts")};
import { deviceRuntime, macScreen, macScreenLocked, onNewSimulator, prepareDevice, safariDriven } from ${url("safari.ts")};
const { appearance } = macScreen({ ...safariDriven, run: "asc" }, "a test", "as it is");
for (const work of [
  () => appearance.dark(),
  () => appearance.setDark(true),
  () => macScreenLocked("asc"),
  () => prepareDevice("ios", "U-1"),
  () => deviceRuntime("ios", "U-1"),
  () => onNewSimulator("tracking", "/s.ts", []),
]) console.log(failureOf(work));`;
  // where none of the programs is, on the Mac too, whose appearance and simulators are left alone
  const env = inheritedEnvironment({ PATH: scratchDirectory(t, "ciderui-no-programs-") });
  const { stdout, stderr } = spawnSync(process.execPath, ["--input-type=module", "-e", program], {
    encoding: "utf8",
    env,
  });
  assert.deepEqual(
    stdout
      .trimEnd()
      .split("\n")
      .map((said) => said.split(" ").slice(0, 2).join(" ")),
    ["asc: osascript", "asc: osascript", "asc: ioreg", "ios: xcrun", "ios: xcrun", "tracking: one-gate"],
    `${stdout}${stderr}`,
  );
});

for (const { by, skip } of lockers) {
  test(`a signal to a run that waits for the screen's lock ends its wait, and nothing is begun once the holder lets go, by ${by}`, {
    skip,
    timeout: 60_000,
  }, async (t) => {
    const { screen, mac } = darkMac(t);
    const other = holdLock(screen, unheard);
    await other.held;
    const begun: string[] = [];
    const run = waitingRun(t, screen, async () => Promise.resolve(void begun.push(mac())));
    stop();
    const thrown = await run.thrown;
    // before the holder lets go: one that waited on would have the lock ahead of the next
    assert.equal(isRunning(run.lockf), false, "the lockf that waited for the stopped run runs on");
    await other.release();
    // the next holder: it has the lock after whatever still waited for it
    const next = holdLock(screen, unheard);
    await next.held;
    await next.release();
    assert.deepEqual(
      { thrown, begun, mac: mac(), marker: existsSync(screen.marker) },
      { thrown: `safari: stopped by ${signal}`, begun: [], mac: "dark", marker: false },
    );
  });

  test(`a lock that a run gets as it is asked to stop is let go, and nothing is begun, by ${by}`, {
    skip,
    timeout: 60_000,
  }, async (t) => {
    const { screen, mac } = darkMac(t);
    const other = holdLock(screen, unheard);
    await other.held;
    const begun: string[] = [];
    const run = waitingRun(t, screen, async () => Promise.resolve(void begun.push(mac())));
    const released = other.release();
    // this process hears nothing meanwhile, neither the run its lock nor the other its end
    const asked = performance.now();
    const holder = (): string => spawnSync("pgrep", ["-P", String(run.lockf)], { encoding: "utf8" }).stdout.trim();
    await new Promise<void>((resolve) => {
      setImmediate(() => {
        while (holder() === "" && performance.now() - asked < 60_000) {
          // until lockf runs its command, which it does once it has the lock
        }
        resolve();
      });
    });
    assert.notEqual(holder(), "", "the run's lockf did not get the lock within 60s");
    stop();
    const thrown = await run.thrown;
    const free = spawnSync(screen.lockf, ["-k", "-t", "0", screen.lock, "/usr/bin/true"]).status;
    await released;
    assert.deepEqual(
      { thrown, free, begun, mac: mac(), marker: existsSync(screen.marker) },
      { thrown: `safari: stopped by ${signal}`, free: 0, begun: [], mac: "dark", marker: false },
    );
  });
}

test("a run whose Mac cannot be made dark again says so after what ended it, the signal or its own failure, with what gives the dark back", async (t) => {
  const ends: readonly [how: string, work: () => Promise<string>, first: string][] = [
    [
      "a signal",
      async () => {
        stop();
        return new Promise(() => {});
      },
      `safari: stopped by ${signal}\n`,
    ],
    ["its own failure", async () => Promise.reject(new Error("safaridriver timed out")), "safaridriver timed out\n"],
    ["its own end", async () => Promise.resolve("read"), ""],
  ];
  t.mock.method(console, "error", unheard);
  for (const [how, work, first] of ends) {
    const { screen, mac } = darkMac(t, true);
    const thrown = await thrownBy(onScreen(screen, [signal], work));
    const kept = `safari: the Mac's appearance is not given back: no osascript: the next run on this screen gives it back, as ${screen.marker} stands`;
    assert.deepEqual([thrown, mac(), existsSync(screen.marker)], [`${first}${kept}`, "light", true], `ended by ${how}`);
  }
});

test("a run stopped by a signal is recorded as stopped by it, the appearance not given back said beside it", async (t) => {
  const { screen } = darkMac(t, true);
  const record = join(scratchDirectory(t, "ciderui-screen-"), "safari.jsonl");
  t.mock.method(console, "error", unheard);
  t.mock.method(console, "log", unheard);
  const checkout = { head: "c0ffee", tree: "7ee", changed: false };
  const thrown = await thrownBy(
    recordTarget({ record, target: "mac", checkout, reads: "no case", now: () => new Date() }, async () =>
      onScreen(screen, [signal], async () => {
        stop();
        return new Promise(() => {});
      }),
    ),
  );
  assert.match(thrown, new RegExp(`^safari: stopped by ${signal}\\nsafari: the Mac's appearance is not given back: `));
  const line: unknown = JSON.parse(readFileSync(record, "utf8"));
  assert.ok(typeof line === "object" && line !== null && "error" in line, "the record holds no error");
  assert.equal(line.error, thrown);
});

test("a run that passed records how the Mac stood before its session, and its work is told when the run began", async (t) => {
  const record = join(scratchDirectory(t, "ciderui-stood-"), "safari.jsonl");
  t.mock.method(console, "log", unheard);
  const now = new Date("2026-01-02T03:04:05.000Z");
  const recorded = { record, target: "mac", reads: "one case", now: () => now } as const;
  const tally = { passed: 1, inPart: 0, failed: 0, failures: [], skips: new Map<string, number>() };
  const before = { load: "0.50, 0.40, 0.30", processes: "none of Safari or safaridriver", registered: "none" };
  await recordTarget({ ...recorded, checkout: { head: "c", tree: "t", changed: false } }, async (started) => {
    assert.equal(started, now);
    return Promise.resolve({ tally, before });
  });
  assert.equal(
    readFileSync(record, "utf8"),
    '{"started":"2026-01-02T03:04:05.000Z","head":"c","tree":"t","changed":false,"target":"mac","seconds":0,"passed":1,"inPart":0,"failed":0,"skipped":{},"failures":[],"before":{"load":"0.50, 0.40, 0.30","processes":"none of Safari or safaridriver","registered":"none"}}\n',
  );
});

test("the macOS log of a session is asked for in whole seconds that hold it, and stands beside safari.jsonl by its run's start", () => {
  assert.deepEqual(logWords(new Date(1_767_323_045_900), new Date(1_767_323_076_100)), [
    "show",
    "--start",
    "@1767323045",
    "--end",
    "@1767323077",
    "--info",
    "--debug",
    "--style",
    "compact",
    "--predicate",
    logPredicate,
  ]);
  assert.equal(
    macReaders("safari", new Date("2026-01-02T03:04:05.000Z")).logFile,
    join(dirname(safariRecord), "safari-logs", "2026-01-02T03:04:05.000Z.log"),
  );
});

test("a log goes into its file past what this process takes of a program, the oldest files going first, and one that fails leaves what it wrote", (t) => {
  const said = t.mock.method(console, "error", unheard);
  const dir = scratchDirectory(t, "ciderui-logs-");
  const logs = join(dir, "logs");
  mkdirSync(logs);
  for (let at = 1; at <= logsKept; at += 1) {
    const old = join(logs, `old-${String(at)}.log`);
    writeFileSync(old, "");
    utimesSync(old, at, at);
  }
  const program = join(dir, "log");
  const write = (script: string): void => {
    writeFileSync(program, `#!/bin/sh\n${script}\n`);
    chmodSync(program, 0o755);
  };
  write('printf "%s|" "$@"; head -c "$2" /dev/zero');
  const file = join(logs, "new one.log");
  writeLog("safari", file, ["a word", String(keptAtMost + 1)], program);
  assert.equal(statSync(file).size, `a word|${String(keptAtMost + 1)}|`.length + keptAtMost + 1);
  assert.deepEqual([readdirSync(logs).length, existsSync(join(logs, "old-1.log"))], [logsKept, false]);
  assert.ok(existsSync(join(logs, "old-2.log")), "a file that is not the oldest went");
  assert.equal(
    said.mock.calls[0]?.arguments[0],
    `safari: writing the macOS log of the session to ${file}, for 300s at most`,
  );
  write("echo a line; echo no access >&2; exit 64");
  assert.throws(() => {
    writeLog("tracking", file, [], program);
  }, /^Error: tracking: \/bin\/sh .* ended with status 64: no access$/);
  assert.equal(readFileSync(file, "utf8"), "a line\n");
});
