// decision 102

import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { Key, remote } from "webdriverio";
import type { PageReading } from "../../reference/press/ios.ts";
import { iosPress } from "../../reference/press/ios-records.ts";
import type { HeldScreen } from "../../scripts/safari.ts";
import { html, readSheet } from "../harness/document.ts";
import { call, centerScrolledIntoView, type Driver, type Json, type PressBound } from "../harness/driver.ts";
import { rest } from "../harness/input.ts";
import { root } from "../harness/parts.ts";
import type { PlannedCase, PlannedLook } from "../harness/plan.ts";
import { ready, runCase } from "../harness/run.ts";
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

// the Mac's screen holds no window so tall; the iPhone's window is its own
class WindowRefused extends Error {}

// Option-Tab on the Mac: Safari's own Tab skips links by default
function safariDriver(browser: Browser, target: Target): Driver {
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
        throw new WindowRefused(
          `Safari's window is ${String(innerWidth)} by ${String(innerHeight)}px where the case reads ${String(width)} by ${String(height)}px`,
        );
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
  selection: Selection,
  tally: Tally,
): Promise<void> {
  if ("skip" in selection) {
    skip(tally, selection.skip);
    return;
  }
  const driver = safariDriver(browser, target);
  // said before each step, so a run safaridriver stops answering names the case and the step it was on
  const say = (step: string): void => {
    console.error(`safari ${target}: ${look.part} ${testCase.name}: ${step}`);
  };
  const body = { example: testCase.markup, dark: testCase.dark, lang: testCase.lang };
  say("loading its page");
  await browser.url(pages.show(html(readSheet(look.set, `${pages.origin}/fonts/`), body, look.set)));
  try {
    await driver.resize(selection.first, testCase.height);
  } catch (error) {
    if (error instanceof WindowRefused) {
      skip(tally, `a window the Mac's screen does not hold: ${error.message}`);
      return;
    }
    throw error;
  }
  for (const { reason } of selection.unread) {
    skip(tally, reason);
  }
  say(
    driver.pressBound === null ? "readying the page" : "readying the page, a warm-up touch on a bare corner included",
  );
  await ready(driver, { touch: testCase.touch, forcedColors: false });
  if (target === "mac") {
    await rest(driver);
  }
  const failures: string[] = [];
  say(`reading its checks at ${[...selection.steps.keys()].join(", ")}px`);
  try {
    await runCase(driver, look, testCase, selection.first, selection.steps, ({ pass, message }) => {
      if (!pass) {
        failures.push(message);
      }
    });
  } finally {
    // a button or a finger a failed case left down is let go before the next case
    await browser.releaseActions();
  }
  if (failures.length === 0) {
    tally.passed += 1;
  } else {
    tally.failed += 1;
    tally.failures.push(`✘ [safari ${target}] ${look.part} ${testCase.name}`, ...failures);
  }
}

export interface Session {
  readonly target: Target;
  readonly device?: string;
}

// _held is onScreen's, and only proves the call is inside it: safaridriver drives the one Safari
export async function openSafari(_held: HeldScreen, session: Session): Promise<Browser> {
  // safaridriver's own capabilities, which WebdriverIO's types do not name
  const iPhone = {
    browserName: "safari",
    platformName: "iOS",
    "safari:useSimulator": true,
    ...(session.device === undefined ? {} : { "safari:deviceUDID": session.device }),
  };
  return remote({
    logLevel: "error",
    capabilities: session.target === "mac" ? { browserName: "safari" } : iPhone,
  });
}

export async function runSafari(held: HeldScreen, session: Session, looks: readonly PlannedLook[]): Promise<Tally> {
  const tally: Tally = { passed: 0, failed: 0, failures: [], skips: new Map() };
  const chosen = looks.flatMap((look) =>
    look.cases.map((testCase) => ({ look, testCase, selection: select(testCase, session.target) })),
  );
  const pages = await serve();
  const browser = await openSafari(held, session);
  try {
    for (const { look, testCase, selection } of chosen) {
      try {
        await readCase(browser, pages, session.target, look, testCase, selection, tally);
      } catch (error) {
        tally.failed += 1;
        tally.failures.push(
          `✘ [safari ${session.target}] ${look.part} ${testCase.name}`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }
  } finally {
    // a session safaridriver no longer answers is no failure of its own: the tally names the case that ended it, which
    // the session's error would replace
    await browser.deleteSession().catch((error: unknown) => {
      console.error(`safari: ending the session: ${error instanceof Error ? error.message : String(error)}`);
    });
    await pages.close();
  }
  return tally;
}
