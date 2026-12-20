// node reference/press/ios.ts [--write]: whether apple.com draws a pressed look under a held finger in Safari on the
// iOS simulator's iPhone, run on the Mac's host (its screen unlocked and shown), as `npm run safari -- --ios` runs: on an
// iPhone onegate simulator makes for the run, the script starting itself again under it.
// Safari on iOS draws :active only on a page that listens for touches, and a listener added by addEventListener is not
// visible to the page, so the press's :active is that evidence; the control pages check the instrument. --write writes
// reference/press/ios-records.ts.
import { createServer } from "node:http";
import { join } from "node:path";
import { root } from "../../browser/harness/parts.ts";
import { type Browser, commandBound, openSafari } from "../../browser/safari/safari.ts";
import {
  deviceRuntime,
  givenDevice,
  lockedScreen,
  macScreen,
  macScreenLocked,
  onNewSimulator,
  onScreen,
  prepareDevice,
  stopSignals,
} from "../../scripts/safari.ts";
import { isObject } from "../asc/asc.ts";
import { tsLiteral, writeRecord } from "../records.ts";

interface Target {
  readonly probe: string;
  readonly select: string;
}

interface Spec {
  readonly name: string;
  readonly url: string;
  readonly inject?: { readonly into: string; readonly html: string };
  readonly targets: readonly Target[];
}

// past a tap's, short of a long press's callout
const heldPressMs = 300;

// a reading once is no finding
const tries = 3;

const props = ["color", "background-color", "border-top-color", "border-top-width"] as const;

function control(listens: boolean): string {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>button{font:17px system-ui;padding:12px 24px;border:1px solid transparent;border-radius:980px;background:rgb(0,113,227);color:#fff}button:active{background:rgb(255,0,0)}</style></head><body${listens ? ' ontouchstart=""' : ""}><p style="height:200px"></p><button class="press">Buy</button></body></html>`;
}

const specs = (port: number): readonly Spec[] => [
  {
    name: "control-listening",
    url: `http://127.0.0.1:${String(port)}/listening`,
    targets: [{ probe: "button", select: "button.press" }],
  },
  {
    name: "control-silent",
    url: `http://127.0.0.1:${String(port)}/silent`,
    targets: [{ probe: "button", select: "button.press" }],
  },
  {
    name: "home",
    url: "https://www.apple.com/",
    targets: [
      { probe: "button", select: ".section-hero .tile-ctas .button:not(.button-secondary)" },
      { probe: "button.secondary", select: ".section-hero .tile-ctas .button-secondary" },
      { probe: "tile.dark-button", select: ".tile-wrapper.theme-dark .button:not(.button-secondary)" },
      { probe: "tile.dark-button-secondary", select: ".tile-wrapper.theme-dark .button-secondary" },
    ],
  },
  {
    name: "store",
    url: "https://www.apple.com/store",
    inject: {
      into: ".rs-page-content, main, body",
      // below the sticky bar, where a scroll can bring them to the window's middle
      html: `<div class="cui-press-probe" style="padding-top: 400px">${["", "button-secondary", "button-secondary-neutral"].map((c) => `<a href="#cui-press" class="button ${c}">Buy</a>`).join(" ")}</div>`,
    },
    targets: ["", "button-secondary", "button-secondary-neutral"].map((c) => ({
      probe: c === "" ? "button" : `button.${c.replace("button-", "")}`,
      select: `.cui-press-probe .button${c === "" ? ":not([class*=' button-'])" : `.${c}`}`,
    })),
  },
];

type Styles = Readonly<Record<string, string>>;

export interface State {
  readonly styles: Styles;
  readonly active: boolean;
  readonly hover: boolean;
  readonly gone?: string;
}

export interface Reading {
  readonly html: string;
  readonly hit: boolean;
  readonly rest: State;
  readonly held: State;
  // from just before the finger went down to just after the held state was read; a record taken before it was timed
  // has none
  readonly heldMs?: number;
  readonly lifted: State;
}

export interface PageReading {
  readonly url: string;
  readonly handlers: readonly string[];
  readonly probes: Readonly<Record<string, readonly (Reading | null)[]>>;
}

async function evaluate(browser: Browser, source: string): Promise<unknown> {
  return browser.executeScript(`return (${source})`, []);
}

function fields(value: unknown, what: string): Readonly<Record<string, unknown>> {
  if (!isObject(value)) {
    throw new Error(`ios: the page handed back no ${what}`);
  }
  return value;
}

function stringOf(value: unknown, what: string): string {
  if (typeof value !== "string") {
    throw new Error(`ios: the page handed back no ${what}`);
  }
  return value;
}

function numberOf(value: unknown, what: string): number {
  if (typeof value !== "number") {
    throw new Error(`ios: the page handed back no ${what}`);
  }
  return value;
}

function booleanOf(value: unknown, what: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`ios: the page handed back no ${what}`);
  }
  return value;
}

function stateFrom(value: unknown): State {
  const state = fields(value, "state");
  const styles = Object.fromEntries(
    Object.entries(fields(state["styles"], "styles")).map(([prop, read]) => [prop, stringOf(read, prop)]),
  );
  const gone = state["gone"];
  return {
    styles,
    active: booleanOf(state["active"], ":active"),
    hover: booleanOf(state["hover"], ":hover"),
    ...(typeof gone === "string" ? { gone } : {}),
  };
}

async function stateOf(browser: Browser, select: string): Promise<State> {
  return stateFrom(
    await evaluate(
      browser,
      `(() => {
      const el = document.querySelector(${JSON.stringify(select)});
      if (!el) return { styles: {}, active: false, hover: false, gone: location.href };
      const cs = getComputedStyle(el);
      const styles = {};
      for (const p of ${JSON.stringify(props)}) styles[p] = cs.getPropertyValue(p);
      return { styles, active: el.matches(":active"), hover: el.matches(":hover") };
    })()`,
    ),
  );
}

const handlersSource = `(() => {
  const found = [];
  for (const [name, node] of [["window", window], ["document", document], ["body", document.body]]) {
    for (const type of ["ontouchstart", "ontouchend", "ontouchmove"]) {
      if (node[type] != null) found.push(name + "." + type);
      if (node.getAttribute && node.getAttribute(type) !== null) found.push(name + "[" + type + "]");
    }
  }
  return found;
})()`;

async function touch(browser: Browser, actions: readonly Record<string, unknown>[]): Promise<void> {
  return browser.performActions([{ type: "pointer", id: "cui-finger", parameters: { pointerType: "touch" }, actions }]);
}

async function readTarget(browser: Browser, target: Target): Promise<Reading | null> {
  const found = await evaluate(
    browser,
    `(() => {
      const el = document.querySelector(${JSON.stringify(target.select)});
      if (!el) return null;
      // a link's tap goes nowhere: the finger lifts on it
      if (el.matches("a[href]")) el.setAttribute("href", "#cui-press");
      el.scrollIntoView({ block: "center" });
      return el.tagName.toLowerCase() + " {" + [...el.classList].slice(0, 3).join(" ") + "}";
    })()`,
  );
  if (found === null) {
    return null;
  }
  const html = stringOf(found, "target");
  // the page settled where it scrolled (Safari's bars too) before the target's middle is taken
  await browser.pause(1000);
  const place = fields(
    await evaluate(
      browser,
      `(() => {
      const el = document.querySelector(${JSON.stringify(target.select)});
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const top = document.elementFromPoint(cx, cy);
      // WebDriver's viewport is the visual one, which Safari's bars move against the layout's
      const v = window.visualViewport;
      return { x: Math.round(cx - v.offsetLeft), y: Math.round(cy - v.offsetTop), hit: top !== null && (top === el || el.contains(top)) };
    })()`,
    ),
    "place",
  );
  const rest = await stateOf(browser, target.select);
  const at = {
    type: "pointerMove",
    duration: 0,
    origin: "viewport",
    x: numberOf(place["x"], "x"),
    y: numberOf(place["y"], "y"),
  };
  // timed as the kit's touch press times its own (browser/harness/run.ts's heldPress), which is judged within it
  const from = performance.now();
  await touch(browser, [at, { type: "pointerDown", button: 0 }]);
  await browser.pause(heldPressMs);
  const down = await stateOf(browser, target.select);
  const heldMs = Math.round(performance.now() - from);
  await touch(browser, [{ type: "pointerUp", button: 0 }]);
  // the input state cleared, so the next press starts with no finger down
  await browser.releaseActions();
  await browser.pause(1000);
  const lifted = await stateOf(browser, target.select);
  return { html, hit: booleanOf(place["hit"], "hit"), rest, held: down, heldMs, lifted };
}

async function load(browser: Browser, spec: Spec): Promise<void> {
  await browser.url(spec.url);
  await browser.pause(4000);
  if (spec.inject !== undefined) {
    await evaluate(
      browser,
      `document.querySelector(${JSON.stringify(spec.inject.into)}).insertAdjacentHTML("afterbegin", ${JSON.stringify(spec.inject.html)})`,
    );
  }
}

// each target on the page loaded anew, as a press can leave state behind
async function readPage(browser: Browser, spec: Spec): Promise<PageReading> {
  const probes: Record<string, (Reading | null)[]> = {};
  for (const target of spec.targets) {
    const readings: (Reading | null)[] = [];
    for (let attempt = 0; attempt < tries; attempt += 1) {
      // said before each step, so a run Safari ends names the page and the target it was on
      const at = `${spec.name} ${target.probe} try ${String(attempt + 1)} of ${String(tries)}`;
      console.error(`ios: ${at}: loading ${spec.url}`);
      await load(browser, spec);
      const reading = await readTarget(browser, target);
      console.error(
        reading === null
          ? `ios: ${at}: no element matches ${target.select}`
          : `ios: ${at}: held ${String(reading.heldMs)} ms, :active ${String(reading.held.active)} held, ${String(reading.lifted.active)} lifted`,
      );
      readings.push(reading);
    }
    probes[target.probe] = readings;
  }
  const handlers = await evaluate(browser, handlersSource);
  if (!Array.isArray(handlers)) {
    throw new Error("ios: the page handed back no handlers");
  }
  const url = new URL(spec.url);
  return {
    // the control's own address, its port the run's, by its path alone
    url: url.hostname === "127.0.0.1" ? url.pathname : spec.url,
    handlers: handlers.map((one: unknown) => stringOf(one, "handler")),
    probes,
  };
}

async function main(write: boolean, udid: string): Promise<void> {
  const server = createServer((request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(control(request.url === "/listening"));
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("ios: the control's server has no port");
  }
  const screen = macScreen(`node reference/press/ios.ts in ${root}, pid ${String(process.pid)}`, "as it is");
  const result = await onScreen(screen, stopSignals, async (held) => {
    if (macScreenLocked()) {
      return undefined;
    }
    prepareDevice(udid);
    const runtime = deviceRuntime(udid);
    const browser = await openSafari(held, { target: "ios", device: udid }, commandBound);
    try {
      const pages: Record<string, PageReading> = {};
      for (const spec of specs(address.port)) {
        pages[spec.name] = await readPage(browser, spec);
      }
      return {
        browser: `Safari ${String(browser.capabilities.browserVersion)} on the iOS ${runtime} simulator's iPhone`,
        date: new Date().toISOString(),
        pages,
      };
    } finally {
      // a session the simulator ended already is no failure of its own: the error that ended it is the run's
      await browser.deleteSession().catch((error: unknown) => {
        console.error("ios: ending the session:", error instanceof Error ? error.message : String(error));
      });
    }
  });
  server.close();
  if (result === undefined) {
    throw new Error(`ios: ${lockedScreen}`);
  }
  console.log(JSON.stringify(result, null, 2));
  if (write) {
    const file = join(root, "reference", "press", "ios-records.ts");
    writeRecord(
      file,
      `// Code generated by node reference/press/ios.ts --write: apple.com's pill buttons under a finger held down in Safari on the iOS simulator's iPhone, and the control's two pages. DO NOT EDIT.\nexport const iosPress = ${tsLiteral(result, "", "export const iosPress = ".length)} as const;\n`,
    );
    console.log(`wrote ${file}`);
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const udid = givenDevice(args);
    if (udid === undefined) {
      process.exit(onNewSimulator(import.meta.filename, args) ? 0 : 1);
    }
    await main(args.includes("--write"), udid);
    process.exit(0);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
