// decision 102

import { ChildProcess } from "node:child_process";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { getSystemErrorMessage, getSystemErrorName } from "node:util";
import logger from "@wdio/logger";
import WebDriver, { type Client } from "webdriver";
import type { PageReading } from "../../reference/press/ios.ts";
import { iosPress } from "../../reference/press/ios-records.ts";
import type { HeldScreen } from "../../scripts/safari.ts";
import { html, readSheet } from "../harness/document.ts";
import {
  call,
  centerScrolledIntoView,
  type Driver,
  type Json,
  type PressBound,
  WindowRefused,
} from "../harness/driver.ts";
import { rest } from "../harness/input.ts";
import { root } from "../harness/parts.ts";
import type { PlannedCase, PlannedLook } from "../harness/plan.ts";
import { openCase, ready, runCase } from "../harness/run.ts";
import { hasProcess, isRunning } from "../harness/scratch.ts";
import { type Selection, type Target as SelectTarget, select } from "../harness/select.ts";

export type Target = Extract<SelectTarget, "mac" | "ios">;

export function skipLines(skips: ReadonlyMap<string, number>): string[] {
  return [...skips]
    .toSorted(([, one], [, other]) => other - one)
    .map(([reason, count]) => `safari: ${String(count)} not read: ${reason}`);
}

// a locked screen's Safari draws no frame and takes no input
export function screenLocked(ioreg: string): boolean {
  return /<key>CGSSessionScreenIsLocked<\/key>\s*<true\/>/.test(ioreg);
}

// What a Mac is asked where a session of its Safari is: scripts/safari.ts's macReaders on the Mac, and values in a test.
// None raises a window that asks for consent, and none drives anything.
export interface MacReaders {
  readonly ioreg: () => string;
  // os.loadavg()'s three
  readonly load: () => readonly number[];
  // a line of each process: its number, its parent's, how long it has run, its state and its program's path
  readonly ps: () => string;
  readonly lsappinfo: (...words: readonly string[]) => string;
  readonly hasProcess: (pid: number) => boolean;
  // where writeLog puts what the macOS log holds of the time between the two
  readonly logFile: string;
  readonly writeLog: (from: Date, to: Date) => void;
}

// a Mac as it stands at a moment, each reading in words, a failed one's own among them
export interface MacStands {
  readonly load: string;
  readonly processes: string;
  readonly registered: string;
}

// what a reading says, or in its place why it says nothing, so that one that fails hides no other
function said(read: () => string): string {
  try {
    return read();
  } catch (error) {
    return `not read: ${messageOf(error)}`;
  }
}

// Safari itself and safaridriver, by the whole name of the program: Safari's helpers, an iPhone's MobileSafari and the
// command that reads this have others
function safariProcesses(ps: string): string {
  const found = ps
    .split("\n")
    .filter((line) => line.trim() !== "")
    .flatMap((line) => {
      const [, pid, parent, ran, state, program] = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(.*\S)\s*$/.exec(line) ?? [];
      if (program === undefined) {
        throw new Error(`a line of ps is no process: ${line}`);
      }
      // of one that has ended and is not collected yet ps writes "<defunct>" and no name
      const name = program.slice(program.lastIndexOf("/") + 1);
      return name === "Safari" || name === "safaridriver"
        ? [`${name} ${String(pid)}, its parent ${String(parent)}, running for ${String(ran)}, state ${String(state)}`]
        : [];
    });
  return found.length === 0 ? "none of Safari or safaridriver" : found.join("; ");
}

// each program that macOS has registered as Safari, of which the driver takes one for a Safari to use, though the process
// it stood for may be gone
function registeredSafaris(mac: Pick<MacReaders, "lsappinfo" | "hasProcess">): string {
  const found = mac.lsappinfo("find", "bundleid=com.apple.Safari");
  const names = found.match(/ASN:0x[0-9a-f]+-0x[0-9a-f]+(?:-"[^"]*")?:/gi) ?? [];
  if (names.length === 0 && found.trim() !== "") {
    throw new Error(`lsappinfo names no application: ${found.trim()}`);
  }
  const each = names.map((name) => {
    const process = said(() => {
      const answer = mac.lsappinfo("info", "-only", "pid", name);
      const pid = /^\s*pid = (\d+) /m.exec(answer)?.[1];
      if (pid === undefined) {
        throw new Error(`lsappinfo gives no number of it: "${answer.trim()}"`);
      }
      return `${pid}, ${mac.hasProcess(Number(pid)) ? "and a process of that number is there" : "and no process of that number is there"}`;
    });
    return `${name.slice(0, -1)}, its process ${process}`;
  });
  return each.length === 0 ? "none" : each.join("; ");
}

export function macStands(mac: Pick<MacReaders, "load" | "ps" | "lsappinfo" | "hasProcess">): MacStands {
  return {
    load: said(() =>
      mac
        .load()
        .map((load) => load.toFixed(2))
        .join(", "),
    ),
    processes: said(() => safariProcesses(mac.ps())),
    registered: said(() => registeredSafaris(mac)),
  };
}

function standsLines(stands: MacStands): string {
  return `  load over 1, 5 and 15 minutes: ${stands.load}
  processes: ${stands.processes}
  registered as Safari: ${stands.registered}`;
}

// each case's document at a path of its own, so Safari caches none
interface Pages {
  readonly origin: string;
  show: (document: string) => string;
  close: () => Promise<void>;
}

async function serve(): Promise<Pages> {
  let current = "";
  let shown = 0;
  const server: Server = createServer((request, response) => {
    const url = request.url ?? "/";
    if (url.startsWith("/fonts/") && /^\/fonts\/[\w-]+\.woff2$/.test(url)) {
      response.writeHead(200, { "content-type": "font/woff2", "access-control-allow-origin": "*" });
      response.end(readFileSync(join(root, url)));
      return;
    }
    if (url.startsWith("/case/")) {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(current);
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("safari: the page server has no port");
  }
  const origin = `http://127.0.0.1:${String(address.port)}`;
  return {
    origin,
    show(document) {
      current = document;
      shown += 1;
      return `${origin}/case/${String(shown)}`;
    },
    close: async () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          if (error === undefined) {
            resolve();
          } else {
            reject(error);
          }
        });
      }),
  };
}

export type Browser = Client;

// the longest a finger was down before its read where Safari drew no :active on apple.com's pills, which a touch press
// is judged within; the control's pages are the instrument's, not apple.com's
export function recordedPressBound(pages: Readonly<Record<string, PageReading>>): PressBound {
  const spans = Object.entries(pages)
    .filter(([name]) => !name.startsWith("control-"))
    .flatMap(([, page]) => Object.values(page.probes).flat())
    .flatMap((reading) => (reading === null || reading.held.active ? [] : [reading.heldMs]));
  return spans.length === 0
    ? {
        missing:
          "reference/press/ios-records.ts holds no span a finger was down before its read, which a press is judged within: record it with node reference/press/ios.ts --write on a quiet Mac",
      }
    : { ms: Math.max(...spans) };
}

// WebDriver's code points of the keys a driver is asked for (https://www.w3.org/TR/webdriver2/#keyboard-actions): a key
// Driver's type gains is refused here by the compiler until it has its own
const keys: Readonly<Record<Parameters<Driver["key"]>[0], string>> = { Tab: "\uE004", Escape: "\uE00C" };
const option = "\uE00A";

// each runs in the page whole, sent as its source, as driver.ts's do
function toolbarHeight(): number {
  return outerHeight - innerHeight;
}

function windowSize(): [number, number] {
  return [innerWidth, innerHeight];
}

// Option-Tab on the Mac: Safari's own Tab skips links by default
export function safariDriver(browser: Browser, target: Target): Driver {
  const pointer = async (actions: readonly Record<string, unknown>[]): Promise<void> =>
    browser.performActions([
      {
        type: "pointer",
        id: "cui-pointer",
        parameters: { pointerType: target === "mac" ? "mouse" : "touch" },
        actions,
      },
    ]);
  // WebDriver moves the pointer to a whole pixel; safaridriver refuses some elements (a table row) as an origin, so the
  // pointer goes to the element's center as the page places it
  const onto = async (selector: string): Promise<Record<string, unknown>> => {
    const [x, y] = await driver.evaluate(centerScrolledIntoView, selector);
    return { type: "pointerMove", duration: 0, origin: "viewport", x: Math.round(x), y: Math.round(y) };
  };
  // safaridriver hands back a script's value as JSON, typed as the page function's result, as Playwright's
  // page.evaluate types it: the protocol's own answer is any
  const executeScript: <R>(script: string, args: []) => Promise<R> = browser.executeScript.bind(browser);
  const driver: Driver = {
    stickyHover: target === "ios",
    pressBound: target === "ios" ? recordedPressBound(iosPress.pages) : null,
    now: () => performance.now(),
    evaluate: async <A extends Json | undefined, R>(fn: (arg: A) => R | Promise<R>, arg: A): Promise<R> =>
      executeScript<R>(`return ${call(fn, arg)}`, []),
    hover: async (selector) => {
      await pointer([await onto(selector)]);
    },
    click: async (selector) => {
      await pointer([await onto(selector), { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 }]);
    },
    down: async () => pointer([{ type: "pointerDown", button: 0 }]),
    up: async () => pointer([{ type: "pointerUp", button: 0 }]),
    move: async (x, y) => pointer([{ type: "pointerMove", duration: 0, origin: "viewport", x, y }]),
    key: async (key) => {
      const pressed = key === "Tab" && target === "mac" ? [option, keys.Tab] : [keys[key]];
      await browser.performActions([
        {
          type: "key",
          id: "cui-keys",
          actions: [
            ...pressed.map((value) => ({ type: "keyDown", value })),
            ...pressed.toReversed().map((value) => ({ type: "keyUp", value })),
          ],
        },
      ]);
    },
    resize: async (width, height) => {
      if (target === "mac") {
        const toolbar = await driver.evaluate(toolbarHeight, undefined);
        await browser.setWindowRect(null, null, width, height + toolbar);
      }
      const [innerWidth, innerHeight] = await driver.evaluate(windowSize, undefined);
      if (innerWidth !== width || (target === "mac" && innerHeight !== height)) {
        const message = `Safari's window is ${String(innerWidth)} by ${String(innerHeight)}px where the case reads ${String(width)} by ${String(height)}px`;
        // the iPhone's window is its own: another width is another iPhone, or one turned, on which no case would be read
        throw target === "mac"
          ? new WindowRefused(message)
          : new Error(`${message}: read an iPhone ${String(width)}px wide, upright`);
      }
    },
  };
  return driver;
}

export interface Tally {
  // each case whose every check was read, none failed
  passed: number;
  // each case none of whose read checks failed, where a check or a width was not read; skips says why
  inPart: number;
  failed: number;
  readonly failures: string[];
  readonly skips: Map<string, number>;
}

function skip(tally: Tally, reason: string): void {
  tally.skips.set(reason, (tally.skips.get(reason) ?? 0) + 1);
}

async function readCase(
  browser: Browser,
  pages: Pages,
  target: Target,
  look: PlannedLook,
  testCase: PlannedCase,
  selection: Exclude<Selection, { skip: string }>,
  tally: Tally,
  label: string,
  step: (name: string) => void,
): Promise<void> {
  const driver = safariDriver(browser, target);
  const body = { example: testCase.markup, dark: testCase.dark, lang: testCase.lang };
  step("loading its page");
  // answered once the page has loaded: a session asked for no page load strategy has WebDriver's own, "normal"
  await browser.navigateTo(pages.show(html(readSheet(look.set, `${pages.origin}/fonts/`), body, look.set)));
  const widthsRefused: WindowRefused[] = [];
  const refused = (refusal: WindowRefused): void => {
    widthsRefused.push(refusal);
    skip(tally, `a window the Mac's screen does not hold: ${refusal.message}`);
  };
  const opened = await openCase(driver, testCase, selection.steps, refused);
  if (opened === undefined) {
    return;
  }
  for (const { reason } of selection.unread) {
    skip(tally, reason);
  }
  step(
    driver.pressBound === null ? "readying the page" : "readying the page, a warm-up touch on a bare corner included",
  );
  await ready(driver, { touch: testCase.touch, forcedColors: false });
  if (target === "mac") {
    await rest(driver);
  }
  const failures: string[] = [];
  step(`reading its checks at ${[...opened.steps.keys()].join(", ")}px`);
  const judge = async (): Promise<void> =>
    runCase(
      driver,
      look,
      testCase,
      opened.width,
      opened.steps,
      ({ pass, message }) => {
        if (!pass) {
          failures.push(message);
        }
      },
      refused,
    );
  if (sessionsOf(target) === "one each") {
    // a finger the case left down ends with its session
    await judge();
  } else {
    // a button the case left down is let go before the next case; a failure to let go after the checks failed is
    // said, as the checks' failure is the case's
    try {
      await judge();
    } catch (error) {
      await browser.releaseActions().catch((released: unknown) => {
        console.error(`${label}: letting go of its pointer: ${messageOf(released)}`);
      });
      throw error;
    }
    step("letting go of its pointer");
    await browser.releaseActions();
  }
  if (failures.length === 0) {
    tally[widthsRefused.length + selection.unread.length === 0 ? "passed" : "inPart"] += 1;
  } else {
    tally.failed += 1;
    tally.failures.push(`✘ ${label}`, ...failures);
  }
}

export interface Session {
  readonly target: Target;
  readonly device?: string;
}

// the Mac that a session of its own Safari is asked of, and how it stood just before
export interface MacSession {
  readonly readers: MacReaders;
  readonly before: MacStands;
}

// a session of the Mac's Safari has the Mac's readers with it, and an iPhone's has none
export type Asked = { readonly target: "mac"; readonly mac: MacSession } | (Session & { readonly target: "ios" });

export interface CommandBound {
  readonly connectionRetryTimeout: number;
  readonly connectionRetryCount: number;
}

// A WebDriver command safaridriver leaves unanswered is given up after 60 s, once: webdriver's own default, 120 s tried
// four times, waited 8 minutes on an iPhone's touch before naming it. The slowest command seen to answer is a fresh
// iPhone's first touch, 6.3 s, and a session's start with the first case's page, warm-up and checks took under 16 s
// (2026-12-15), so 60 s is past both with room for a loaded Mac and still ends a stalled run in a minute. No command is
// tried again, a session's start included, which a new session each iPhone case makes many of: a refused connection
// fails that case, naming it, where a retry would hide what the driver did.
export const commandBound: CommandBound = { connectionRetryTimeout: 60_000, connectionRetryCount: 0 };

// The one place a WebDriver session is made. webdriver starts a safaridriver for it, on a free port, and asks it for the
// session alone: no window's handle, no BiDi session (it asks Safari for none) and no timeout.
// A script and a page's load are so ended by safaridriver's own timeouts, by WebDriver's standard 30 s and 300 s: a load
// is given up at commandBound before that. On the iPhone too, scripts that wait for a promise (failedFaces) ran with none
// set, in npm run safari's run of 2026-12-23 at fc2c28c.
// stdout is a program's result alone, so nothing of a session is printed there. logLevel is that of webdriver's own
// lines; the start of a safaridriver and what it writes have loggers of their own, at "info" where nothing sets them.
// "Started SafariDriver in <n>ms" and safaridriver's stdout are "info" lines, which go to stdout; its stderr is "warn"
// lines, "WARN safaridriver: …", which go to stderr. At "warn" its stderr alone is printed.
// Where a session of the Mac's Safari does not open, the error says how the Mac stood then, read before safaridriver is
// killed, as the kill changes it, and how it stood before the session was asked for. An iPhone's session is given no
// `mac` and says neither: its Safari is no process of the Mac's and nothing macOS has registered.
export async function openWebDriver(
  bound: CommandBound,
  capabilities: Browser["capabilities"],
  mac?: MacSession,
): Promise<Browser> {
  // webdriver names a session's safaridriver once the session is made: where it is not, the one it started would run on,
  // each later session be refused for it and Safari be left to it, so node says which it was, and it is ended here
  const started: ChildProcess[] = [];
  const keep = (message: unknown): void => {
    if (typeof message === "object" && message !== null && "process" in message) {
      if (message.process instanceof ChildProcess) {
        started.push(message.process);
      }
    }
  };
  for (const name of ["@wdio/utils", "safaridriver"]) {
    logger(name).setLevel("warn");
  }
  const asked = new Date();
  subscribe("child_process", keep);
  try {
    return await WebDriver.newSession({ logLevel: "error", ...bound, capabilities });
  } catch (error) {
    const failed = new Date();
    const stood = mac === undefined ? "" : stoodLines(mac);
    const ends: string[] = [];
    for (const driver of started) {
      const running = (): boolean => driver.exitCode === null && driver.signalCode === null;
      // one node gave no number never ran
      const killed = driver.pid !== undefined && running();
      if (killed) {
        // by the process itself, never its number, which may be another program's once this one ended
        driver.kill("SIGKILL");
        await endedInTime(running);
      }
      // from what node has once the wait is over: one that ended by itself just before the kill breaks its connection
      // before node hears of its end
      ends.push(`\n${endOf(driver, killed)}`);
    }
    // said here for the Mac's one session and the two probes', whose failure to open is no case's
    const words = unanswered(messageOf(error), `${String(bound.connectionRetryTimeout)} ms`);
    // after the kill, as it asks for a time that is over and may take long
    const log = mac === undefined ? "" : `\n${logLine(mac.readers, asked, failed)}`;
    throw new Error(`${words}${ends.join("")}${stood}${log}`, { cause: error });
  } finally {
    unsubscribe("child_process", keep);
  }
}

function stoodLines({ readers, before }: MacSession): string {
  const locked = said(() => (screenLocked(readers.ioreg()) ? "locked" : "not locked"));
  return `
The Mac as the session failed, before its safaridriver was ended here:
  screen: ${locked}
${standsLines(macStands(readers))}
The Mac just before the session was asked for:
${standsLines(before)}`;
}

function logLine({ logFile, writeLog }: MacReaders, asked: Date, failed: Date): string {
  const line = `The macOS log from the asking to the failure: ${logFile}`;
  try {
    writeLog(asked, failed);
    return line;
  } catch (error) {
    return `${line}, not whole: ${messageOf(error)}`;
  }
}

// how a safaridriver whose session did not open ended, `killed` where openWebDriver sent it SIGKILL
function endOf({ exitCode, pid, signalCode, spawnfile }: ChildProcess, killed: boolean): string {
  if (pid === undefined) {
    // node puts the system's error number, below 0, in the exit status's place for EACCES, EAGAIN, EMFILE, ENFILE and
    // ENOENT alone; any other it throws, and webdriver's error, said before this line, names it
    const reason = exitCode === null ? "" : `: ${getSystemErrorName(exitCode)}, ${getSystemErrorMessage(exitCode)}`;
    return `Its safaridriver, ${spawnfile}, could not be started${reason}.`;
  }
  if (exitCode === null && signalCode === null) {
    return `Its safaridriver, pid ${String(pid)}, still runs ${String(driverEndBound / 1000)}s after it was killed.`;
  }
  if (killed && signalCode === "SIGKILL") {
    return "Its safaridriver still ran and was killed, as its session did not open.";
  }
  const end = signalCode === null ? `exit status ${String(exitCode)}` : `the signal ${signalCode}`;
  return `Its safaridriver had ended by itself, with ${end}.`;
}

export function safariCapabilities(session: Session): Browser["capabilities"] {
  if (session.target === "mac") {
    return { browserName: "safari" };
  }
  // safaridriver's own capabilities, which webdriver's types do not name
  const iPhone = {
    browserName: "safari",
    platformName: "iOS",
    "safari:useSimulator": true,
    ...(session.device === undefined ? {} : { "safari:deviceUDID": session.device }),
  };
  return iPhone;
}

// held is onScreen's, by which the call is inside it, as safaridriver drives the one Safari, and a signal ends the session
// `who`, here and below, is the name of the run that calls, with which a line of its session's end begins
export async function openSafari(who: string, held: HeldScreen, session: Asked, bound: CommandBound): Promise<Browser> {
  return held.session(
    async () => openWebDriver(bound, safariCapabilities(session), session.target === "mac" ? session.mac : undefined),
    async (browser) => endIfOpen(who, browser),
  );
}

// a session ended already has no safaridriver to ask
export async function endIfOpen(who: string, browser: Browser): Promise<void> {
  const driver = browser.capabilities["wdio:driverPID"];
  if (driver !== undefined && isRunning(driver)) {
    await endSession(who, browser);
  }
}

// webdriver kills the session's safaridriver once the session is deleted, or the deleting failed, and does not wait for
// its end, and the package it starts one by refuses a second until node, its parent, has collected the first and told so:
// the next case's session was refused with "There is already a Safaridriver instance running"
export async function endSession(who: string, browser: Browser): Promise<void> {
  const driver = browser.capabilities["wdio:driverPID"];
  // a session safaridriver no longer answers is no failure of its own: the case's failure names what ended it
  await browser.deleteSession().catch((error: unknown) => {
    console.error(`${who}: ending the session: ${messageOf(error)}`);
  });
  if (driver !== undefined && !(await endedInTime(() => hasProcess(driver)))) {
    console.error(
      `${who}: safaridriver, pid ${String(driver)}, still runs ${String(driverEndBound / 1000)}s after it was killed`,
    );
  }
}

// waits for a killed safaridriver's end: false where it still runs after driverEndBound
async function endedInTime(running: () => boolean): Promise<boolean> {
  const killed = performance.now();
  while (running()) {
    if (performance.now() - killed > driverEndBound) {
      return false;
    }
    await setTimeout(20);
  }
  return true;
}

// ms given to a killed safaridriver, whose end is the system's to make
const driverEndBound = 10_000;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// webdriver's words for a command given up at the bound tell to raise it, where the command is what to look into
function unanswered(message: string, bound: string): string {
  return message.replace(
    /Request timed out! Consider increasing the "connectionRetryTimeout" option\. ?/,
    `no answer within ${bound}, tried once, `,
  );
}

export interface CaseReading {
  // the run, the part and the case, as its failure is headed: "[safari ios] pill-button touch press"
  readonly label: string;
  // `step` is said before each step is taken, so a failure names the one it was on
  read: (browser: Browser, step: (name: string) => void) => Promise<void>;
}

export type Sessions = "one each" | "one for all";

// On the iPhone each case is read in a session made for it and ended after it, so no case meets what another left:
// two runs' iPhone left the second case's first touch unanswered, after the first case let go of its finger
// (2026-12-15). On the Mac one session reads every case: no Mac command was left unanswered, and a session a case
// would open and close a Safari window on the Mac's one screen for each of most of the cases (10 of pill-button's
// 13), at a cost not measured.
export function sessionsOf(target: Target): Sessions {
  return target === "ios" ? "one each" : "one for all";
}

// Each case read in the sessions given, a case's failure naming its step and what failed there. The Mac's one session
// is opened before the first case, and a failure to open it ends the run, as no case can be read without it.
export async function readEachCase(
  open: () => Promise<Browser>,
  sessions: Sessions,
  cases: readonly CaseReading[],
  failed: (label: string, message: string) => void,
): Promise<void> {
  let shared: Browser | undefined;
  if (sessions === "one for all" && cases.length > 0) {
    console.error("safari: opening the one session of every case");
    shared = await open();
  }
  try {
    for (const { label, read } of cases) {
      let at = "";
      const step = (name: string): void => {
        at = name;
        console.error(`${label}: ${name}`);
      };
      let own: Browser | undefined;
      try {
        let browser = shared;
        if (browser === undefined) {
          step("opening its session");
          own = await open();
          browser = own;
        }
        await read(browser, step);
      } catch (error) {
        failed(label, `${at}: ${unanswered(messageOf(error), "the run's commandBound (browser/safari/safari.ts)")}`);
      } finally {
        if (own !== undefined) {
          await endSession("safari", own);
        }
      }
    }
  } finally {
    if (shared !== undefined) {
      await endSession("safari", shared);
    }
  }
}

export async function runSafari(held: HeldScreen, session: Asked, looks: readonly PlannedLook[]): Promise<Tally> {
  return readLooks(async () => openSafari("safari", held, session, commandBound), session.target, looks);
}

export async function readLooks(
  open: () => Promise<Browser>,
  target: Target,
  looks: readonly PlannedLook[],
): Promise<Tally> {
  const tally: Tally = { passed: 0, inPart: 0, failed: 0, failures: [], skips: new Map() };
  const cases: CaseReading[] = [];
  const pages = await serve();
  for (const look of looks) {
    for (const testCase of look.cases) {
      const selection = select(testCase, target);
      if ("skip" in selection) {
        skip(tally, selection.skip);
        continue;
      }
      const label = `[safari ${target}] ${look.part} ${testCase.name}`;
      cases.push({
        label,
        read: async (browser, step) => readCase(browser, pages, target, look, testCase, selection, tally, label, step),
      });
    }
  }
  try {
    await readEachCase(open, sessionsOf(target), cases, (label, message) => {
      tally.failed += 1;
      tally.failures.push(`✘ ${label}`, message);
    });
  } finally {
    await pages.close();
  }
  return tally;
}
