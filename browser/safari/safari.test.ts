import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import type { PageReading, Reading } from "../../reference/press/ios.ts";
import { iosPress } from "../../reference/press/ios-records.ts";
import {
  type Appearance,
  deviceFlag,
  holdLight,
  holdLock,
  lockedFor,
  lockedScreen,
  onScreen,
  parseArguments,
  recordTarget,
  restoreLeft,
  safariDriven,
  safariLine,
  screenLockPath,
  simulatorWords,
  stopSignals,
} from "../../scripts/safari.ts";
import { call } from "../harness/driver.ts";
import { inheritedEnvironment } from "../harness/environment.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { watch } from "../harness/watched.ts";
import { recordedPressBound, screenLocked, skipLines, type Tally } from "./safari.ts";

test("a run refuses a locked screen, read off ioreg", () => {
  for (const [ioreg, locked] of [
    ["<key>CGSSessionScreenIsLocked</key>\n\t\t<true/>", true],
    ["<key>CGSSessionScreenIsLocked</key>\n\t\t<false/>", false],
    ["<key>IOConsoleLocked</key><false/>", false],
  ] as const) {
    assert.equal(screenLocked(ioreg), locked, ioreg);
  }
});

test("a function is sent as its source called on its argument's JSON, which a page runs alone", () => {
  const sent = call((x: { a: string }) => `${x.a}!`, { a: "b" });
  assert.match(sent, /\)\(\{"a":"b"\}\)$/);
  assert.equal(runInNewContext(sent), "b!");
  assert.equal(runInNewContext(call(() => 1, undefined)), 1);
});

// an appearance a file holds, so no test switches the Mac's own
function fileAppearance(path: string): Appearance {
  return {
    dark: () => readFileSync(path, "utf8") === "dark",
    setDark: (dark) => {
      writeFileSync(path, dark ? "dark" : "light");
    },
  };
}

const lockf = "/usr/bin/lockf";

function free(lock: string): boolean {
  return spawnSync(lockf, ["-k", "-t", "0", lock, "/usr/bin/true"]).status === 0;
}

// lockf's holder ends once the pipe of the process it holds for closes, a moment after, which lockf itself waits for
function freed(lock: string): boolean {
  return spawnSync(lockf, ["-k", "-t", "60", lock, "/usr/bin/true"]).status === 0;
}

const scratch = (context: TestContext): string => scratchDirectory(context, "ciderui-safari-");

test("the screen's lock holds off another holder until released, saying it waits while another holds it", async (context) => {
  const lock = join(scratch(context), "ui.lock");
  const waited: string[] = [];
  const screen = { lockf, lock, driven: safariDriven };
  const first = holdLock(screen, (line) => {
    waited.push(line);
  });
  await first.held;
  assert.equal(waited.length, 0, "a run waited on a free lock");
  assert.equal(free(lock), false, "lockf took the lock a run holds");
  let settled = false;
  const second = holdLock(screen, (line) => {
    waited.push(line);
  });
  const secondHeld = second.held.then(() => {
    settled = true;
  });
  // the waiting line is the second holder's attempt refused: until the first releases, it holds nothing
  assert.match(waited.join(), /waiting for another run on this Mac's screen/);
  assert.equal(settled, false, "a second holder took the lock the first holds");
  await first.release();
  await secondHeld;
  await second.release();
  assert.ok(free(lock), "the lock is still held once each holder released it");
});

test("a dark Mac is held light and given back, and a light one is not switched", (context) => {
  const dir = scratch(context);
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  writeFileSync(mac, "dark");
  const giveBack = holdLight(marker, fileAppearance(mac), "run one");
  assert.equal(readFileSync(mac, "utf8"), "light");
  assert.ok(existsSync(marker), "no marker while the Mac is held light");
  giveBack();
  assert.equal(readFileSync(mac, "utf8"), "dark");
  assert.equal(existsSync(marker), false, "the marker outlives the appearance given back");
  writeFileSync(mac, "light");
  holdLight(marker, fileAppearance(mac), "run two")();
  assert.equal(readFileSync(mac, "utf8"), "light");
  assert.equal(existsSync(marker), false, "a light Mac's run left a marker");
});

test("a dark Mac held light leaves a marker naming the run, and with no marker nothing is given back", (context) => {
  const dir = scratch(context);
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  writeFileSync(mac, "dark");
  holdLight(marker, fileAppearance(mac), "npm run safari, pid 7");
  assert.equal(readFileSync(marker, "utf8"), "npm run safari, pid 7\n");
  writeFileSync(mac, "light");
  rmSync(marker);
  assert.equal(restoreLeft(marker, fileAppearance(mac)), false, "restoreLeft gave back a dark that no marker tells of");
  assert.equal(readFileSync(mac, "utf8"), "light", "a Mac no run left light was switched dark");
});

test("a run is stopped by SIGINT and SIGTERM alone, a locked screen named with what it blocks", () => {
  assert.deepEqual(stopSignals, ["SIGINT", "SIGTERM"]);
  assert.equal(
    lockedScreen,
    "the screen is locked: Safari draws no frame and takes no input until it is unlocked and shown",
  );
  assert.equal(
    lockedFor("Google Chrome"),
    "the screen is locked: Google Chrome draws no frame and takes no input until it is unlocked and shown",
  );
});

test("a run killed outright releases the screen's lock, and the next run gives back the dark it left light", async (context) => {
  const dir = scratch(context);
  const lock = join(dir, "ui.lock");
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  writeFileSync(mac, "dark");
  const module = pathToFileURL(join(root, "scripts", "safari.ts")).href;
  const run = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { readFileSync, writeFileSync } from "node:fs";
      import { holdLight, holdLock, safariDriven } from ${JSON.stringify(module)};
      const { LOCK, MARKER, MAC } = process.env;
      await holdLock({ lockf: ${JSON.stringify(lockf)}, lock: LOCK, driven: safariDriven }, () => {}).held;
      holdLight(MARKER, { dark: () => readFileSync(MAC, "utf8") === "dark", setDark: (dark) => writeFileSync(MAC, dark ? "dark" : "light") }, "killed");
      console.log("switched");
      setInterval(() => {}, 1000);`,
    ],
    { env: inheritedEnvironment({ LOCK: lock, MARKER: marker, MAC: mac }), stdio: ["ignore", "pipe", "pipe"] },
  );
  // a run a failed assertion leaves running would hold the test run open
  context.after(() => run.kill("SIGKILL"));
  await watch(run).says("switched");
  run.kill("SIGKILL");
  assert.ok(freed(lock), "the lock is held after its run was killed");
  assert.equal(readFileSync(mac, "utf8"), "light");
  assert.ok(existsSync(marker), "a run killed left no marker");
  const during = await onScreen(
    {
      lockf,
      lock,
      marker,
      appearance: fileAppearance(mac),
      held: "light",
      owner: "the next run",
      driven: safariDriven,
    },
    [],
    async () => Promise.resolve(readFileSync(mac, "utf8")),
  );
  assert.equal(during, "light", "the next run holds the Mac light");
  assert.equal(readFileSync(mac, "utf8"), "dark", "the dark the killed run took is not given back");
  writeFileSync(marker, "an iPhone run's start");
  assert.ok(
    restoreLeft(marker, fileAppearance(mac)),
    "restoreLeft took no marker of an iPhone run's start for one left",
  );
  assert.equal(existsSync(marker), false, "the marker outlives the dark given back");
});

test("a run stopped by a signal ends its session, gives the Mac's dark back and releases the screen's lock", async (context) => {
  const dir = scratch(context);
  const lock = join(dir, "ui.lock");
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  const ended = join(dir, "ended");
  writeFileSync(mac, "dark");
  const module = pathToFileURL(join(root, "scripts", "safari.ts")).href;
  const run = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { readFileSync, writeFileSync } from "node:fs";
      import { onScreen, safariDriven, stopSignals } from ${JSON.stringify(module)};
      const { LOCK, MARKER, MAC } = process.env;
      const appearance = { dark: () => readFileSync(MAC, "utf8") === "dark", setDark: (dark) => writeFileSync(MAC, dark ? "dark" : "light") };
      await onScreen({ lockf: ${JSON.stringify(lockf)}, lock: LOCK, marker: MARKER, appearance, held: "light", owner: "stopped", driven: safariDriven }, stopSignals, async (held) => {
        await held.session(async () => "a session", async (session) => writeFileSync(process.env.ENDED, session));
        console.log("switched");
        return new Promise(() => setInterval(() => {}, 1000));
      });`,
    ],
    {
      env: inheritedEnvironment({ LOCK: lock, MARKER: marker, MAC: mac, ENDED: ended }),
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  // a run a failed assertion leaves running would hold the test run open
  context.after(() => run.kill("SIGKILL"));
  const watched = watch(run);
  await watched.says("switched");
  assert.equal(readFileSync(mac, "utf8"), "light", "the run did not hold the Mac light");
  assert.equal(free(lock), false, "the run did not hold the screen's lock");
  run.kill("SIGTERM");
  assert.equal(await watched.ends(), 1, watched.printed());
  assert.match(watched.printed(), /safari: stopped by SIGTERM/);
  assert.ok(existsSync(ended), "the stopped run did not end its session");
  assert.equal(readFileSync(mac, "utf8"), "dark", "the stopped run did not give the dark back");
  assert.equal(existsSync(marker), false, "the stopped run left its marker");
  assert.ok(freed(lock), "the stopped run left the lock held");
});

test("an iPhone run gives back the dark a killed Mac run left light, holds the lock, and holds nothing light", async (context) => {
  const dir = scratch(context);
  const lock = join(dir, "ui.lock");
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  writeFileSync(mac, "light");
  writeFileSync(marker, "a Mac run killed outright");
  const seen = await onScreen(
    {
      lockf,
      lock,
      marker,
      appearance: fileAppearance(mac),
      held: "as it is",
      owner: "an iPhone run",
      driven: safariDriven,
    },
    [],
    async () => Promise.resolve({ mac: readFileSync(mac, "utf8"), marker: existsSync(marker), held: !free(lock) }),
  );
  assert.deepEqual(seen, { mac: "dark", marker: false, held: true });
  assert.equal(readFileSync(mac, "utf8"), "dark");
  assert.ok(free(lock), "the iPhone run left the lock held");
});

test("a run's report lists every reason by count", () => {
  const lines = skipLines(
    new Map([
      ["a hover", 3],
      ["a window", 1],
      ["a Tab", 7],
    ]),
  );
  assert.deepEqual(lines, ["safari: 7 not read: a Tab", "safari: 3 not read: a hover", "safari: 1 not read: a window"]);
});

test("the screen's lock is the one the mini's xcodebuild takes", () => {
  assert.equal(screenLockPath, join(homedir(), "Library", "Caches", "macos-ui-tests.lock"));
});

test("npm run safari reads the Mac then the iPhone, --mac or --ios one alone, and refuses another option", () => {
  assert.deepEqual(parseArguments([]), { targets: ["mac", "ios"], parts: "every part" });
  assert.deepEqual(parseArguments(["pill-button", "--ios"]), { targets: ["ios"], parts: ["pill-button"] });
  assert.deepEqual(parseArguments(["--mac", "pill-button", "text-field"]), {
    targets: ["mac"],
    parts: ["pill-button", "text-field"],
  });
  assert.throws(() => parseArguments(["--mac", "--ios"]), /--mac and --ios together: write neither to read both/);
  assert.throws(() => parseArguments(["--iphone"]), /no option --iphone: write --mac, --ios or neither/);
  assert.throws(() => parseArguments(["--iphone", "-v"]), /^Error: safari: no option --iphone, -v: /);
});

test("a run on the iPhone one-gate simulator gave is the iPhone's alone, and no other names a device", () => {
  assert.deepEqual(parseArguments([`${deviceFlag}U-1`, "pill-button"]), {
    targets: ["ios"],
    parts: ["pill-button"],
    device: "U-1",
  });
  assert.throws(() => parseArguments(["--mac", `${deviceFlag}U-1`]), /names the iPhone of an --ios run/);
  assert.throws(() => parseArguments([deviceFlag]), /names the iPhone of an --ios run/);
  assert.throws(() => parseArguments([`${deviceFlag}U-1`, "--ios", `${deviceFlag}U-2`]), {
    message: `safari: ${deviceFlag}<udid> names the iPhone of an --ios run, which one-gate simulator gives it: it names one, and here are ${deviceFlag}U-1 and ${deviceFlag}U-2: run it without them`,
  });
});

test("an --ios run without an iPhone runs again under one-gate simulator, which makes the iPhone and hands its id", () => {
  assert.deepEqual(simulatorWords("/node", "/s.ts", ["pill-button"]), [
    "simulator",
    "iPhone 17e",
    "newest",
    "--",
    "/node",
    "/s.ts",
    `${deviceFlag}{udid}`,
    "pill-button",
  ]);
});

test("a target's line holds its commit, its tree and its tally with each skip's count, or the refusal or the error that ended it", () => {
  const run = {
    started: "2026-01-02T03:04:05.000Z",
    checkout: { head: "c0ffee", tree: "7ee", changed: true },
    target: "ios",
    seconds: 61.5,
  } as const;
  const tally = {
    passed: 9,
    inPart: 2,
    failed: 1,
    failures: ["✘ [safari ios] btn hover", "no frame"],
    skips: new Map([["a hover", 3]]),
  };
  const common = {
    started: "2026-01-02T03:04:05.000Z",
    head: "c0ffee",
    tree: "7ee",
    changed: true,
    target: "ios",
    seconds: 61.5,
  };
  assert.deepEqual(safariLine({ ...run, outcome: { tally } }), {
    ...common,
    passed: 9,
    inPart: 2,
    failed: 1,
    skipped: { "a hover": 3 },
    failures: ["✘ [safari ios] btn hover", "no frame"],
  });
  assert.match(JSON.stringify(safariLine({ ...run, outcome: { tally } })), /"skipped":\{"a hover":3\}/);
  assert.deepEqual(safariLine({ ...run, outcome: { refused: lockedScreen } }), { ...common, refused: lockedScreen });
  assert.deepEqual(safariLine({ ...run, target: "mac", outcome: { error: "safaridriver timed out" } }), {
    ...common,
    target: "mac",
    error: "safaridriver timed out",
  });
});

test("each target's run appends its line, a tally's, a locked screen's or a thrown error's, passes where a case was read and none failed, and the error is thrown on", async (context) => {
  const record = join(scratch(context), "safari.jsonl");
  const run = {
    record,
    target: "mac",
    checkout: { head: "c0ffee", tree: "7ee", changed: false },
    reads: "2 cases",
    now: () => new Date(),
  } as const;
  const tally = (passed: number, failed: number, inPart = 0): Tally => ({
    passed,
    inPart,
    failed,
    failures: [],
    skips: new Map<string, number>(),
  });
  assert.equal(
    await recordTarget(run, async () => Promise.resolve({ tally: tally(2, 0) })),
    true,
    "2 passed, 0 failed",
  );
  assert.equal(
    await recordTarget(run, async () => Promise.resolve({ tally: tally(2, 1) })),
    false,
    "2 passed, 1 failed",
  );
  assert.equal(
    await recordTarget(run, async () => Promise.resolve({ tally: tally(0, 0) })),
    false,
    "a run that read no case",
  );
  assert.equal(
    await recordTarget(run, async () => Promise.resolve({ tally: tally(0, 0, 3) })),
    true,
    "a run that read each case in part",
  );
  assert.equal(
    await recordTarget(run, async () => Promise.resolve({ refused: lockedScreen })),
    false,
    "a locked screen",
  );
  const timeout = new Error("safaridriver did not answer in 120s");
  await assert.rejects(
    recordTarget({ ...run, target: "ios" }, async () => Promise.reject(timeout)),
    (error) => error === timeout,
  );
  const lines = readFileSync(record, "utf8").trimEnd().split("\n");
  assert.deepEqual(
    lines.map((line) =>
      line.replace(/"started":"[^"]+Z","head":"c0ffee","tree":"7ee","changed":false,|"seconds":[\d.]+,/g, ""),
    ),
    [
      '{"target":"mac","passed":2,"inPart":0,"failed":0,"skipped":{},"failures":[]}',
      '{"target":"mac","passed":2,"inPart":0,"failed":1,"skipped":{},"failures":[]}',
      '{"target":"mac","passed":0,"inPart":0,"failed":0,"skipped":{},"failures":[]}',
      '{"target":"mac","passed":0,"inPart":3,"failed":0,"skipped":{},"failures":[]}',
      `{"target":"mac","refused":${JSON.stringify(lockedScreen)}}`,
      '{"target":"ios","error":"safaridriver did not answer in 120s"}',
    ],
  );
});

test("a target's record holds when its run started and the seconds it took, to a tenth", async (context) => {
  const record = join(scratch(context), "safari.jsonl");
  let time = new Date("2026-01-02T03:04:05.000Z");
  const run = {
    record,
    target: "mac",
    checkout: { head: "c", tree: "t", changed: false },
    reads: "2 cases",
    now: () => time,
  } as const;
  await recordTarget(run, async () => {
    time = new Date("2026-01-02T03:05:06.460Z");
    return Promise.resolve({ refused: lockedScreen });
  });
  assert.equal(
    readFileSync(record, "utf8"),
    `{"started":"2026-01-02T03:04:05.000Z","head":"c","tree":"t","changed":false,"target":"mac","seconds":61.5,"refused":${JSON.stringify(lockedScreen)}}\n`,
  );
});

test("a target whose record cannot be written is refused naming the file, the error that ended the run said with it", async (context) => {
  const dir = scratch(context);
  writeFileSync(join(dir, "file"), "");
  const run = {
    record: join(dir, "file", "safari.jsonl"),
    target: "mac",
    checkout: { head: "c", tree: "t", changed: false },
    reads: "2 cases",
    now: () => new Date(),
  } as const;
  await assert.rejects(
    recordTarget(run, async () => Promise.reject(new Error("safaridriver did not answer in 120s"))),
    /^Error: safaridriver did not answer in 120s\nthe run's record was not written to .*file\/safari\.jsonl: /,
  );
  await assert.rejects(
    recordTarget(run, async () => Promise.resolve({ refused: lockedScreen })),
    /^Error: the run's record was not written to .*file\/safari\.jsonl: /,
  );
});

test("a touch press is judged within the longest span apple.com's pills were held drawing no :active, and a record of none drawn so gives none", () => {
  const state = (active: boolean): Reading["held"] => ({ styles: {}, active, hover: false });
  const reading = (heldMs: number, active = false): Reading => ({
    html: "a",
    hit: true,
    rest: state(false),
    held: state(active),
    heldMs,
    lifted: state(false),
  });
  const page = (probes: Record<string, (Reading | null)[]>): PageReading => ({
    url: "u",
    handlers: [],
    readBy: {},
    probes,
  });
  assert.deepEqual(
    recordedPressBound({
      "control-silent": page({ button: [reading(9000)] }),
      store: page({ button: [reading(410), null, reading(450)], "button.secondary": [reading(900, true)] }),
    }),
    { ms: 450 },
  );
  assert.match(
    JSON.stringify(recordedPressBound({ store: page({ button: [reading(900, true), null] }) })),
    /holds no span a finger was down before its read/,
  );
  assert.ok(
    "ms" in recordedPressBound(iosPress.pages),
    "the record holds no span apple.com's pills were held drawing no :active",
  );
});
