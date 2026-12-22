// decision 102

import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { Key, remote } from "webdriverio";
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

export type Browser = Awaited<ReturnType<typeof remote>>;

// the longest a finger was down before its read where Safari drew no :active on apple.com's pills, which a touch press
// is judged within; the control's pages are the instrument's, not apple.com's
export function recordedPressBound(pages: Readonly<Record<string, PageReading>>): PressBound {
  const spans = Object.entries(pages)
    .filter(([name]) => !name.startsWith("control-"))
    .flatMap(([, page]) => Object.values(page.probes).flat())
    .flatMap((reading) =>
      reading === null || reading.held.active || reading.heldMs === undefined ? [] : [reading.heldMs],
    );
  return spans.length === 0
    ? {
        missing:
          "reference/press/ios-records.ts holds no span a finger was down before its read, which a press is judged within: record it with node reference/press/ios.ts --write on a quiet Mac",
      }
    : { ms: Math.max(...spans) };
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
      const pressed = key === "Tab" && target === "mac" ? [Key.Alt, Key.Tab] : [Key[key]];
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
        const toolbar = await browser.execute(() => outerHeight - innerHeight);
        await browser.setWindowRect(null, null, width, height + toolbar);
      }
      const [innerWidth, innerHeight] = await browser.execute(() => [window.innerWidth, window.innerHeight]);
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
  passed: number;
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
  await browser.url(pages.show(html(readSheet(look.set, `${pages.origin}/fonts/`), body, look.set)));
  const refused = (refusal: WindowRefused): void => {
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
    tally.passed += 1;
  } else {
    tally.failed += 1;
    tally.failures.push(`✘ ${label}`, ...failures);
  }
}

export interface Session {
  readonly target: Target;
  readonly device?: string;
}

export interface CommandBound {
  readonly connectionRetryTimeout: number;
  readonly connectionRetryCount: number;
}

// A WebDriver command safaridriver leaves unanswered is given up after 60 s, once: WebdriverIO's own default, 120 s tried
// four times, waited 8 minutes on an iPhone's touch before naming it. The slowest command seen to answer is a fresh
// iPhone's first touch, 6.3 s, and a session's start with the first case's page, warm-up and checks took under 16 s
// (2026-12-16), so 60 s is past both with room for a loaded Mac and still ends a stalled run in a minute. No command is
// tried again, a session's start included, which a new session each iPhone case makes many of: a refused connection
// fails that case, naming it, where a retry would hide what the driver did.
export const commandBound: CommandBound = { connectionRetryTimeout: 60_000, connectionRetryCount: 0 };

// the one place a WebDriver session is made: `where` is safaridriver's capabilities, or a server's address with them
export async function openWebDriver(
  bound: CommandBound,
  where: {
    readonly capabilities: WebdriverIO.Capabilities;
    readonly hostname?: string;
    readonly port?: number;
    readonly path?: string;
  },
): Promise<Browser> {
  return remote({ logLevel: "error", ...bound, ...where });
}

// _held is onScreen's, and only proves the call is inside it: safaridriver drives the one Safari
export async function openSafari(_held: HeldScreen, session: Session, bound: CommandBound): Promise<Browser> {
  // safaridriver's own capabilities, which WebdriverIO's types do not name
  const iPhone = {
    browserName: "safari",
    platformName: "iOS",
    "safari:useSimulator": true,
    ...(session.device === undefined ? {} : { "safari:deviceUDID": session.device }),
  };
  return openWebDriver(bound, { capabilities: session.target === "mac" ? { browserName: "safari" } : iPhone });
}

// WebdriverIO signals the session's safaridriver and does not wait for its end, and starts no second one while it runs:
// the next case's session was refused with "There is already a Safaridriver instance running"
async function endSession(browser: Browser): Promise<void> {
  const driver = browser.capabilities["wdio:driverPID"];
  // a session safaridriver no longer answers is no failure of its own: the case's failure names what ended it
  await browser.deleteSession().catch((error: unknown) => {
    console.error(`safari: ending the session: ${messageOf(error)}`);
  });
  if (driver === undefined) {
    return;
  }
  const signalled = performance.now();
  while (runs(driver)) {
    if (performance.now() - signalled > driverEndBound) {
      console.error(
        `safari: safaridriver, pid ${String(driver)}, still runs ${String(driverEndBound / 1000)}s after its session ended`,
      );
      return;
    }
    await setTimeout(20);
  }
}

// ms given to a signalled safaridriver, which has nothing to do but close its port
const driverEndBound = 10_000;

function runs(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// WebdriverIO's words for a command given up at the bound tell to raise it, where the command is what to look into
function unanswered(message: string): string {
  return message.replace(
    /Request timed out! Consider increasing the "connectionRetryTimeout" option\. ?/,
    "no answer within the run's commandBound (browser/safari/safari.ts), tried once, ",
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
// (2026-12-16). On the Mac one session reads every case: no Mac command was left unanswered, and a session a case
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
  const shared = sessions === "one for all" && cases.length > 0 ? await open() : undefined;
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
        failed(label, `${at}: ${unanswered(messageOf(error))}`);
      } finally {
        if (own !== undefined) {
          await endSession(own);
        }
      }
    }
  } finally {
    if (shared !== undefined) {
      await endSession(shared);
    }
  }
}

export async function runSafari(held: HeldScreen, session: Session, looks: readonly PlannedLook[]): Promise<Tally> {
  const tally: Tally = { passed: 0, failed: 0, failures: [], skips: new Map() };
  const cases: CaseReading[] = [];
  const pages = await serve();
  for (const look of looks) {
    for (const testCase of look.cases) {
      const selection = select(testCase, session.target);
      if ("skip" in selection) {
        skip(tally, selection.skip);
        continue;
      }
      const label = `[safari ${session.target}] ${look.part} ${testCase.name}`;
      cases.push({
        label,
        read: async (browser, step) =>
          readCase(browser, pages, session.target, look, testCase, selection, tally, label, step),
      });
    }
  }
  try {
    await readEachCase(
      async () => openSafari(held, session, commandBound),
      sessionsOf(session.target),
      cases,
      (label, message) => {
        tally.failed += 1;
        tally.failures.push(`✘ ${label}`, message);
      },
    );
  } finally {
    await pages.close();
  }
  return tally;
}
