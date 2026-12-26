// node reference/apple.com/probe.ts <page>: prints all that the page was read as, in JSON on stdout, and writes
// records/<page>.ts of what a look table or a sweep reads. It runs in Playwright's image, or, a page with
// browser: "chrome", in reference/chrome.Dockerfile's, by the command that a run outside it is refused with.

import { join } from "node:path";
import { type Browser, type CDPSession, chromium, type Frame, type Page as Window } from "@playwright/test";
import { chromiumArgs } from "../../browser/harness/page.ts";
import { root } from "../../browser/harness/parts.ts";
import { noCommand } from "../../scripts/words.ts";
import { endsAtText, place, wrongAnswer } from "../answer.ts";
import { imageRefusal, inImage } from "../image.ts";
import { type Ended, ident, isObject, type Reads, readsIn, tell, writeRecord } from "../records.ts";
import { pageRecord, readBy, readingOf, recordsDir } from "./apple.ts";
import { inPage } from "./page.ts";
import { specs } from "./pages.ts";
import { defaultWidths, given, type Page, type Point, type Probe, pageDefaults, probeDefaults } from "./spec.ts";

type InPage = keyof ReturnType<typeof inPage>;

function callText(name: InPage, arg: unknown): string {
  return `(${inPage.toString()})().${name}(${JSON.stringify(arg ?? null)})`;
}

// what a click or a tap hits is marked on the element itself: one the page draws anew for it is not known again
function markClicked(element: Node, by: string): void {
  const before: unknown = Reflect.get(element, "cuiClicked");
  Reflect.set(element, "cuiClicked", [...(Array.isArray(before) ? before.map(String) : []), by]);
}

const still = "*, *::before, *::after { transition: none !important; }";

// stringified in the page so an object keeps its keys' order; sent as a call expression, as Playwright evaluates a
// function's text as its value, never calling it, and a page's policy may forbid eval
async function call(frame: Frame, name: InPage, arg: unknown): Promise<unknown> {
  const text: unknown = await frame.evaluate(
    `(async () => { const v = await ${callText(name, arg)}; return v === undefined ? undefined : JSON.stringify(v); })()`,
  );
  return typeof text === "string" ? JSON.parse(text) : undefined;
}

interface Session {
  readonly window: Window;
  readonly devTools: CDPSession;
  readonly touch: boolean;
}

// the browser's own id of the document the window holds, another for each page loaded: an address that the page's script
// changes with no page loaded (pushState) keeps it, and a reload of the same address does not. Asked of the browser, as
// what is asked in the page may be ended by the very navigation it asks for
async function documentIn({ devTools }: Session): Promise<string> {
  const { frameTree } = await devTools.send("Page.getFrameTree");
  return frameTree.frame.loaderId;
}

interface DomNode {
  readonly nodeId?: number;
  readonly attributeNames?: readonly string[];
  readonly children?: readonly DomNode[];
  readonly shadowRoots?: readonly DomNode[];
  readonly contentDocument?: DomNode;
}

export function domNode(value: unknown): DomNode {
  if (!isObject(value)) {
    throw new Error("DOM.getDocument gave no node");
  }
  const list = (key: string): DomNode[] | undefined => {
    const items = value[key];
    return Array.isArray(items) ? items.map(domNode) : undefined;
  };
  const nodeId = value["nodeId"];
  const attributes = value["attributes"];
  const children = list("children");
  const shadowRoots = list("shadowRoots");
  const content = value["contentDocument"];
  return {
    ...(typeof nodeId === "number" ? { nodeId } : {}),
    // the protocol's one list of each attribute's name, then its value
    ...(Array.isArray(attributes) ? { attributeNames: attributes.filter((_, i) => i % 2 === 0).map(String) } : {}),
    ...(children === undefined ? {} : { children }),
    ...(shadowRoots === undefined ? {} : { shadowRoots }),
    ...(content === undefined ? {} : { contentDocument: domNode(content) }),
  };
}

export function find(
  node: DomNode,
  attribute: string,
  keys: readonly ("children" | "shadowRoots" | "contentDocument")[],
): DomNode | undefined {
  if (node.attributeNames?.includes(attribute) === true) {
    return node;
  }
  for (const key of keys) {
    const under = key === "contentDocument" ? [node.contentDocument ?? []].flat() : (node[key] ?? []);
    for (const child of under) {
      const found = find(child, attribute, keys);
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}

async function stateNode(session: Session, frame: Frame): Promise<number | undefined> {
  const { devTools } = session;
  if (frame === session.window.mainFrame()) {
    const { root: documentNode } = await devTools.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await devTools.send("DOM.querySelector", {
      nodeId: documentNode.nodeId,
      selector: "[data-cui-state]",
    });
    if (nodeId !== 0) {
      return nodeId;
    }
    // in a shadow root, which DOM.querySelector does not enter
    const whole = await devTools.send("DOM.getDocument", { depth: -1, pierce: true });
    return find(domNode(whole.root), "data-cui-state", ["children", "shadowRoots"])?.nodeId;
  }
  const iframe = await frame.frameElement();
  await iframe.evaluate((e) => {
    if (e instanceof Element) {
      e.setAttribute("data-cui-frame", "");
    }
  });
  const whole = await devTools.send("DOM.getDocument", { depth: -1, pierce: true });
  await iframe.evaluate((e) => {
    if (e instanceof Element) {
      e.removeAttribute("data-cui-frame");
    }
  });
  const doc = find(domNode(whole.root), "data-cui-frame", [
    "children",
    "contentDocument",
    "shadowRoots",
  ])?.contentDocument;
  if (doc?.nodeId === undefined) {
    throw new Error(`the page's session does not reach the document of ${frame.url()}`);
  }
  const { nodeId } = await devTools.send("DOM.querySelector", { nodeId: doc.nodeId, selector: "[data-cui-state]" });
  return nodeId;
}

function frameOf(session: Session, probe: Probe): Frame {
  if (probe.frame === undefined) {
    return session.window.mainFrame();
  }
  const frame = session.window.frames().find((f) => f.url().includes(probe.frame ?? ""));
  if (frame === undefined) {
    throw new Error(`no frame whose URL holds ${probe.frame}`);
  }
  return frame;
}

export type Action =
  | { readonly kind: "none" }
  | { readonly kind: "hover"; readonly target?: string; readonly at?: Point }
  | { readonly kind: "tap"; readonly target: string }
  | { readonly kind: "type"; readonly keys: readonly string[] }
  | { readonly kind: "click"; readonly target?: string; readonly at?: Point };

export function actionOf(probe: Probe, touch: boolean): Action {
  const actions = [
    probe.hover !== undefined || probe.hoverAt !== undefined ? "hover" : "",
    probe.tap !== undefined ? "tap" : "",
    probe.type !== undefined && probe.type.length > 0 ? "type" : "",
    probe.click !== undefined || probe.clickAt !== undefined ? "click" : "",
  ].filter((kind) => kind !== "");
  if (actions.length > 1) {
    throw new Error(`${actions.join(" and ")} on one probe: give it one action, and each its own probe`);
  }
  if (probe.hover !== undefined || probe.hoverAt !== undefined) {
    if (touch) {
      throw new Error("a hover on a touch spec");
    }
    return {
      kind: "hover",
      ...(probe.hover === undefined ? {} : { target: probe.hover }),
      ...(probe.hoverAt === undefined ? {} : { at: probe.hoverAt }),
    };
  }
  if (probe.tap !== undefined) {
    if (!touch) {
      throw new Error("a tap on a spec that is not touch");
    }
    return { kind: "tap", target: probe.tap };
  }
  if (probe.type !== undefined && probe.type.length > 0) {
    return { kind: "type", keys: probe.type };
  }
  if (probe.click !== undefined || probe.clickAt !== undefined) {
    return {
      kind: "click",
      ...(probe.click === undefined ? {} : { target: probe.click }),
      ...(probe.clickAt === undefined ? {} : { at: probe.clickAt }),
    };
  }
  return { kind: "none" };
}

// what a tap, typing or a click opens stays open as the window narrows; what a hover opens a resize may close
export function actionAt(action: Action, first: boolean): Action {
  return first || action.kind === "hover" ? action : { kind: "none" };
}

function empties(styles: unknown): string[] {
  return Object.entries(isObject(styles) ? styles : {})
    .filter(([, value]) => value === "")
    .map(([property]) => property);
}

// what a probe asked of its element and the page does not have: the page gives "" for a property that nothing sets, as a
// variable it renamed, and a check of "" would hold it to nothing
export function lacks(entry: Readonly<Record<string, unknown>>): string[] {
  const { styles, states, keyframes } = entry;
  const atRest = empties(styles);
  const inState = Object.entries(isObject(states) ? states : {}).flatMap(([state, under]) =>
    empties(under)
      .filter((property) => !atRest.includes(property))
      .map((property) => `${property} in ${state}`),
  );
  return [
    ...[...atRest, ...inState].map((property) => `${property} is empty: the page sets no such property`),
    ...Object.entries(isObject(keyframes) ? keyframes : {})
      .filter(([, frames]) => frames === null)
      .map(([rule]) => `@keyframes ${rule} not found`),
  ];
}

// why a probe's reading at a width is none
interface Null {
  readonly width: number;
  readonly probe: string;
  readonly why: string;
}

interface ClickedByLaterProbe {
  readonly width: number;
  readonly probe: string;
  readonly by: string;
  readonly where: "around" | "inside";
}

interface Measured {
  readonly raw: Readonly<Record<string, unknown>>;
  readonly nulls: readonly Null[];
  readonly clicked: readonly ClickedByLaterProbe[];
}

class Reading {
  private readonly taken = new Set<string>();
  readonly nulls: Null[] = [];
  readonly clicked: ClickedByLaterProbe[] = [];

  private readonly name: string;
  private readonly page: Page;
  private readonly session: Session;
  private readonly opened: string;

  constructor(name: string, page: Page, session: Session, opened: string) {
    this.name = name;
    this.page = page;
    this.session = session;
    this.opened = opened;
  }

  private async settle(ms: number): Promise<unknown> {
    return call(this.session.window.mainFrame(), "settle", ms);
  }

  async atWidth(width: number): Promise<Record<string, unknown>> {
    await this.whileOpen(`${this.name} at ${String(width)}px`, async () => {
      await this.session.window.setViewportSize({ width, height: 900 });
      await this.settle(this.page.settleMs ?? pageDefaults.settleMs);
    });
    const got: Record<string, unknown> = {};
    for (const probe of this.page.probes) {
      if (probe.widths !== undefined && !probe.widths.includes(width)) {
        continue;
      }
      await this.whileOpen(`${this.name}:${probe.name} at ${String(width)}px`, async () => {
        const frame = frameOf(this.session, probe);
        got[probe.name] = await this.probe(frame, probe, width);
        // gone before the next probe's action, which it could take
        if (probe.inject !== undefined) {
          await call(frame, "removeInjected", null);
        }
      });
    }
    return got;
  }

  // what is read after the page was left is another page's, whatever its probes find there, and what fails as the page
  // goes, or on the other page, does not say so: either way it is told that the page was left
  private async whileOpen(at: string, work: () => Promise<void>): Promise<void> {
    let said: string | undefined;
    let cause: unknown;
    try {
      await work();
      said = await this.leftFor();
    } catch (error) {
      cause = error;
      // a window that closed or crashed cannot be asked, and the error says so itself
      said = (await this.leftFor().catch(() => undefined)) ?? (error instanceof Error ? error.message : String(error));
    }
    if (said !== undefined) {
      throw new Error(`${at}: ${said}`, { cause });
    }
  }

  private async leftFor(): Promise<string | undefined> {
    return (await documentIn(this.session)) === this.opened
      ? undefined
      : `${this.page.url} was left for ${place(this.session.window.url())} while it was read, by what a probe up to here did or by a script of the page's own: nothing is read or written: read the other page by a spec of its own`;
  }

  private async probe(frame: Frame, probe: Probe, width: number): Promise<unknown> {
    const named = actionOf(probe, this.session.touch);
    const first = named.kind !== "none" && !this.taken.has(probe.name);
    const action = actionAt(named, first);
    if (first) {
      this.taken.add(probe.name);
    }
    const watched = first && probe.animations !== undefined;
    if (watched) {
      await call(frame, "watchAnimations", probe.animations);
    }
    await this.perform(frame, probe, action, width);
    const placed = await call(frame, "place", given(probe));
    if (!isObject(placed)) {
      throw new Error("place gave no object");
    }
    const { head, missing, selector } = placed;
    if (typeof missing === "string") {
      if (watched) {
        await call(frame, "animationsWatched", null);
      }
      const why = `no element matches its ${missing}, ${JSON.stringify(selector)}`;
      this.nulls.push({ width, probe: probe.name, why });
      return null;
    }
    if (typeof head !== "string") {
      throw new Error("place gave no text");
    }
    await this.tellClicked(frame, probe, width);
    return this.read(frame, probe, head, width, watched);
  }

  // a probe's own click, or an earlier probe's, is what it was written to read after
  private async tellClicked(frame: Frame, probe: Probe, width: number): Promise<void> {
    const hit = await call(frame, "clickedBy", null);
    if (!isObject(hit) || !Array.isArray(hit["around"]) || !Array.isArray(hit["inside"])) {
      throw new Error("clickedBy gave no lists");
    }
    const { around, inside } = hit;
    const { probes } = this.page;
    for (const { name } of probes.slice(probes.indexOf(probe) + 1)) {
      if ((around.includes(name) || inside.includes(name)) && probe.afterClickOf?.includes(name) !== true) {
        this.clicked.push({
          width,
          probe: probe.name,
          by: name,
          where: around.includes(name) ? "around" : "inside",
        });
      }
    }
  }

  private async perform(frame: Frame, probe: Probe, action: Action, width: number): Promise<void> {
    const mouse = this.session.window.mouse;
    switch (action.kind) {
      case "hover": {
        // scrolled first, so what it hovers is in the window
        await call(frame, "scrolledTo", probe.scroll ?? probeDefaults.scroll);
        let to: readonly [number, number];
        if (action.at !== undefined) {
          to = action.at(width);
        } else {
          const box = await frame
            .locator(action.target ?? "")
            .first()
            .boundingBox();
          if (box === null || box.width === 0 || box.height === 0) {
            throw new Error(`${action.target ?? ""} has no box to hover`);
          }
          to = [box.x + box.width / 2, box.y + box.height / 2];
        }
        // in steps, as a hand moves: apple.com's script opens a flyout on its own mouseover, 120ms on
        await mouse.move(to[0], to[1], { steps: 12 });
        await this.session.window.waitForTimeout(probe.hoveredMs ?? probeDefaults.hoveredMs);
        if (probe.pointer !== undefined) {
          const [x, y] = probe.pointer(width);
          await mouse.move(x, y, { steps: 6 });
          await this.settle(900);
        }
        return;
      }
      case "tap": {
        const target = frame.locator(action.target).first();
        await target.evaluate(markClicked, probe.name);
        await target.evaluate((e) => {
          e.scrollIntoView({ block: "center" });
        });
        await this.settle(900);
        const box = await target.boundingBox();
        if (box === null || box.width === 0 || box.height === 0) {
          throw new Error(`${action.target} has no box to tap`);
        }
        // Chromium's gesture recognizer makes a tap of these; a page scrolled after it keeps what it hovered
        const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        await this.session.devTools.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
        await this.session.devTools.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await this.settle(900);
        return;
      }
      case "type":
        for (const key of action.keys) {
          await this.session.window.keyboard.press(key);
          await this.session.window.waitForTimeout(150);
        }
        await this.session.window.waitForTimeout(probe.typedMs ?? probeDefaults.typedMs);
        return;
      case "click": {
        // a point: for a layer over the element that takes its click
        if (action.at !== undefined) {
          const [x, y] = action.at(width);
          const hit = await this.session.window.evaluateHandle<Element | null>(callText("elementAt", [x, y]));
          await hit.asElement()?.evaluate(markClicked, probe.name);
          await mouse.click(x, y);
        } else {
          const target = frame.locator(action.target ?? "").first();
          await target.evaluate(markClicked, probe.name);
          await target.click();
        }
        // the pointer off what it would leave hovered; or, once what opened has grown (moved at once, it lands beyond
        // it), to pointer inside it, which the pointer leaving would close
        if (probe.pointer !== undefined) {
          await this.settle(900);
        }
        const [x, y] = probe.pointer?.(width) ?? [0, 899];
        await mouse.move(x, y);
        if (probe.afterClickMs === undefined) {
          await this.settle(900);
        } else {
          await this.session.window.waitForTimeout(probe.afterClickMs);
        }
        break;
      }
      case "none":
        break;
    }
  }

  private async read(frame: Frame, probe: Probe, head: string, width: number, watched: boolean): Promise<unknown> {
    const values = await call(frame, "read", given(probe));
    if (!isObject(values)) {
      throw new Error("read gave no object");
    }
    let entry: Record<string, unknown> = { html: strip(head), ...values };
    if (watched) {
      entry = { ...entry, animations: await call(frame, "animationsWatched", null) };
    }
    if (probe.states !== undefined && probe.states.length > 0) {
      entry = { ...entry, states: await this.forceStates(frame, probe) };
    }
    this.nulls.push(...lacks(entry).map((why) => ({ width, probe: probe.name, why })));
    return entry;
  }

  private async forceStates(frame: Frame, probe: Probe): Promise<Record<string, unknown>> {
    const nodeId = await stateNode(this.session, frame);
    if (nodeId === undefined || nodeId === 0) {
      throw new Error("the DevTools session does not see the tagged element");
    }
    // transitions off, animations left running: ended, a filled one read at its base's value and ran again once the
    // still style went (ribbon:ribbon.link)
    const tag = await frame.addStyleTag({ content: still });
    await tag.evaluate((e) => {
      if (e instanceof Element) {
        e.setAttribute("data-cui-still", "");
      }
    });
    await call(frame, "stillInShadow", still);
    const states: Record<string, unknown> = {};
    for (const state of probe.states ?? []) {
      const forced = state.split("+");
      await this.session.devTools.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: forced });
      const not = await call(frame, "unmatched", forced);
      if (!Array.isArray(not) || not.length > 0) {
        throw new Error(
          `forced ${state}, the element is not in ${String(not)}: its styles there would be those at rest`,
        );
      }
      const under = await call(frame, "read", given(probe));
      if (!isObject(under)) {
        throw new Error("read gave no object");
      }
      states[state] = under["styles"];
      await this.session.devTools.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
    }
    await call(frame, "unstill", null);
    return states;
  }
}

// without the page's words: a reading says of which element a value was read, not what the page says
export function strip(head: string): string {
  return head.replace(/>[^<]*/g, ">").replace(/ (aria-label|alt|title|placeholder)="[^"]+("|$)/g, ' $1="…$2');
}

// the page loaded as its spec has it
async function open(window: Window, page: Page): Promise<Session> {
  await window.goto(page.url, { waitUntil: "load", timeout: 120_000 });
  if (page.colorScheme !== undefined) {
    await window.emulateMedia({ colorScheme: page.colorScheme });
    await window.reload({ waitUntil: "load" });
  }
  const devTools = await window.context().newCDPSession(window);
  const touch = page.touch ?? pageDefaults.touch;
  if (touch) {
    // (hover: none) matches on the touch screen the DevTools protocol emulates, which an emulated hover media feature
    // does not make in Chromium
    await devTools.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await window.reload({ waitUntil: "load" });
    if (await window.evaluate(() => matchMedia("(hover: hover)").matches)) {
      throw new Error("(hover: hover) matches on the emulated touch screen");
    }
  }
  await devTools.send("DOM.enable");
  await devTools.send("CSS.enable");
  return { window, devTools, touch };
}

export function widthsOf(page: Page): readonly number[] {
  const empty = [page, ...page.probes].find((one) => one.widths?.length === 0);
  if (empty !== undefined) {
    throw new Error(
      `${"name" in empty ? `probe ${empty.name}` : page.url}: widths: [] reads at no width: name the widths, or leave widths out for every width`,
    );
  }
  return page.widths ?? defaultWidths;
}

// Chrome takes no such argument: its own headless mode sets text unhinted without it, where the headless shell Playwright
// runs Chromium in sets each glyph a whole pixel wide
async function launchFor(page: Page): Promise<Browser> {
  return chromium.launch(page.browser === "chrome" ? { channel: "chrome" } : { args: [...chromiumArgs] });
}

export async function measure(
  browser: Browser,
  name: string,
  page: Page,
  // told each step before it is taken, so a run the page ends names where it was
  say: (step: string) => void = () => undefined,
): Promise<Measured> {
  const browserName = page.browser ?? pageDefaults.browser;
  const widths = widthsOf(page);
  const window = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    // the last page the window was given: a script of the page opened may load it again, or another, while it is waited for
    let status: number | undefined;
    window.on("response", (response) => {
      if (response.request().isNavigationRequest() && response.frame() === window.mainFrame()) {
        status = response.status();
      }
    });
    say(`loading ${page.url}`);
    const session = await open(window, page);
    const date = new Date().toISOString();
    await window.waitForTimeout(page.waitMs ?? pageDefaults.waitMs);
    // before its address is asked, so that no page comes between the two unseen
    const reading = new Reading(name, page, session, await documentIn(session));
    const answer = { status, url: window.url() };
    const wrong = wrongAnswer(
      name,
      {
        ...page,
        mend: (reached) =>
          `where that is the page meant, write ${endsAtText(reached)} in reference/apple.com/pages/${name}.ts`,
      },
      answer,
    );
    if (wrong !== undefined) {
      throw new Error(wrong);
    }
    const byWidth = new Map<number, Record<string, unknown>>();
    for (const width of widths) {
      const count = page.probes.filter((probe) => probe.widths?.includes(width) ?? true).length;
      const began = performance.now();
      say(`reading ${String(count)} probes at ${String(width)}px`);
      byWidth.set(width, await reading.atWidth(width));
      say(`read ${String(count)} probes at ${String(width)}px in ${((performance.now() - began) / 1000).toFixed(1)}s`);
    }
    return {
      raw: {
        url: page.url,
        finalUrl: place(answer.url),
        browser: `${browserName} ${browser.version()} on ${process.platform}`,
        date,
        widths: Object.fromEntries(
          [...byWidth].toSorted(([a], [b]) => a - b).map(([width, probes]) => [String(width), probes]),
        ),
      },
      nulls: reading.nulls,
      clicked: reading.clicked,
    };
  } finally {
    await window.close();
  }
}

// the click's own width is among them, as a probe reads a width before the ones after it click there
function widthsReadBeforeClick(page: Page, probe: string, clickedBy: string): number[] {
  const isReadAt = (name: string, width: number): boolean =>
    page.probes.find((one) => one.name === name)?.widths?.includes(width) ?? true;
  const widths = widthsOf(page);
  return widths
    .slice(0, widths.findIndex((width) => isReadAt(clickedBy, width)) + 1)
    .filter((width) => isReadAt(probe, width));
}

export function lines(
  name: string,
  page: Page,
  raw: Readonly<Record<string, unknown>>,
  nulls: readonly Null[],
  clicked: readonly ClickedByLaterProbe[],
): string[] {
  const widths = widthsOf(page).join(", ");
  return [
    ...nulls.map(({ width, probe, why }) => `NULL ${String(width)}px ${probe}: ${why}`),
    ...clicked.map(({ width, probe, by, where }) => {
      const before = widthsReadBeforeClick(page, probe, by);
      const left = [
        ...(page.probes.find((one) => one.name === probe)?.afterClickOf ?? []),
        ...clicked.filter((one) => one.probe === probe).map((one) => one.by),
      ];
      const named = [...new Set(left)].map((one) => JSON.stringify(one)).join(", ");
      return `CLICKED ${String(width)}px ${probe}: ${by} clicked ${where === "around" ? "what it reads, or what that is inside" : "something inside what it reads"}, at an earlier width: ${before.length === 0 ? "" : `read ${probe} with widths: [${before.join(", ")}], `}have ${by} click another like it, or say in ${probe} that it is read as the click left it, afterClickOf: [${named}]`;
    }),
    `${name}: ${String(page.probes.length)} probes at ${widths}px, ${String(nulls.length)} null; ${String(raw["browser"])}; ${String(raw["finalUrl"])}`,
  ];
}

// writes the page's record into the folder, or says why it writes none
export function save(name: string, page: Page, measured: Measured, reads: Reads, dir: string): Ended {
  const { raw, nulls, clicked } = measured;
  const all = lines(name, page, raw, nulls, clicked);
  const ended = (pass: boolean, what: string): Ended => ({
    pass,
    lines: [...all.slice(0, -1), `${name}: ${what}`, ...all.slice(-1)],
    reading: raw,
  });
  if (nulls.length > 0) {
    return ended(false, "a probe read null: nothing written");
  }
  if (clicked.length > 0) {
    return ended(false, "a probe read what a later one had clicked: nothing written");
  }
  const probes = reads.apple.get(ident(name));
  if (probes === undefined) {
    return ended(true, "no look table or sweep reads it: nothing written");
  }
  const path = join(dir, `${name}.ts`);
  writeRecord(path, pageRecord(readingOf(name, raw), probes, readBy(page)));
  return ended(true, `wrote ${path}`);
}

export function specOf(name: string): Page {
  const build = Object.hasOwn(specs, name) ? specs[name] : undefined;
  if (build === undefined) {
    throw new Error(`no page ${name}: one of ${Object.keys(specs).join(", ")}`);
  }
  return build();
}

export function commandOf(args: readonly string[]): { readonly name: string } {
  const [name, ...rest] = args;
  if (name === undefined || rest.length > 0) {
    throw noCommand(args, "usage: node reference/apple.com/probe.ts <page>, one page a run");
  }
  return { name };
}

async function main(args: readonly string[]): Promise<Ended> {
  const { name } = commandOf(args);
  const page = specOf(name);
  const refusal = imageRefusal(
    `apple.com: ${name}`,
    `node reference/apple.com/probe.ts ${name}`,
    inImage(page.browser === "chrome"),
    page.browser === "chrome",
  );
  if (refusal !== undefined) {
    throw new Error(refusal);
  }
  const browser = await launchFor(page);
  try {
    const measured = await measure(browser, name, page, (step) => {
      console.error(`apple.com: ${name}: ${step}`);
    });
    return save(name, page, measured, readsIn(root), recordsDir);
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  try {
    process.exit((await tell(await main(process.argv.slice(2)))) ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
