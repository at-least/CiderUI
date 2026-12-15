import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import {
  type Appearance,
  bootsDevice,
  chooseDevice,
  deviceName,
  holdDevice,
  holdLight,
  holdLock,
  lockedScreen,
  onScreen,
  parseArguments,
  parseSimctl,
  recordTarget,
  restoreLeft,
  type SimRuntime,
  safariLine,
  screenLockPath,
  stopSignals,
} from "../../scripts/safari.ts";
import { call } from "../harness/driver.ts";
import { inheritedEnvironment } from "../harness/environment.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { screenLocked, skipLines, type Tally } from "./safari.ts";

test("a run refuses a locked screen, read off ioreg", () => {
  assert.equal(screenLocked("<key>CGSSessionScreenIsLocked</key>\n\t\t<true/>"), true);
  assert.equal(screenLocked("<key>CGSSessionScreenIsLocked</key>\n\t\t<false/>"), false);
  assert.equal(screenLocked("<key>IOConsoleLocked</key><false/>"), false);
});

test("a function is sent as its source called on its argument's JSON, which a page runs alone", () => {
  const sent = call((x: { a: string }) => `${x.a}!`, { a: "b" });
  assert.match(sent, /\)\(\{"a":"b"\}\)$/);
  assert.equal(runInNewContext(sent), "b!");
  assert.equal(runInNewContext(call(() => 1, undefined)), 1);
});

test("the simulator's device is this checkout's own, named for its folder", () => {
  assert.equal(deviceName("/Volumes/projects/CiderUI"), "ciderui-CiderUI");
  assert.equal(deviceName("/Volumes/projects/CiderUI/.claude/worktrees/tables"), "ciderui-tables");
});

const simctl = {
  devices: {
    "com.apple.CoreSimulator.SimRuntime.iOS-27-0": [
      { name: "ciderui-CiderUI", udid: "OLD", state: "Shutdown", isAvailable: true },
    ],
    "com.apple.CoreSimulator.SimRuntime.iOS-27-2": [
      { name: "ciderui-CiderUI", udid: "NEW", state: "Booted", isAvailable: true },
      { name: "ciderui-other", udid: "GONE", state: "Shutdown", isAvailable: false },
    ],
    "com.apple.CoreSimulator.SimRuntime.iOS-26-5": [
      { name: "ciderui-other", udid: "REMOVED", state: "Shutdown", isAvailable: true },
    ],
  },
  runtimes: [
    { identifier: "com.apple.CoreSimulator.SimRuntime.iOS-27-2", platform: "iOS", version: "27.2", isAvailable: true },
    { identifier: "com.apple.CoreSimulator.SimRuntime.iOS-27-0", platform: "iOS", version: "27.0", isAvailable: true },
    { identifier: "com.apple.CoreSimulator.SimRuntime.iOS-26-5", platform: "iOS", version: "26.5", isAvailable: false },
    {
      identifier: "com.apple.CoreSimulator.SimRuntime.watchOS-27-2",
      platform: "watchOS",
      version: "28.0",
      isAvailable: true,
    },
  ],
};

test("the checkout's device is the newest iOS runtime's of its name, available, else one is created there", () => {
  const listed = parseSimctl(simctl);
  assert.deepEqual(chooseDevice(listed, "ciderui-CiderUI"), {
    device: { name: "ciderui-CiderUI", udid: "NEW", state: "Booted", isAvailable: true },
  });
  assert.deepEqual(chooseDevice(listed, "ciderui-other"), { create: "com.apple.CoreSimulator.SimRuntime.iOS-27-2" });
  assert.throws(() => parseSimctl({ devices: {} }), /wrote no devices and runtimes/);
  assert.throws(() => parseSimctl({ devices: { x: [{ name: "a" }] }, runtimes: [] }), /wrote no udid/);
  assert.throws(() => chooseDevice(parseSimctl({ devices: {}, runtimes: [] }), "a"), /no iOS simulator runtime/);
});

test("simctl's list is read field by field: a list or a field of another shape is refused, a device of no list none", () => {
  for (const json of [null, "devices", { devices: null, runtimes: [] }, { devices: {}, runtimes: {} }]) {
    assert.throws(() => parseSimctl(json), /^Error: safari: xcrun simctl list --json wrote no devices and runtimes$/);
  }
  assert.throws(
    () => parseSimctl({ devices: {}, runtimes: [{ identifier: "r", platform: "iOS", version: 27 }] }),
    /^Error: safari: xcrun simctl list --json wrote no version where a device or a runtime has one$/,
  );
  const listed = parseSimctl({
    devices: { r: "not a list", s: [{ name: "a", udid: "U", state: "Shutdown" }] },
    runtimes: [{ identifier: "r", platform: "iOS", version: "27.2" }],
  });
  assert.deepEqual(listed.devices.get("r"), []);
  assert.deepEqual(listed.devices.get("s"), [{ name: "a", udid: "U", state: "Shutdown", isAvailable: false }]);
  assert.deepEqual(listed.runtimes, [{ identifier: "r", platform: "iOS", version: "27.2", isAvailable: false }]);
});

test("the newest runtime is the highest version read as numbers, and one of no devices is passed over", () => {
  const runtime = (version: string): SimRuntime => ({
    identifier: `iOS-${version}`,
    platform: "iOS",
    version,
    isAvailable: true,
  });
  const device = { name: "ciderui-CiderUI", udid: "OLD", state: "Shutdown", isAvailable: true };
  const listed = {
    devices: new Map([["iOS-27.9", [device]]]),
    runtimes: [runtime("27.9"), runtime("27.10")],
  };
  assert.deepEqual(chooseDevice(listed, "ciderui-CiderUI"), { device });
  assert.deepEqual(chooseDevice(listed, "ciderui-other"), { create: "iOS-27.10" });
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

function free(lock: string): boolean {
  return spawnSync("/usr/bin/lockf", ["-k", "-t", "0", lock, "/usr/bin/true"]).status === 0;
}

// lockf's holder ends once the pipe of the process it holds for closes, a moment after
async function freed(lock: string): Promise<boolean> {
  for (let tries = 0; tries < 50; tries += 1) {
    if (free(lock)) {
      return true;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  }
  return false;
}

const scratch = (context: TestContext): string => scratchDirectory(context, "ciderui-safari-");

test("the screen's lock holds off another holder until released, saying it waits while another holds it", async (context) => {
  const lock = join(scratch(context), "ui.lock");
  const waited: string[] = [];
  const release = await holdLock(lock, (line) => {
    waited.push(line);
  });
  assert.equal(waited.length, 0, "a run waited on a free lock");
  assert.equal(free(lock), false, "lockf took the lock a run holds");
  let settled = false;
  const second = holdLock(lock, (line) => {
    waited.push(line);
  }).then((releaseSecond) => {
    settled = true;
    return releaseSecond;
  });
  // the waiting line is the second holder's attempt refused: until the first releases, it holds nothing
  assert.match(waited.join(), /waiting for another run on this Mac's screen/);
  assert.equal(settled, false, "a second holder took the lock the first holds");
  await release();
  await (await second)();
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
  assert.equal(existsSync(marker), false);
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
  assert.equal(restoreLeft(marker, fileAppearance(mac)), false);
  assert.equal(readFileSync(mac, "utf8"), "light", "a Mac no run left light was switched dark");
});

test("a run is stopped by SIGINT and SIGTERM alone, a locked screen named with what it blocks", () => {
  assert.deepEqual(stopSignals, ["SIGINT", "SIGTERM"]);
  assert.equal(
    lockedScreen,
    "the screen is locked: Safari draws no frame and takes no input until it is unlocked and shown",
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
      import { holdLight, holdLock } from ${JSON.stringify(module)};
      const { LOCK, MARKER, MAC } = process.env;
      await holdLock(LOCK, () => {});
      holdLight(MARKER, { dark: () => readFileSync(MAC, "utf8") === "dark", setDark: (dark) => writeFileSync(MAC, dark ? "dark" : "light") }, "killed");
      console.log("switched");
      setInterval(() => {}, 1000);`,
    ],
    { env: inheritedEnvironment({ LOCK: lock, MARKER: marker, MAC: mac }), stdio: ["ignore", "pipe", "inherit"] },
  );
  // a run a failed assertion leaves running would hold the test run open
  context.after(() => run.kill("SIGKILL"));
  await new Promise<void>((resolve, reject) => {
    run.stdout.once("data", () => {
      resolve();
    });
    run.once("exit", (code) => {
      reject(new Error(`the run exited ${String(code)} before it switched`));
    });
  });
  run.kill("SIGKILL");
  assert.ok(await freed(lock), "the lock is held after its run was killed");
  assert.equal(readFileSync(mac, "utf8"), "light");
  assert.ok(existsSync(marker), "a run killed left no marker");
  const during = await onScreen(
    { lock, marker, appearance: fileAppearance(mac), held: "light", owner: "the next run" },
    [],
    async () => Promise.resolve(readFileSync(mac, "utf8")),
  );
  assert.equal(during, "light", "the next run holds the Mac light");
  assert.equal(readFileSync(mac, "utf8"), "dark", "the dark the killed run took is not given back");
  writeFileSync(marker, "an iPhone run's start");
  assert.ok(restoreLeft(marker, fileAppearance(mac)), "not so: restoreLeft(marker, fileAppearance(mac))");
  assert.equal(existsSync(marker), false);
});

test("a run stopped by a signal gives the Mac's dark back and releases the screen's lock", async (context) => {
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
      import { onScreen, stopSignals } from ${JSON.stringify(module)};
      const { LOCK, MARKER, MAC } = process.env;
      const appearance = { dark: () => readFileSync(MAC, "utf8") === "dark", setDark: (dark) => writeFileSync(MAC, dark ? "dark" : "light") };
      await onScreen({ lock: LOCK, marker: MARKER, appearance, held: "light", owner: "stopped" }, stopSignals, () => {
        console.log("switched");
        return new Promise(() => setInterval(() => {}, 1000));
      });`,
    ],
    { env: inheritedEnvironment({ LOCK: lock, MARKER: marker, MAC: mac }), stdio: ["ignore", "pipe", "inherit"] },
  );
  // a run a failed assertion leaves running would hold the test run open
  context.after(() => run.kill("SIGKILL"));
  const exited = new Promise<number | null>((resolve) => {
    run.once("exit", resolve);
  });
  await new Promise<void>((resolve) => {
    run.stdout.once("data", () => {
      resolve();
    });
  });
  assert.equal(readFileSync(mac, "utf8"), "light", "the run did not hold the Mac light");
  assert.equal(free(lock), false, "the run did not hold the screen's lock");
  run.kill("SIGTERM");
  assert.equal(await exited, 1);
  assert.equal(readFileSync(mac, "utf8"), "dark", "the stopped run did not give the dark back");
  assert.equal(existsSync(marker), false, "the stopped run left its marker");
  assert.ok(await freed(lock), "the stopped run left the lock held");
});

test("an iPhone run gives back the dark a killed Mac run left light, holds the lock, and holds nothing light", async (context) => {
  const dir = scratch(context);
  const lock = join(dir, "ui.lock");
  const marker = join(dir, "marker");
  const mac = join(dir, "appearance");
  writeFileSync(mac, "light");
  writeFileSync(marker, "a Mac run killed outright");
  const seen = await onScreen(
    { lock, marker, appearance: fileAppearance(mac), held: "as it is", owner: "an iPhone run" },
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

test("a target's line holds its commit, its tree and its tally with each skip's count, or the refusal or the error that ended it", () => {
  const run = {
    started: "2026-01-02T03:04:05.000Z",
    checkout: { head: "c0ffee", tree: "7ee", changed: true },
    target: "ios",
    seconds: 61.5,
  } as const;
  const tally = {
    passed: 9,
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

test("each target's run appends its line, a tally's, a locked screen's or a thrown error's, and the error is thrown on", async (context) => {
  const record = join(scratch(context), "safari.jsonl");
  const run = { record, target: "mac", checkout: { head: "c0ffee", tree: "7ee", changed: false } } as const;
  const tally = (failed: number): Tally => ({ passed: 2, failed, failures: [], skips: new Map<string, number>() });
  assert.equal(await recordTarget(run, async () => Promise.resolve({ tally: tally(0) })), true);
  assert.equal(await recordTarget(run, async () => Promise.resolve({ tally: tally(1) })), false);
  assert.equal(await recordTarget(run, async () => Promise.resolve({ refused: lockedScreen })), false);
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
      '{"target":"mac","passed":2,"failed":0,"skipped":{},"failures":[]}',
      '{"target":"mac","passed":2,"failed":1,"skipped":{},"failures":[]}',
      `{"target":"mac","refused":${JSON.stringify(lockedScreen)}}`,
      '{"target":"ios","error":"safaridriver did not answer in 120s"}',
    ],
  );
});

test("a target's record holds the seconds its run took, to a tenth", async (context) => {
  const record = join(scratch(context), "safari.jsonl");
  const run = { record, target: "mac", checkout: { head: "c", tree: "t", changed: false } } as const;
  await recordTarget(run, async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    return { refused: lockedScreen };
  });
  assert.match(readFileSync(record, "utf8"), /"seconds":0\.[23],/);
});

test("a target whose record cannot be written is refused naming the file, the error that ended the run said with it", async (context) => {
  const dir = scratch(context);
  writeFileSync(join(dir, "file"), "");
  const run = {
    record: join(dir, "file", "safari.jsonl"),
    target: "mac",
    checkout: { head: "c", tree: "t", changed: false },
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

test("a run boots the device unless it was booted before, which it leaves on", () => {
  const device = { name: "ciderui-CiderUI", udid: "U", isAvailable: true };
  assert.equal(bootsDevice({ device: { ...device, state: "Booted" } }), false, "a device booted before is someone's");
  assert.equal(bootsDevice({ device: { ...device, state: "Shutdown" } }), true, "a device shut down is booted");
  assert.equal(bootsDevice({ create: "iOS-27-2" }), true, "a device created is booted");
});

test("the device is given back however the work ended: done, failed, or stopped by a signal's process.exit", async () => {
  const listeners = process.listenerCount("exit");
  const given: string[] = [];
  const giveBack = (udid: string) => (): void => {
    given.push(udid);
  };
  assert.equal(await holdDevice("A", giveBack("A"), async () => Promise.resolve(1)), 1);
  await assert.rejects(
    holdDevice("B", giveBack("B"), async () => Promise.reject(new Error("failed"))),
    /failed/,
  );
  await holdDevice("C", giveBack("C"), async () => {
    // what process.exit runs, which onScreen's signal handler calls before any finally could
    const onExit = process.listeners("exit").at(-1);
    assert.ok(onExit !== undefined, "an exit listener gives the device back while the work runs");
    onExit.call(process, 1);
    return Promise.resolve(1);
  });
  assert.deepEqual(given, ["A", "B", "C", "C"], "each work's device, a failed one's too, and on exit");
  assert.equal(process.listenerCount("exit"), listeners, "no exit listener is left behind");
});
