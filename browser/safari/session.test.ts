// What a run asks of safaridriver, seen on Linux too: webdriver starts and ends a program of the test's own in its
// place, and a WebDriver server of the test's own answers behind it.
import assert from "node:assert/strict";
import { ChildProcess, spawn } from "node:child_process";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { once } from "node:events";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { connect } from "node:net";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { heldSessions, safariDriven } from "../../scripts/safari.ts";
import { type Driver, WindowRefused } from "../harness/driver.ts";
import { kit } from "../harness/look.ts";
import { root } from "../harness/parts.ts";
import { type Case, look, type PlannedLook } from "../harness/plan.ts";
import { isRunning, scratchDirectory } from "../harness/scratch.ts";
import { watch } from "../harness/watched.ts";
import {
  type Browser,
  type CaseReading,
  commandBound,
  endIfOpen,
  endSession,
  type MacReaders,
  type MacSession,
  macStands,
  openSafari,
  openWebDriver,
  readEachCase,
  readLooks,
  type Session,
  safariCapabilities,
  safariDriver,
  sessionsOf,
  type Target,
} from "./safari.ts";

const keyNames: Readonly<Record<string, string>> = { "\uE00A": "Option", "\uE004": "Tab", "\uE00C": "Escape" };

interface Action {
  readonly type: string;
  readonly value?: string;
}

interface Asked {
  readonly url?: string;
  readonly script?: string;
  readonly width?: number;
  readonly height?: number;
  readonly capabilities?: object;
  readonly actions?: readonly {
    readonly type: string;
    readonly parameters?: { readonly pointerType: string };
    readonly actions: readonly Action[];
  }[];
}

// webdriver gives the fields their types: a body that is an object is one of its own
function isAsked(body: unknown): body is Asked {
  return typeof body === "object" && body !== null;
}

// the page's function a script runs, as call() sends it
function functionOf(script: string): string {
  return /^return \((?:async )?function (\w+)\(/.exec(script)?.[1] ?? script;
}

// what a page of the target answers each function a case sends it
function pageAnswers(target: Target, window: readonly [number, number]): Readonly<Record<string, unknown>> {
  return {
    toolbarHeight: 80,
    windowSize: window,
    listenForCancelledClicks: null,
    failedFaces: [],
    bareCorner: [0, 799],
    settleFrames: null,
    hoveredParts: [],
    centerScrolledIntoView: [100.4, 200.6],
    markTabStart: null,
    dropTabMark: null,
    focused: true,
    blurFocus: null,
    cancelClicks: null,
    readValues: { color: "rgb(0, 0, 0)" },
    "matchesMedia (hover: hover)": target === "mac",
    "matchesMedia (forced-colors: active)": false,
  };
}

interface StandIn {
  // each command in the order the stand-in heard it, named by what it asks: "script failedFaces", "keys Option down, Tab
  // down"; one given up at its bound may end before it is heard
  readonly log: string[];
  // each command in the order webdriver asked it, by its method and path: "POST /session", "POST /session/<id>/actions"
  readonly asked: readonly string[];
  readonly state: {
    // the first command whose line begins so is never answered, nor is any after it
    stall: string | undefined;
    // the window every size asked for comes out as
    window: readonly [number, number];
    // a session's end is answered with an error
    refuseEnd: boolean;
  };
  // the program that stands in safaridriver's place
  readonly program: string;
  // each safaridriver started, by its session's order
  readonly pids: number[];
  // a session's opener, its command bound `timeout` ms: refused where the safaridriver opened before still runs
  open: (session: Session, timeout: number) => () => Promise<Browser>;
  // openWebDriver on the program, whatever runs
  start: (session: Session, timeout: number, mac?: MacSession) => Promise<Browser>;
}

// the request undici's "undici:request:create" names
function requestOf(message: unknown): { method: string; path: string } {
  assert.ok(typeof message === "object" && message !== null && "request" in message, "undici names no request");
  const { request } = message;
  assert.ok(
    typeof request === "object" && request !== null && "method" in request && "path" in request,
    "undici's request has no method or no path",
  );
  return { method: String(request.method), path: String(request.path) };
}

// commands "kept": the program in safaridriver's place takes each one, and the server behind it hears none
async function standInDriver(t: TestContext, commands: "handed on" | "kept" = "handed on"): Promise<StandIn> {
  const log: string[] = [];
  // said by undici, which webdriver asks by, as each request is made, one made again too, before a timer can run
  const requests: string[] = [];
  const count = (message: unknown): void => {
    const { method, path } = requestOf(message);
    // the stand-in's own fetch is a page's
    if (path.startsWith("/session")) {
      requests.push(`${method} ${path.replace(/^\/session\/[^/]+/, "/session/<id>")}`);
    }
  };
  subscribe("undici:request:create", count);
  t.after(() => {
    unsubscribe("undici:request:create", count);
  });
  const pids: number[] = [];
  const unanswered: ServerResponse[] = [];
  const state: StandIn["state"] = { stall: undefined, window: [0, 0], refuseEnd: false };
  const program = join(scratchDirectory(t, "ciderui-safaridriver-"), "safaridriver");
  let made = 0;
  let target: Target = "mac";
  const answerOf = async (method: string, command: string, asked: Asked): Promise<[string, unknown]> => {
    switch (`${method} ${command}`) {
      case "POST ":
        return [`new session ${JSON.stringify(asked.capabilities).replaceAll(program, "the stand-in")}`, null];
      case "DELETE ":
        if (state.refuseEnd) {
          throw new Error("the session is not ended");
        }
        return ["end session", null];
      case "POST url": {
        // as Safari does, the page is loaded before the command is answered
        const page = await fetch(asked.url ?? "");
        return [`url, its page ${String(page.status)}`, null];
      }
      case "POST window/rect":
        return [`window ${String(asked.width)} by ${String(asked.height)}`, null];
      case "POST actions":
        return [
          (asked.actions ?? [])
            .map(
              ({ type, parameters, actions }) =>
                `${parameters?.pointerType ?? `${type}s`} ${actions
                  .map((action) =>
                    action.value === undefined
                      ? action.type
                      : `${keyNames[action.value] ?? "an unnamed key"} ${action.type}`,
                  )
                  .join(", ")}`,
            )
            .join("; "),
          null,
        ];
      case "DELETE actions":
        return ["release actions", null];
      case "POST execute/sync": {
        const script = asked.script ?? "";
        const name = functionOf(script);
        const run = name === "matchesMedia" ? `${name} ${/\("(.*)"\)$/.exec(script)?.[1] ?? ""}` : name;
        const answers = pageAnswers(target, state.window);
        assert.ok(run in answers, `the stand-in page has no answer to ${run}: add it to pageAnswers`);
        return [`script ${run}`, answers[run]];
      }
      default:
        // no part of a run: seen in the log, which the tests hold whole
        return [`${method} ${command}`, null];
    }
  };
  // no bound on a connection that asks nothing, as the stand-in's own does
  const server = createServer({ headersTimeout: 0, requestTimeout: 0 }, (request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    request.on("end", () => {
      const send = (status: number, value: unknown): void => {
        response.writeHead(status, { "content-type": "application/json" });
        response.end(JSON.stringify({ value }));
      };
      const [, , id, ...rest] = (request.url ?? "").split("/");
      const asked: unknown = body === "" ? {} : JSON.parse(body);
      assert.ok(isAsked(asked), `webdriver sent no object: ${body}`);
      answerOf(request.method ?? "", rest.join("/"), asked).then(
        ([line, value]) => {
          log.push(line);
          if (state.stall !== undefined && line.startsWith(state.stall)) {
            unanswered.push(response);
            return;
          }
          if (id === undefined) {
            made += 1;
            // webdriver keeps the ids of the sessions it ended for the whole process: another test's s1 would be one
            send(200, {
              sessionId: `${String(process.hrtime.bigint())}-s${String(made)}`,
              capabilities:
                target === "ios" ? { browserName: "Safari", platformName: "iOS" } : { browserName: "Safari" },
            });
            return;
          }
          send(200, value);
        },
        (error: unknown) => {
          send(500, { error: "unknown error", message: String(error), stacktrace: "" });
        },
      );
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
  // in safaridriver's place: it listens at the --port=<port> it is started with and hands each byte to the server, and one
  // a failed test leaves ends with the server, by a connection of its own, where it would hold the test run open
  writeFileSync(
    `${program}.cjs`,
    `const { connect, createServer } = require("node:net");
connect(${String(listening.port)}, "127.0.0.1").on("close", () => process.exit());
createServer((from) => {
  const to = connect(${String(listening.port)}, "127.0.0.1");
  from.on("error", () => to.destroy());
  to.on("error", () => from.destroy());
  ${commands === "handed on" ? "from.pipe(to).pipe(from)" : "from.resume()"};
}).listen(Number(process.argv[2].replace("--port=", "")), "127.0.0.1");
`,
  );
  // by a shell that becomes node, as a first line of #! takes no path with a space, which a Mac's node can have
  writeFileSync(program, `#!/bin/sh\nexec "${process.execPath}" "${program}.cjs" "$@"\n`);
  chmodSync(program, 0o755);
  const start = async (session: Session, timeout: number, mac?: MacSession): Promise<Browser> => {
    ({ target } = session);
    return openWebDriver(
      { ...commandBound, connectionRetryTimeout: timeout },
      { ...safariCapabilities(session), "wdio:safaridriverOptions": { path: program } },
      mac,
    );
  };
  const open = (session: Session, timeout: number) => async (): Promise<Browser> => {
    assert.deepEqual(
      pids.filter(isRunning),
      [],
      "a session is opened while the safaridriver of the one before still runs",
    );
    const browser = await start(session, timeout);
    const pid = browser.capabilities["wdio:driverPID"];
    assert.ok(pid !== undefined && isRunning(pid), `webdriver names no safaridriver that runs: ${String(pid)}`);
    pids.push(pid);
    return browser;
  };
  return { log, asked: requests, state, program, pids, open, start };
}

// what openSafari hands the held screen for a run named "safari"
const endOpen = async (browser: Browser): Promise<void> => endIfOpen("safari", browser);

// longer than any command of these tests takes on a slow machine
const ample = 60_000;

const touch = (action: "pointerDown" | "pointerMove"): Parameters<Browser["performActions"]>[0] => [
  {
    type: "pointer",
    id: "cui-pointer",
    parameters: { pointerType: "touch" as const },
    actions: [action === "pointerDown" ? { type: action, button: 0 } : { type: action, x: 1, y: 1, duration: 0 }],
  },
];

async function failuresOf(
  open: () => Promise<Browser>,
  target: Target,
  cases: readonly CaseReading[],
): Promise<string[]> {
  const failures: string[] = [];
  await readEachCase(open, sessionsOf(target), cases, (label, message) => {
    failures.push(`${label}: ${message}`);
  });
  return failures;
}

// a case of a part's, planned as its look table plans it
function oneCase(planned: Pick<Case, "widths" | "touch" | "inputs" | "checks">): PlannedLook[] {
  return [
    look(join(root, "components", "site", "pill-button"), [
      { name: "case", example: "default", widths: [planned.touch === true ? 390 : 1200], ...planned },
    ]),
  ];
}

const pill = ".cui-pill-button";
const black = kit("the stand-in's page draws it", { color: "rgb(0, 0, 0)" });

// whether a connection to the port at the address is taken
async function taken(port: number, address: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(port, address);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      resolve(false);
    });
  });
}

// no other machine reaches the stand-in so; what macOS's firewall asks is not settled by it, as webdriver looks for a
// free port before each start, a run's as a test's, by get-port, by which node listens at every address for a moment
test("the stand-in for safaridriver listens at 127.0.0.1 alone", async (t) => {
  const driver = await standInDriver(t);
  const browser = await driver.open({ target: "mac" }, ample)();
  const { port } = browser.options;
  assert.ok(port !== undefined, "webdriver names no port of the safaridriver it started");
  // the machine's own other addresses, which a program listening at every address takes too: 127.0.0.2 is Linux's alone,
  // and a Mac may leave a connection to it waiting
  const others = process.platform === "linux" ? ["::1", "127.0.0.2"] : ["::1"];
  const found: string[] = [];
  for (const address of ["127.0.0.1", ...others]) {
    if (await taken(port, address)) {
      found.push(address);
    }
  }
  await endSession("safari", browser);
  assert.deepEqual(found, ["127.0.0.1"], "the addresses the stand-in takes a connection at");
});

test("a case on the Mac asks safaridriver for its session, its page, its window, its scripts and its input alone, in this order", async (t) => {
  const driver = await standInDriver(t);
  driver.state.window = [1200, 800];
  const looks = oneCase({
    inputs: [{ key: "Escape" }],
    checks: [
      { target: pill, state: "focus", want: black },
      { target: pill, state: "press", want: black },
    ],
  });
  const tally = await readLooks(driver.open({ target: "mac" }, ample), "mac", looks);
  assert.deepEqual([tally.passed, tally.failures], [1, []]);
  assert.deepEqual(driver.log, [
    'new session {"alwaysMatch":{"browserName":"safari","wdio:safaridriverOptions":{"path":"the stand-in"}},"firstMatch":[{}]}',
    "url, its page 200",
    "script toolbarHeight",
    "window 1200 by 880",
    "script windowSize",
    "script listenForCancelledClicks",
    "script failedFaces",
    "script matchesMedia (hover: hover)",
    "script matchesMedia (forced-colors: active)",
    "script settleFrames",
    // the pointer at rest
    "script bareCorner",
    "mouse pointerMove",
    "script settleFrames",
    "script hoveredParts",
    // its input
    "keys Escape keyDown, Escape keyUp",
    "script settleFrames",
    // the focused check
    "script markTabStart",
    "keys Option keyDown, Tab keyDown, Tab keyUp, Option keyUp",
    "script dropTabMark",
    "script focused",
    "script settleFrames",
    "script readValues",
    "script blurFocus",
    "script settleFrames",
    // the pressed check
    "script centerScrolledIntoView",
    "mouse pointerMove",
    "mouse pointerDown",
    "script settleFrames",
    "script readValues",
    "script cancelClicks",
    "mouse pointerUp",
    "script cancelClicks",
    "script blurFocus",
    "script bareCorner",
    "mouse pointerMove",
    "script settleFrames",
    "script hoveredParts",
    // the end
    "release actions",
    "end session",
  ]);
});

test("a case with a width the screen refused or a check Safari does not read is counted apart from one read whole, and one read at no width is not counted", async (t) => {
  const driver = await standInDriver(t);
  // the window every size asked for comes out as, so a case's other widths are refused
  driver.state.window = [1200, 800];
  for (const [widths, want] of [
    [[1200], [1, 0]],
    [
      [1200, 900, 390],
      [0, 1],
    ],
    [
      [1600, 1200],
      [0, 1],
    ],
    [
      [900, 390],
      [0, 0],
    ],
  ] as const) {
    const looks = oneCase({ widths, checks: [{ target: pill, want: black }] });
    const tally = await readLooks(driver.open({ target: "mac" }, ample), "mac", looks);
    assert.deepEqual([tally.passed, tally.inPart], want, `a case of ${widths.join(", ")}px`);
    assert.deepEqual(tally.failures, []);
    assert.equal(
      [...tally.skips.values()].reduce((a, b) => a + b, 0),
      widths.length - (want[0] + want[1]),
    );
  }
  const looks = oneCase({
    checks: [
      { target: pill, want: black },
      { target: pill, notInSafari: "Safari draws none", want: black },
    ],
  });
  const tally = await readLooks(driver.open({ target: "mac" }, ample), "mac", looks);
  assert.deepEqual([tally.passed, tally.inPart], [0, 1], "a case with a check Safari does not read");
});

test("a case on the iPhone asks for its session on that iPhone, its page, its scripts and its touches alone, in this order", async (t) => {
  const driver = await standInDriver(t);
  driver.state.window = [390, 664];
  const looks = oneCase({ touch: true, inputs: [{ click: pill }], checks: [{ target: pill, want: black }] });
  const tally = await readLooks(driver.open({ target: "ios", device: "U-1" }, ample), "ios", looks);
  assert.deepEqual([tally.passed, tally.failures], [1, []]);
  assert.deepEqual(driver.log, [
    'new session {"alwaysMatch":{"browserName":"safari","platformName":"iOS","safari:useSimulator":true,"safari:deviceUDID":"U-1","wdio:safaridriverOptions":{"path":"the stand-in"}},"firstMatch":[{}]}',
    "url, its page 200",
    "script windowSize",
    "script listenForCancelledClicks",
    "script failedFaces",
    "script matchesMedia (hover: hover)",
    "script matchesMedia (forced-colors: active)",
    // the warm-up touch
    "script bareCorner",
    "touch pointerMove",
    "touch pointerDown",
    "touch pointerUp",
    "script settleFrames",
    // its input
    "script centerScrolledIntoView",
    "touch pointerMove, pointerDown, pointerUp",
    "script bareCorner",
    "touch pointerMove",
    "script settleFrames",
    // its check
    "script readValues",
    "end session",
  ]);
});

test("a Tab is Option-Tab on the Mac, whose own Tab skips links, and each other key is itself", async (t) => {
  const driver = await standInDriver(t);
  const open = driver.open({ target: "mac" }, ample);
  const browser = await open();
  const pressed: Parameters<Driver["key"]>[0][] = ["Tab", "Escape"];
  for (const target of ["mac", "ios"] as const) {
    for (const key of pressed) {
      await safariDriver(browser, target).key(key);
    }
  }
  await endSession("safari", browser);
  assert.deepEqual(driver.log.slice(1, -1), [
    "keys Option keyDown, Tab keyDown, Tab keyUp, Option keyUp",
    "keys Escape keyDown, Escape keyUp",
    "keys Tab keyDown, Tab keyUp",
    "keys Escape keyDown, Escape keyUp",
  ]);
});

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
  assert.deepEqual(await failuresOf(driver.open({ target: "ios" }, ample), "ios", cases), []);
  assert.deepEqual(
    driver.log.map((line) => line.replace(/ \{.*/, "")),
    ["new session", "touch pointerDown", "end session", "new session", "touch pointerMove", "end session"],
  );
});

test("the next case's session is opened once the last one's safaridriver has ended, though the session's end failed", async (t) => {
  const driver = await standInDriver(t);
  // open refuses to while one runs
  const cases = ["first", "second", "third"].map((label) => ({
    label,
    read: async () => {
      driver.state.refuseEnd = label === "second";
      return Promise.resolve();
    },
  }));
  assert.deepEqual(await failuresOf(driver.open({ target: "ios" }, ample), "ios", cases), []);
  assert.deepEqual([driver.pids.length, driver.pids.filter(isRunning)], [3, []]);
});

test("a run asked to stop ends the session it has open, or is opening, and its safaridriver, and opens no other", async (t) => {
  const driver = await standInDriver(t);
  for (const when of ["open", "being opened"] as const) {
    const { held, end } = heldSessions(safariDriven);
    const opening = held.session(driver.open({ target: "mac" }, ample), endOpen);
    if (when === "open") {
      await opening;
    }
    await Promise.all([end(), opening]);
    assert.deepEqual(driver.pids.filter(isRunning), [], `a safaridriver runs on, its session ${when} at the stop`);
    await assert.rejects(
      held.session(driver.open({ target: "mac" }, ample), endOpen),
      /^Error: safari: no session is opened, as the run was asked to stop$/,
    );
  }
  assert.deepEqual(
    driver.log.map((line) => line.replace(/ \{.*/, "")),
    ["new session", "end session", "new session", "end session"],
  );
});

test("a run asked to stop with no session, or with its last one ended, has none to end, and one that hangs is given up", async (t) => {
  await heldSessions(safariDriven).end();
  const driver = await standInDriver(t);
  const { held, end } = heldSessions(safariDriven);
  await endSession("safari", await held.session(driver.open({ target: "mac" }, ample), endOpen));
  await end();
  assert.equal(driver.log.filter((line) => line === "end session").length, 1, "the ends asked of one session");
  const printed = t.mock.method(console, "error", () => {});
  const hanging = heldSessions(safariDriven, 50);
  await hanging.held.session(
    async () => Promise.resolve("a session"),
    async () => new Promise(() => {}),
  );
  await hanging.end();
  assert.match(
    String(printed.mock.calls.at(-1)?.arguments[0]),
    /^safari: the end of its session had not come after 0\.05s: safaridriver may run on/,
  );
  const other = heldSessions({ run: "asc", program: "Google Chrome", left: "a Chrome may run on" });
  await other.held.session(
    async () => Promise.resolve("a session"),
    async () => Promise.reject(new Error("no answer")),
  );
  await other.end();
  assert.equal(
    String(printed.mock.calls.at(-1)?.arguments[0]),
    "asc: the end of its session failed: no answer: a Chrome may run on",
  );
});

test("a run asked to stop whose session does not open says so, and nothing of a safaridriver that may run on", async (t) => {
  const printed = t.mock.method(console, "error", () => {});
  const { held, end } = heldSessions(safariDriven);
  const never = async (): Promise<void> => Promise.reject(new Error("a session that never opened was ended"));
  const opening = Promise.withResolvers<string>();
  const opened = held.session(async () => opening.promise, never);
  const ended = end();
  opening.reject(new Error("no safaridriver"));
  await assert.rejects(opened, /^Error: no safaridriver$/);
  await ended;
  assert.deepEqual(
    printed.mock.calls.map((call) => String(call.arguments[0])),
    ["safari: the session being opened did not open: no safaridriver"],
  );
  // one that had not opened before the run was asked to stop has been told of already
  const before = heldSessions(safariDriven);
  await assert.rejects(before.held.session(async () => Promise.reject(new Error("no safaridriver")), never));
  await before.end();
  assert.equal(printed.mock.callCount(), 1);
});

test("a run stopped by a signal, sent twice as npm hands it on, ends its session though the appearance is not given back, and is recorded", async (t) => {
  const record = join(scratchDirectory(t, "ciderui-stopped-"), "safari.jsonl");
  const run = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { once } from "node:events";
      import { recordTarget, safariDriven, stopSignals, untilStopped } from ${JSON.stringify(pathToFileURL(join(root, "scripts", "safari.ts")).href)};
      const recorded = { record: ${JSON.stringify(record)}, target: "mac", reads: "no case", now: () => new Date(),
        checkout: { head: "c0ffee", tree: "7ee", changed: false } };
      const giveBack = () => { throw new Error("no osascript"); };
      await recordTarget(recorded, () => untilStopped(stopSignals, safariDriven, giveBack, async (held) => {
        await held.session(async () => "a session", async () => {
          console.log("ending");
          await once(process.stdin, "data");
          console.log("ended");
        });
        console.log("open");
        return new Promise(() => setInterval(() => {}, 1000));
      })).catch((error) => {
        console.log("failed: " + error.message);
        process.exit(1);
      });`,
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );
  t.after(() => run.kill("SIGKILL"));
  const watched = watch(run);
  await watched.says("open\n");
  run.kill("SIGTERM");
  await watched.says("ending\n");
  run.kill("SIGTERM");
  await watched.says("safari: SIGTERM: the run is ending already\n");
  run.stdin.write("go on");
  assert.equal(await watched.ends(), 1, watched.printed());
  assert.match(watched.printed(), /^safari: the appearance is not given back yet: no osascript$/m);
  assert.match(watched.printed(), /^ended$[^]*^failed: safari: stopped by SIGTERM$/m);
  assert.match(readFileSync(record, "utf8"), /^{"started":.*"target":"mac",.*"error":"safari: stopped by SIGTERM"}\n$/);
});

test("webdriver starts no second safaridriver while one runs, which is why each is waited for", async (t) => {
  const driver = await standInDriver(t);
  const first = await driver.open({ target: "ios" }, ample)();
  await assert.rejects(driver.start({ target: "ios" }, ample), /There is already a Safaridriver instance running/);
  await endSession("safari", first);
});

test("a window of another size is the screen's refusal on the Mac, and on the iPhone, whose window is its own, an error", async (t) => {
  const driver = await standInDriver(t);
  const browser = await driver.open({ target: "mac" }, ample)();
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
  await endSession("safari", browser);
});

const givenUp = /no answer within the run's commandBound \(browser\/safari\/safari\.ts\), tried once/;

test("a command the driver never answers is given up after the bound, naming the case, its step and the command", async (t) => {
  const driver = await standInDriver(t);
  // the session opens and ends within a bound no slow machine reaches: the short one is the unanswered command's alone
  const bound = 400;
  let took = 0;
  const failures = await failuresOf(driver.open({ target: "ios" }, ample), "ios", [
    {
      label: "[safari ios] pill-button touch target",
      read: async (browser, step) => {
        driver.state.stall = "touch ";
        step("readying the page, a warm-up touch on a bare corner included");
        assert.equal(
          browser.options.connectionRetryTimeout,
          ample,
          "the session does not carry the bound it opened with",
        );
        browser.options.connectionRetryTimeout = bound;
        const started = performance.now();
        try {
          await browser.performActions(touch("pointerDown"));
        } finally {
          took = performance.now() - started;
          browser.options.connectionRetryTimeout = ample;
        }
      },
    },
  ]);
  assert.equal(failures.length, 1, failures.join("\n"));
  assert.match(
    failures[0] ?? "",
    /^\[safari ios\] pill-button touch target: readying the page, a warm-up touch on a bare corner included: .*\/actions" with method "POST" .*pointerDown/,
  );
  assert.match(failures[0] ?? "", givenUp);
  assert.ok(took >= bound, `given up after ${String(Math.round(took))} ms, before the bound's ${String(bound)} ms`);
  assert.deepEqual(
    driver.asked,
    ["POST /session", "POST /session/<id>/actions", "DELETE /session/<id>"],
    "the unanswered command was sent again",
  );
});

// given up long before a slow machine would open it: the bound is the unanswered session's alone
const short = 400;
const unopened = /\bno answer within 400 ms, tried once, when running ".*\/session" with method "POST"/;

test("a session safaridriver never opens is given up after the bound, asked once, and its safaridriver ended before the next case's", async (t) => {
  const driver = await standInDriver(t);
  driver.state.stall = "new session";
  const failures: string[] = [];
  const read = async (): Promise<void> => Promise.resolve();
  await readEachCase(
    async () => driver.open({ target: "ios" }, driver.state.stall === undefined ? ample : short)(),
    sessionsOf("ios"),
    [
      { label: "[safari ios] part first", read },
      { label: "[safari ios] part second", read },
    ],
    (label, message) => {
      failures.push(`${label}: ${message}`);
      driver.state.stall = undefined;
    },
  );
  assert.equal(failures.length, 1, failures.join("\n"));
  assert.match(failures[0] ?? "", /^\[safari ios\] part first: opening its session: /);
  assert.match(failures[0] ?? "", unopened);
  assert.equal(
    lastLine(failures[0] ?? ""),
    "Its safaridriver still ran and was killed, as its session did not open.",
    "what is said of a safaridriver killed here",
  );
  assert.deepEqual(
    driver.asked,
    ["POST /session", "POST /session", "DELETE /session/<id>"],
    "the first case's session was asked for again, or the second's was not opened",
  );
});

test("the Mac's one session never opened ends the run with the bound and the command, no case read", async (t) => {
  const driver = await standInDriver(t);
  driver.state.stall = "new session";
  const said: string[] = [];
  await assert.rejects(
    readEachCase(
      driver.open({ target: "mac" }, short),
      sessionsOf("mac"),
      [
        {
          label: "[safari mac] part case",
          read: async () => {
            said.push("read");
            return Promise.resolve();
          },
        },
      ],
      (label) => {
        said.push(label);
      },
    ),
    unopened,
  );
  assert.deepEqual([said, driver.asked], [[], ["POST /session"]]);
});

// a loaded machine's order, made to happen: webdriver's bound is begun as it sends the command, which the stand-in hears
// by way of the program in safaridriver's place
test("a command given up before the stand-in hears it is counted among those asked", async (t) => {
  const driver = await standInDriver(t, "kept");
  await assert.rejects(driver.start({ target: "mac" }, short), unopened);
  assert.deepEqual([driver.asked, driver.log], [["POST /session"], []]);
});

const lastLine = (message: string): string | undefined => message.split("\n").at(-1);

// the path of a program of this script, to start in safaridriver's place
function safaridriverProgram(t: TestContext, script: string): string {
  const program = join(scratchDirectory(t, "ciderui-safaridriver-"), "safaridriver");
  writeFileSync(program, script);
  chmodSync(program, 0o755);
  return program;
}

// what openWebDriver throws of a program that ends by itself or never starts, and the number it had
async function unopenedOn(t: TestContext, program: string): Promise<{ thrown: string; pid: number | undefined }> {
  return unopenedBy(t, async () =>
    openWebDriver(commandBound, { browserName: "safari", "wdio:safaridriverOptions": { path: program } }),
  );
}

async function unopenedBy(
  t: TestContext,
  open: () => Promise<Browser>,
): Promise<{ thrown: string; pid: number | undefined }> {
  // the wait for its port is ten seconds by the clock, which is moved on once the program has ended
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let pid: number | undefined;
  const ended = (message: unknown): void => {
    if (typeof message === "object" && message !== null && "process" in message) {
      const { process: driver } = message;
      assert.ok(driver instanceof ChildProcess, "node hands no process it started");
      // "close" and not "exit", which node never says of a program it could not start
      driver.once("close", () => {
        ({ pid } = driver);
        t.mock.timers.tick(10_001);
      });
    }
  };
  subscribe("child_process", ended);
  try {
    await endSession("safari", await open());
  } catch (error) {
    assert.ok(error instanceof Error, `no error is thrown: ${String(error)}`);
    return { thrown: error.message.replace(/localhost:\d+/, "localhost:<port>"), pid };
  } finally {
    unsubscribe("child_process", ended);
  }
  throw new Error("a session opened on a program that answers none");
}

// webdriver's own words for a safaridriver that listens nowhere
const unconnected = `Unable to connect to "http://localhost:<port>/", make sure browser driver is running on that address.
It seems like the service failed to start or is rejecting any connections.`;

test("a safaridriver that ended before its session was asked for is not killed by its number, which may be another program's", async (t) => {
  const program = safaridriverProgram(t, "#!/bin/sh\nexit 3\n");
  // its number is given anew: a program of that number runs until it is killed
  const killed: number[] = [];
  const kill = t.mock.method(process, "kill", (of: number, signal?: NodeJS.Signals | number) => {
    if (signal === "SIGKILL") {
      killed.push(of);
    } else if (killed.includes(of)) {
      throw new Error("no such process");
    }
    return true;
  });
  const { pid } = await unopenedOn(t, program);
  kill.mock.restore();
  assert.ok(pid !== undefined, "the program was not seen to end");
  assert.deepEqual(killed, [], `killed by number, where the safaridriver, pid ${String(pid)}, had ended by itself`);
});

test("a safaridriver that ended by itself before its session opened is said to have, with its exit status", async (t) => {
  const { thrown } = await unopenedOn(t, safaridriverProgram(t, "#!/bin/sh\nexit 3\n"));
  assert.equal(thrown, `${unconnected}\nIts safaridriver had ended by itself, with exit status 3.`);
});

test("a safaridriver that a signal ended before its session opened is said to have ended, with the signal", async (t) => {
  const { thrown } = await unopenedOn(t, safaridriverProgram(t, "#!/bin/sh\nkill -TERM $$\n"));
  assert.equal(thrown, `${unconnected}\nIts safaridriver had ended by itself, with the signal SIGTERM.`);
});

test("a safaridriver that is not there is said not to have started, with its path and the reason, and no exit status", async (t) => {
  const program = join(scratchDirectory(t, "ciderui-safaridriver-"), "not-there");
  const { thrown } = await unopenedOn(t, program);
  assert.equal(
    thrown,
    `${unconnected}\nIts safaridriver, ${program}, could not be started: ENOENT, no such file or directory.`,
  );
});

test("a safaridriver whose start node throws of is said not to have started, and is neither killed nor waited for", async (t) => {
  // node keeps no error number of a path that goes through a file, and throws from the start itself
  const program = "/etc/passwd/safaridriver";
  const printed = t.mock.method(console, "error", () => {});
  const kill = t.mock.method(ChildProcess.prototype, "kill");
  const { thrown } = await unopenedOn(t, program);
  const said = printed.mock.calls.map((call) => call.arguments.join(" "));
  printed.mock.restore();
  assert.equal(thrown, `spawn ENOTDIR\nIts safaridriver, ${program}, could not be started.`);
  assert.deepEqual(
    said.filter((line) => line.startsWith("safari:")),
    [],
    "one that never ran was waited for",
  );
  assert.equal(kill.mock.callCount(), 0, "the kills of one that never ran");
});

test("a safaridriver that ends as it is asked for its session is said to have ended by itself, with its exit status", async (t) => {
  // its connection breaks before node hears of its end
  const program = safaridriverProgram(
    t,
    `#!/bin/sh
exec "${process.execPath}" -e 'require("node:net").createServer((from) => from.on("data", () => process.exit(3))).listen(Number(process.argv[1].replace("--port=", "")), "127.0.0.1")' -- "$@"
`,
  );
  const { thrown } = await unopenedOn(t, program);
  assert.match(
    thrown,
    /^WebDriverError: Request failed with error code \w+ when running ".*\/session" with method "POST"/,
  );
  assert.equal(lastLine(thrown), "Its safaridriver had ended by itself, with exit status 3.", thrown);
});

test("a safaridriver killed before its session was asked for, by another than openWebDriver, is said to have ended by itself", async (t) => {
  const { thrown } = await unopenedOn(t, safaridriverProgram(t, "#!/bin/sh\nkill -KILL $$\n"));
  assert.equal(thrown, `${unconnected}\nIts safaridriver had ended by itself, with the signal SIGKILL.`);
});

test("a safaridriver that still runs after its kill and the wait for its end is said to, with its number, in the error alone", async (t) => {
  const driver = await standInDriver(t);
  driver.state.stall = "new session";
  // a kill that ends nothing, and the clock of the wait moved past its bound at each look from then on
  const left: ChildProcess[] = [];
  const kill = t.mock.method(ChildProcess.prototype, "kill", function (this: ChildProcess): boolean {
    left.push(this);
    let now = performance.now();
    t.mock.method(performance, "now", () => (now += 10_001));
    return true;
  });
  const printed = t.mock.method(console, "error", () => {});
  const thrown = await driver.start({ target: "ios" }, short).then(
    () => "a session opened",
    (error: unknown) => String(error),
  );
  const said = printed.mock.calls.map((call) => call.arguments.join(" "));
  t.mock.restoreAll();
  assert.equal(kill.mock.callCount(), 1, "the kills of the safaridriver");
  const [program] = left;
  assert.ok(program !== undefined, "no safaridriver was killed");
  // the package webdriver starts one by refuses the next test's while this one runs
  const ended = once(program, "exit");
  program.kill("SIGKILL");
  await ended;
  assert.equal(
    lastLine(thrown),
    `Its safaridriver, pid ${String(program.pid)}, still runs 10s after it was killed.`,
    thrown,
  );
  assert.deepEqual(
    said.filter((line) => line.startsWith("safari:")),
    [],
    "said on stderr too",
  );
});

test("a session's end whose safaridriver still runs after its kill and the wait for its end says so on stderr by its run's name, with its number, after what refused the end", async (t) => {
  const driver = await standInDriver(t);
  const browser = await driver.open({ target: "mac" }, ample)();
  // webdriver kills by the number, and hasProcess asks by it with the signal 0, which goes on to the system
  const signal = process.kill.bind(process);
  const kill = t.mock.method(process, "kill", (pid: number, name?: string | number): boolean => {
    if (name === 0) {
      return signal(pid, name);
    }
    // a kill that ends nothing, and the clock of the wait moved past its bound at each look from then on
    let now = performance.now();
    t.mock.method(performance, "now", () => (now += 10_001));
    return true;
  });
  const printed = t.mock.method(console, "error", () => {});
  driver.state.refuseEnd = true;
  await endSession("tracking", browser);
  const said = printed.mock.calls.map((call) => call.arguments.join(" "));
  const killed = kill.mock.calls.map((call) => call.arguments).filter(([, name]) => name !== 0);
  t.mock.restoreAll();
  // the package webdriver starts one by refuses the next test's while this one runs
  await endSession("tracking", browser);
  assert.deepEqual(killed, [[driver.pids[0], "SIGKILL"]], "the kills of the safaridriver");
  assert.equal(said.length, 2, said.join("\n"));
  assert.match(said[0] ?? "", /^tracking: ending the session: .*the session is not ended/);
  assert.equal(said[1], `tracking: safaridriver, pid ${String(driver.pids[0])}, still runs 10s after it was killed`);
  assert.deepEqual(driver.pids.filter(isRunning), [], "it runs on after a kill that is the system's own");
});

test("a session's start and end write nothing to stdout, which is a program's result alone, and what safaridriver writes to its stderr is seen on stderr", async (t) => {
  const driver = await standInDriver(t);
  const program = safaridriverProgram(
    t,
    `#!/bin/sh
echo "a line of its stdout"
echo "a line of its stderr" >&2
exec "${driver.program}" "$@"
`,
  );
  // a process of its own, whose streams hold what a program that reads Safari would print
  const run = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { commandBound, endSession, openWebDriver } from ${JSON.stringify(pathToFileURL(join(root, "browser", "safari", "safari.ts")).href)};
      const capabilities = { browserName: "safari", "wdio:safaridriverOptions": { path: ${JSON.stringify(program)} } };
      await endSession("safari", await openWebDriver(commandBound, capabilities));`,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  // one a failed assertion leaves running would hold the test run open
  t.after(() => run.kill("SIGKILL"));
  const written = { stdout: "", stderr: "" };
  for (const stream of ["stdout", "stderr"] as const) {
    run[stream].on("data", (chunk: Buffer) => {
      written[stream] += chunk.toString();
    });
  }
  const status = await once(run, "close").then(([code]: unknown[]) => code);
  assert.deepEqual([status, written.stdout], [0, ""], `the session's process wrote to stderr: ${written.stderr}`);
  assert.match(written.stderr, /a line of its stderr/);
  assert.deepEqual(
    driver.log.map((line) => line.replace(/ \{.*/, "")),
    ["new session", "end session"],
  );
});

// ps's lines as macOS 27.3.1 prints them, a Safari of three days, its helpers, an iPhone's, one that has ended and the
// reader's own command among them
const psLines = `    1     0 03-04:05:06 Ss   /sbin/launchd
  512     1 03-02:11:09 S    /System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/MacOS/Safari
 1251     1 03-04:03:04 Ss   /System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/Extensions/SafariWidgetExtension.appex/Contents/MacOS/SafariWidgetExtension
 1385     1 03-04:03:03 S    /System/Cryptexes/App/usr/libexec/SafariNotificationAgent
17200     1       05:50 S    /System/Library/PrivateFrameworks/SafariSafeBrowsing.framework/com.apple.Safari.SafeBrowsing.Service
41000  4000       00:12 S    /Library/Developer/CoreSimulator/Volumes/iOS/RuntimeRoot/Applications/MobileSafari.app/MobileSafari
42430 42000       00:31 S    /System/Cryptexes/App/usr/bin/safaridriver
42500 42000       00:01 Z    <defunct>
42600 42000       00:00 R+   ps
`;

// lsappinfo's words of the same Mac: of a program that it has registered, of its number and of none
const found = 'ASN:0x0-0xedeede-"Safari":\n';
const foundNone = "\n";
const numbered = (pid: number): string => `[ NULL ]  [ NULL ]  
    bundleID=[ NULL ] 
    bundle path=[ NULL ] 
    executable path=[ NULL ] 
    pid = ${String(pid)} !cgsConnection !signalled type=[ NULL ]  flavor=[ NULL ]  Version=[ NULL ]  Arch=!!none 

`;

// what ioreg says of a screen that is not locked
const unlocked = "<key>IOConsoleLocked</key>\n\t<false/>";

// the readers of a Mac, each of whose readings notes its name in `read`
function macOf(read: string[], given: Partial<MacReaders> = {}): MacReaders {
  const noted =
    <W extends readonly unknown[], R>(name: string, reader: (...words: W) => R) =>
    (...words: W): R => {
      read.push(name === "log" ? name : [name, ...words].join(" "));
      return reader(...words);
    };
  const readers: MacReaders = {
    ioreg: () => unlocked,
    load: () => [3.104, 2.9, 2.5],
    ps: () => psLines,
    lsappinfo: (word) => (word === "find" ? found : numbered(61330)),
    hasProcess: () => false,
    logFile: "/logs/2026-01-02T03:04:05.000Z.log",
    writeLog: () => undefined,
    ...given,
  };
  return {
    ...readers,
    ioreg: noted("ioreg", readers.ioreg),
    ps: noted("ps", readers.ps),
    lsappinfo: noted("lsappinfo", readers.lsappinfo),
    writeLog: noted("log", readers.writeLog),
  };
}

const notRead = (): never => {
  throw new Error("no answer");
};

// what is thrown where the stand-in never answers the session's opening, and what was read and ended, in its order
async function unopenedOnMac(
  t: TestContext,
  mac: (read: string[]) => MacSession,
): Promise<{ thrown: string; order: readonly string[]; asked: readonly string[] }> {
  const driver = await standInDriver(t);
  driver.state.stall = "new session";
  const order: string[] = [];
  const session = mac(order);
  const ended = (message: unknown): void => {
    if (typeof message === "object" && message !== null && "process" in message) {
      assert.ok(message.process instanceof ChildProcess, "node hands no process it started");
      message.process.once("exit", () => {
        order.push("its safaridriver ended");
      });
    }
  };
  subscribe("child_process", ended);
  const thrown = await driver.start({ target: "mac" }, short, session).then(
    () => "a session opened",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );
  unsubscribe("child_process", ended);
  return { thrown, order, asked: driver.asked };
}

const calm = { load: "0.50, 0.40, 0.30", processes: "none of Safari or safaridriver", registered: "none" };

test("a session of the Mac's Safari that does not open says how the Mac stood before its safaridriver was killed and before it was asked for, and where its log is", async (t) => {
  const from = Date.now();
  const spans: Date[] = [];
  const { thrown, order, asked } = await unopenedOnMac(t, (read) => ({
    readers: macOf(read, {
      writeLog: (...span) => {
        spans.push(...span);
      },
    }),
    before: calm,
  }));
  assert.match(thrown, unopened);
  assert.equal(
    thrown.slice(thrown.indexOf("\n") + 1),
    `Its safaridriver still ran and was killed, as its session did not open.
The Mac as the session failed, before its safaridriver was ended here:
  screen: not locked
  load over 1, 5 and 15 minutes: 3.10, 2.90, 2.50
  processes: Safari 512, its parent 1, running for 03-02:11:09, state S; safaridriver 42430, its parent 42000, running for 00:31, state S
  registered as Safari: ASN:0x0-0xedeede-"Safari", its process 61330, and no process of that number is there
The Mac just before the session was asked for:
  load over 1, 5 and 15 minutes: 0.50, 0.40, 0.30
  processes: none of Safari or safaridriver
  registered as Safari: none
The macOS log from the asking to the failure: /logs/2026-01-02T03:04:05.000Z.log`,
  );
  assert.deepEqual(order, [
    "ioreg",
    "ps",
    "lsappinfo find bundleid=com.apple.Safari",
    'lsappinfo info -only pid ASN:0x0-0xedeede-"Safari":',
    "its safaridriver ended",
    "log",
  ]);
  assert.deepEqual(asked, ["POST /session"], "the session was asked for again");
  const [asking, failure] = spans.map((at) => at.getTime());
  assert.ok(
    asking !== undefined && failure !== undefined && asking >= from && failure - asking >= short - 1,
    `the log is read from ${String(asking)} to ${String(failure)}, where the session was asked for after ${String(from)}`,
  );
});

test("a reading of the Mac that fails is said in its own place, and hides neither the others nor the session's own error", async (t) => {
  const { thrown } = await unopenedOnMac(t, (read) => ({
    readers: macOf(read, { ioreg: notRead, load: notRead, ps: notRead, lsappinfo: notRead, writeLog: notRead }),
    before: calm,
  }));
  assert.match(thrown, unopened);
  for (const line of [
    "Its safaridriver still ran and was killed, as its session did not open.",
    "  screen: not read: no answer",
    "  load over 1, 5 and 15 minutes: not read: no answer",
    "  processes: not read: no answer",
    "  registered as Safari: not read: no answer",
    "  load over 1, 5 and 15 minutes: 0.50, 0.40, 0.30",
    "The macOS log from the asking to the failure: /logs/2026-01-02T03:04:05.000Z.log, not whole: no answer",
  ]) {
    assert.ok(thrown.split("\n").includes(line), `no line "${line}" in:\n${thrown}`);
  }
});

test("a Mac's words are read as macOS prints them, and words that are no such answer are said and not taken for none", () => {
  const stands = (given: Partial<MacReaders>): ReturnType<typeof macStands> => macStands(macOf([], given));
  assert.equal(stands({ ps: () => "    1     0 03-04:05:06 Ss   /sbin/launchd\n" }).processes, calm.processes);
  assert.equal(
    stands({ ps: () => "ps: illegal option\n" }).processes,
    "not read: a line of ps is no process: ps: illegal option",
  );
  assert.equal(stands({ lsappinfo: () => foundNone }).registered, "none");
  assert.equal(
    stands({ lsappinfo: () => "no such command\n" }).registered,
    "not read: lsappinfo names no application: no such command",
  );
  assert.equal(
    stands({ hasProcess: () => true }).registered,
    'ASN:0x0-0xedeede-"Safari", its process 61330, and a process of that number is there',
  );
  // of two, the one whose number is not given hides no other
  const answers = new Map([
    ["com.apple.Safari", 'ASN:0x0-0xedeede-"Safari": ASN:0x0-0x2c42c4-"Safari":\n'],
    ['ASN:0x0-0xedeede-"Safari":', ""],
    ['ASN:0x0-0x2c42c4-"Safari":', numbered(77)],
  ]);
  assert.equal(
    stands({ lsappinfo: (...words) => answers.get((words.at(-1) ?? "").replace("bundleid=", "")) ?? notRead() })
      .registered,
    'ASN:0x0-0xedeede-"Safari", its process not read: lsappinfo gives no number of it: ""; ASN:0x0-0x2c42c4-"Safari", its process 77, and no process of that number is there',
  );
});

test("the Mac's session is opened with the Mac's readers, and the iPhone's error says nothing of the Mac's processes", {
  skip: process.platform === "darwin" && "it would start the Mac's own safaridriver",
}, async (t) => {
  for (const [session, says] of [
    [{ target: "mac", mac: { readers: macOf([]), before: calm } }, true],
    [{ target: "ios", device: "U-1" }, false],
  ] as const) {
    const { held } = heldSessions(safariDriven);
    const { thrown } = await unopenedBy(t, async () => openSafari("safari", held, session, commandBound));
    t.mock.timers.reset();
    assert.equal(thrown.includes("\nThe Mac as the session failed"), says, thrown);
  }
});
