import assert from "node:assert/strict";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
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
  lockedScreen,
  onScreen,
  parseArguments,
  recordTarget,
  restoreLeft,
  safariLine,
  screenLockPath,
  simulatorWords,
  stopSignals,
} from "../../scripts/safari.ts";
import { call, WindowRefused } from "../harness/driver.ts";
import { inheritedEnvironment } from "../harness/environment.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import {
  type Browser,
  type CaseReading,
  commandBound,
  openWebDriver,
  readEachCase,
  recordedPressBound,
  safariDriver,
  screenLocked,
  sessionsOf,
  skipLines,
  type Tally,
} from "./safari.ts";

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
  // a run that ends before it switched would leave this waiting for a line it never prints
  await new Promise<void>((resolve, reject) => {
    run.stdout.once("data", () => {
      resolve();
    });
    void exited.then((code) => {
      reject(new Error(`the run exited ${String(code)} before it switched`));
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

test("a run on the iPhone onegate simulator gave is the iPhone's alone, and no other names a device", () => {
  assert.deepEqual(parseArguments([`${deviceFlag}U-1`, "pill-button"]), {
    targets: ["ios"],
    parts: ["pill-button"],
    device: "U-1",
  });
  assert.throws(() => parseArguments(["--mac", `${deviceFlag}U-1`]), /names the iPhone of an --ios run/);
  assert.throws(() => parseArguments([deviceFlag]), /names the iPhone of an --ios run/);
});

test("an --ios run without an iPhone runs again under onegate simulator, which makes the iPhone and hands its id", () => {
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
  const run = {
    record,
    target: "mac",
    checkout: { head: "c0ffee", tree: "7ee", changed: false },
    now: () => new Date(),
  } as const;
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

test("a target's record holds when its run started and the seconds it took, to a tenth", async (context) => {
  const record = join(scratch(context), "safari.jsonl");
  let time = new Date("2026-01-02T03:04:05.000Z");
  const run = {
    record,
    target: "mac",
    checkout: { head: "c", tree: "t", changed: false },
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

test("a touch press is judged within the longest span apple.com's pills were held drawing no :active, and a record without spans gives none", () => {
  const state = (active: boolean): Reading["held"] => ({ styles: {}, active, hover: false });
  const reading = (heldMs: number | undefined, active = false): Reading => ({
    html: "a",
    hit: true,
    rest: state(false),
    held: state(active),
    ...(heldMs === undefined ? {} : { heldMs }),
    lifted: state(false),
  });
  const page = (probes: Record<string, (Reading | null)[]>): PageReading => ({ url: "u", handlers: [], probes });
  assert.deepEqual(
    recordedPressBound({
      "control-silent": page({ button: [reading(9000)] }),
      store: page({ button: [reading(410), null, reading(450)], "button.secondary": [reading(900, true)] }),
    }),
    { ms: 450 },
  );
  assert.match(
    JSON.stringify(recordedPressBound({ store: page({ button: [reading(undefined)] }) })),
    /holds no span a finger was down before its read/,
  );
  assert.ok(
    "ms" in recordedPressBound(iosPress.pages),
    "the record holds no span apple.com's pills were held drawing no :active",
  );
});

// A WebDriver server of the test's own, in place of safaridriver: it hands out sessions, keeps whether each has a
// finger down, and answers no actions command while `stall` is set
interface StandIn {
  readonly log: string[];
  // the window every size asked for comes out as, with no toolbar
  readonly state: { stall: boolean; window: readonly [number, number] };
  readonly asked: { readonly actions: number };
  // a session's opener for readEachCase, its command bound `timeout` ms
  open: (timeout: number) => () => Promise<Browser>;
}

async function standInDriver(t: TestContext): Promise<StandIn> {
  const log: string[] = [];
  const fingerDown = new Map<string, boolean>();
  const unanswered: ServerResponse[] = [];
  const asked = { actions: 0 };
  let made = 0;
  const state: StandIn["state"] = { stall: false, window: [0, 0] };
  const address = { port: 0 };
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    request.on("end", () => {
      const answer = (value: unknown): void => {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ value }));
      };
      const [, , session, command] = (request.url ?? "").split("/");
      if (request.method === "POST" && session === undefined) {
        made += 1;
        // WebdriverIO keeps the ids of the sessions it ended for the whole process: another test's s1 would be one
        const id = `${String(address.port)}-s${String(made)}`;
        fingerDown.set(id, false);
        log.push(`made ${id}`);
        answer({ sessionId: id, capabilities: { browserName: "safari" } });
        return;
      }
      const id = session ?? "";
      if (request.method === "DELETE" && command === undefined) {
        log.push(`ended ${id}`);
        answer(null);
        return;
      }
      if (command === "actions" && request.method === "POST") {
        asked.actions += 1;
        if (state.stall) {
          unanswered.push(response);
          return;
        }
        log.push(`${id} actions, finger ${fingerDown.get(id) === true ? "down" : "up"} before`);
        if (body.includes("pointerDown")) {
          fingerDown.set(id, true);
        }
        if (body.includes("pointerUp")) {
          fingerDown.set(id, false);
        }
        answer(null);
        return;
      }
      if (command === "actions" && request.method === "DELETE") {
        fingerDown.set(id, false);
        answer(null);
        return;
      }
      if (command === "execute") {
        answer(body.includes("outerHeight") ? 0 : state.window);
        return;
      }
      // what else WebdriverIO asks (the window's handle, once a session is made) has no bearing here
      answer(command === "window" ? "w1" : null);
    });
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => {
    for (const response of unanswered) {
      response.destroy();
    }
    server.closeAllConnections();
    server.close();
  });
  const listening = server.address();
  assert.ok(
    listening !== null && typeof listening !== "string",
    `the stand-in driver listens at ${JSON.stringify(listening)}`,
  );
  address.port = listening.port;
  // the run's bound, its time shortened so a test waits it out
  const open = (timeout: number) => async (): Promise<Browser> =>
    openWebDriver(
      { ...commandBound, connectionRetryTimeout: timeout },
      { hostname: "127.0.0.1", port: address.port, path: "/", capabilities: { browserName: "safari" } },
    );
  return { log, state, asked, open };
}

const touch = (action: "pointerDown" | "pointerMove"): Parameters<Browser["performActions"]>[0] => [
  {
    type: "pointer",
    id: "cui-pointer",
    parameters: { pointerType: "touch" as const },
    actions: [action === "pointerDown" ? { type: action, button: 0 } : { type: action, x: 1, y: 1, duration: 0 }],
  },
];

test("on the iPhone each case reads in a session of its own, so a finger one case left down never reaches the next", async (t) => {
  const driver = await standInDriver(t);
  const cases: CaseReading[] = [
    {
      label: "[safari ios] part leaves a finger down",
      read: async (browser, step) => {
        step("putting a finger down and leaving it");
        await browser.performActions(touch("pointerDown"));
      },
    },
    {
      label: "[safari ios] part touches next",
      read: async (browser, step) => {
        step("touching");
        await browser.performActions(touch("pointerMove"));
      },
    },
  ];
  assert.deepEqual([sessionsOf("ios"), sessionsOf("mac")], ["one each", "one for all"]);
  const failures: string[] = [];
  await readEachCase(driver.open(5000), sessionsOf("ios"), cases, (label, message) => {
    failures.push(`${label}: ${message}`);
  });
  assert.deepEqual(failures, []);
  assert.deepEqual(
    driver.log.map((line) => line.replace(/\d+-s/g, "s")),
    ["made s1", "s1 actions, finger up before", "ended s1", "made s2", "s2 actions, finger up before", "ended s2"],
  );
});

test("the next case's session is opened once the last one's safaridriver has ended, as WebdriverIO starts no second", async (t) => {
  const driver = await standInDriver(t);
  // a program that ends a while after it is told to, as safaridriver does
  const slowToEnd =
    'process.on("SIGTERM", () => setTimeout(() => process.exit(0), 300)); setInterval(() => {}, 1000); console.log("up")';
  let last: ChildProcess | undefined;
  t.after(() => last?.kill("SIGKILL"));
  const open = async (): Promise<Browser> => {
    if (last?.exitCode === null && last.signalCode === null) {
      throw new Error(`the driver of the session before still runs, pid ${String(last.pid)}`);
    }
    const child = spawn(process.execPath, ["-e", slowToEnd], { stdio: ["ignore", "pipe", "inherit"] });
    last = child;
    await once(child.stdout, "data");
    const browser = await driver.open(5000)();
    assert.ok(child.pid !== undefined, "the stand-in of safaridriver did not start");
    browser.capabilities["wdio:driverPID"] = child.pid;
    return browser;
  };
  const failures: string[] = [];
  const cases = ["first", "second"].map((label) => ({ label, read: async () => Promise.resolve() }));
  await readEachCase(open, "one each", cases, (label, message) => {
    failures.push(`${label}: ${message}`);
  });
  assert.deepEqual(failures, []);
  assert.equal(driver.log.filter((line) => line.startsWith("ended ")).length, 2);
});

test("a window of another size is the screen's refusal on the Mac, and on the iPhone, whose window is its own, an error", async (t) => {
  const driver = await standInDriver(t);
  const browser = await driver.open(5000)();
  driver.state.window = [1470, 800];
  await safariDriver(browser, "mac").resize(1470, 800);
  await assert.rejects(safariDriver(browser, "mac").resize(1600, 800), WindowRefused);
  driver.state.window = [390, 664];
  await safariDriver(browser, "ios").resize(390, 800);
  driver.state.window = [402, 700];
  await assert.rejects(
    safariDriver(browser, "ios").resize(390, 800),
    (error) =>
      error instanceof Error &&
      !(error instanceof WindowRefused) &&
      error.message ===
        "Safari's window is 402 by 700px where the case reads 390 by 800px: read an iPhone 390px wide, upright",
  );
  await browser.deleteSession();
});

test("a command the driver never answers is given up after the bound, naming the case, its step and the command", async (t) => {
  const driver = await standInDriver(t);
  // the session opens and ends within a bound no slow machine reaches: the short one is the unanswered command's alone
  const ample = 60_000;
  const bound = 400;
  const failures: string[] = [];
  const started = performance.now();
  await readEachCase(
    driver.open(ample),
    "one each",
    [
      {
        label: "[safari ios] pill-button touch target",
        read: async (browser, step) => {
          driver.state.stall = true;
          step("readying the page, a warm-up touch on a bare corner included");
          assert.equal(
            browser.options.connectionRetryTimeout,
            ample,
            "the session does not carry the bound it opened with",
          );
          browser.options.connectionRetryTimeout = bound;
          try {
            await browser.performActions(touch("pointerDown"));
          } finally {
            browser.options.connectionRetryTimeout = ample;
          }
        },
      },
    ],
    (label, message) => {
      failures.push(`${label}: ${message}`);
    },
  );
  const took = performance.now() - started;
  assert.equal(failures.length, 1, failures.join("\n"));
  assert.match(
    failures[0] ?? "",
    /^\[safari ios\] pill-button touch target: readying the page, a warm-up touch on a bare corner included: .*\/actions" with method "POST" .*pointerDown/,
  );
  assert.match(
    failures[0] ?? "",
    /no answer within the run's commandBound \(browser\/safari\/safari\.ts\), tried once/,
  );
  assert.ok(took >= bound, `given up after ${String(Math.round(took))} ms, before the bound's ${String(bound)} ms`);
  assert.equal(driver.asked.actions, 1, "the unanswered command was sent again");
  assert.deepEqual(
    driver.log.map((line) => line.replace(/\d+-s/g, "s")),
    ["made s1", "ended s1"],
  );
});
