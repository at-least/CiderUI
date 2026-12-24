// node reference/apple.com/probe.ts <page>: writes records/<page>.ts. Run in the image scripts/pw.ts names, so the
// record names its Chromium:
//
//	docker run --rm --ipc=host -v "$PWD:/src/ciderui" -w /src/ciderui <image> node reference/apple.com/probe.ts <page>
//
// A page with browser: "chrome" runs in reference/chrome.Dockerfile's image, by the commands its header names.

import { join } from "node:path";
import { type Browser, type CDPSession, chromium, type Frame, type Page as Window } from "@playwright/test";
import { chromiumArgs } from "../../browser/harness/page.ts";
import { root } from "../../browser/harness/parts.ts";
import { ident, isObject, readsIn, writeRecord } from "../records.ts";
import { pageRecord, readingOf, recordsDir } from "./apple.ts";
import { specs } from "./pages.ts";
import { defaultWidths, given, type Page, type Point, type Probe } from "./spec.ts";

const scrolledTo = `async (y) => {
  if (window.scrollY === y) return;
  window.scrollTo(0, y);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 900))));
}`;

const place = `async (probe) => {
  await (${scrolledTo})(probe.scroll ?? 0);
  if (probe.blur) document.activeElement?.blur();
  for (const step of probe.set ?? []) {
    const target = document.querySelector(step.selector);
    if (!target) return null;
    switch (step.kind) {
      case 'attr': target.setAttribute(step.name, step.value); break;
      case 'noAttr': target.removeAttribute(step.name); break;
      case 'value': target.value = step.value; break;
      case 'addClass': target.classList.add(step.value); break;
      default: throw new Error(\`unknown set kind: \${step.kind}\`);
    }
  }
  // what a blur or a set moves (the page's script checking a field, a
  // label's transition) settled before it is read
  if (probe.blur || probe.set) await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 900))));
  const roots = (root) => [root, ...[...root.querySelectorAll('*')].filter(e => e.shadowRoot).flatMap(e => roots(e.shadowRoot))];
  for (const root of roots(document)) {
    root.querySelectorAll('[data-cui-probe]').forEach(e => e.removeAttribute('data-cui-probe'));
    root.querySelectorAll('[data-cui-state]').forEach(e => e.removeAttribute('data-cui-state'));
  }
  let scope = document;
  let el;
  if (probe.inject) {
    const host = probe.into ? document.querySelector(probe.into) : document.body;
    if (!host) return null;
    const t = document.createElement('template');
    t.innerHTML = probe.inject.trim();
    const node = t.content.firstElementChild;
    node.setAttribute('data-cui-injected', '');
    host.append(node);
    scope = node;
    el = probe.select ? (node.matches(probe.select) ? node : node.querySelector(probe.select)) : node;
  } else {
    el = probe.select.split(' >>> ').reduce((root, part) => root && (root === document ? root : root.shadowRoot)?.querySelector(part), document);
  }
  if (!el) return null;
  const on = probe.stateOn ? scope.querySelector(probe.stateOn) ?? document.querySelector(probe.stateOn) : el;
  if (!on) return null;
  el.setAttribute('data-cui-probe', '');
  on.setAttribute('data-cui-state', '');
  // without the probe's tags, and without query strings (the store's carry
  // session ids)
  return el.outerHTML.replace(/ data-cui-[a-z]+=""/g, '').replace(/(href|src|srcset)="([^"?]*)\\?[^"]*"/g, '$1="$2?…"').slice(0, 240);
}`;

const watchAnimations = `(within) => {
  const seen = new Set();
  const t0 = performance.now();
  window.cuiAnimations = [];
  const name = (e) => \`\${e.tagName.toLowerCase()}\${e.id ? '#' + e.id : ''}\${[...e.classList].slice(0, 3).map(c => '.' + c).join('')}\`;
  const look = () => {
    for (const a of document.getAnimations()) {
      const target = a.effect?.target;
      if (seen.has(a) || !target?.closest?.(within)) continue;
      seen.add(a);
      const timing = a.effect.getTiming();
      const frames = a.effect.getKeyframes();
      const what = a.transitionProperty ?? a.animationName;
      const prop = Object.keys(frames[0] ?? {}).find(k => !['offset', 'computedOffset', 'easing', 'composite'].includes(k));
      window.cuiAnimations.push({
        kind: a.constructor.name, what, on: name(target), duration: timing.duration, delay: Math.round(timing.delay * 100) / 100, direction: timing.direction,
        // a transition's timing is its effect's, an animation's its keyframes'
        easing: a.transitionProperty ? timing.easing : frames[0]?.easing,
        from: prop ? frames[0][prop] : null, to: prop ? frames.at(-1)[prop] : null,
        seen: Math.round(performance.now() - t0),
      });
    }
  };
  window.cuiWatch = setInterval(look, 4);
}`;

// each page function below holds its own copy: a function sent to the page carries no closure
const walk = `(root, s) => root.querySelector(s) ?? [...root.querySelectorAll('*')].filter(e => e.shadowRoot).map(e => walk(e.shadowRoot, s)).find(Boolean) ?? null`;

const read = `(probe) => {
  const walk = ${walk};
  const el = walk(document, '[data-cui-probe]');
  const cs = getComputedStyle(el, probe.pseudo ?? null);
  const out = { styles: {} };
  for (const p of probe.props ?? []) out.styles[p] = cs.getPropertyValue(p);
  for (const v of probe.vars ?? []) out.styles[v] = cs.getPropertyValue(v).trim();
  for (const p of probe.image ?? []) {
    const m = cs.getPropertyValue(p).match(/^url\\("data:image\\/svg\\+xml;base64,([A-Za-z0-9+/=]+)"\\)$/);
    if (!m) throw new Error(\`\${probe.name}: \${p} is not a base64 SVG\`);
    const svg = new DOMParser().parseFromString(atob(m[1]), 'image/svg+xml').documentElement;
    const paint = (e, a) => e.closest(\`[\${a}]\`)?.getAttribute(a) ?? null;
    out.styles[p] = { viewBox: svg.getAttribute('viewBox'), shapes: [...svg.querySelectorAll('circle, ellipse, rect, path, polygon, polyline, line')].map(e => ({ shape: e.tagName, fill: paint(e, 'fill'), stroke: paint(e, 'stroke') })) };
  }
  if (probe.keyframes) {
    out.keyframes = {};
    for (const name of cs.animationName.split(',').map(n => n.trim()).filter(n => n !== 'none')) {
      let rule = null;
      for (const sheet of document.styleSheets) {
        // a stylesheet from another origin cannot be read: the rule, if it is
        // there, stays not found, and the run fails
        let rules;
        try { rules = sheet.cssRules; } catch { continue; }
        rule = [...rules].find(r => r.type === CSSRule.KEYFRAMES_RULE && r.name === name) ?? rule;
      }
      out.keyframes[name] = rule && [...rule.cssRules].map(k => ({ at: k.keyText, style: k.style.cssText }));
    }
  }
  if (probe.sections) {
    const [section, attribute, row] = probe.sections;
    out.sections = [...el.querySelectorAll(section)].map(s => [s.getAttribute(attribute), s.querySelectorAll(row).length]);
  }
  if (probe.matches) out.matches = Object.fromEntries(probe.matches.map(s => [s, el.matches(s)]));
  if (probe.box) {
    const r = el.getBoundingClientRect();
    out.box = { width: r.width, height: r.height, ...(probe.position ? { top: r.top, left: r.left } : {}) };
  }
  return out;
}`;

export const pageFunctions = { place, read } as const;

const animationsWatched = `() => { clearInterval(window.cuiWatch); return window.cuiAnimations; }`;

// what a click or a tap hits is marked on the element itself: one the page draws anew for it is not known again
function markClicked(element: Node, by: string): void {
  const before: unknown = Reflect.get(element, "cuiClicked");
  Reflect.set(element, "cuiClicked", [...(Array.isArray(before) ? before.map(String) : []), by]);
}

const elementAt = `(x, y) => {
  let hit = document.elementFromPoint(x, y);
  for (let inner; (inner = hit?.shadowRoot?.elementFromPoint(x, y)) && inner !== hit;) hit = inner;
  return hit;
}`;

// the probes whose click hit the element read, or one it is inside
const clickedBy = `() => {
  const walk = ${walk};
  const by = [];
  for (let e = walk(document, '[data-cui-probe]'); e; e = e.parentElement ?? e.getRootNode().host) by.push(...(e.cuiClicked ?? []));
  return by;
}`;

const removeInjected = `() => document.querySelectorAll('[data-cui-injected]').forEach(e => e.remove())`;

const settleFor = `(ms) => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms))))`;

const still = `*, *::before, *::after { transition: none !important; }`;

// a document's style does not reach into a shadow root: one too in each root around the element read and the one the state
// is forced on, as a color passes down from the outer to the inner
const stillInShadow = `(css) => {
  const walk = ${walk};
  const shadows = new Set();
  for (const tag of ['[data-cui-probe]', '[data-cui-state]']) {
    for (let root = walk(document, tag).getRootNode(); root !== document; root = root.host.getRootNode()) shadows.add(root);
  }
  for (const root of shadows) {
    const style = document.createElement('style');
    style.textContent = css;
    style.setAttribute('data-cui-still', '');
    root.append(style);
  }
}`;

// flushed before the still style goes, or the state's last change starts a transition a later probe reads in flight
const unstill = `() => {
  const walk = ${walk};
  void document.body.offsetHeight;
  for (let still; (still = walk(document, '[data-cui-still]'));) still.remove();
}`;

// stringified in the page so an object keeps its keys' order; sent as a call expression, as Playwright evaluates a
// function's text as its value, never calling it, and a page's policy may forbid eval
async function call(frame: Frame, fn: string, arg: unknown): Promise<unknown> {
  const text: unknown = await frame.evaluate(
    `(async () => { const v = await (${fn})(${JSON.stringify(arg ?? null)}); return v === undefined ? undefined : JSON.stringify(v); })()`,
  );
  return typeof text === "string" ? JSON.parse(text) : undefined;
}

interface Session {
  readonly window: Window;
  readonly devTools: CDPSession;
  readonly touch: boolean;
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
    throw new Error(`${probe.name}: ${actions.join(" and ")} on one probe: give it one action, and each its own probe`);
  }
  if (probe.hover !== undefined || probe.hoverAt !== undefined) {
    if (touch) {
      throw new Error(`${probe.name}: a hover on a touch spec`);
    }
    return {
      kind: "hover",
      ...(probe.hover === undefined ? {} : { target: probe.hover }),
      ...(probe.hoverAt === undefined ? {} : { at: probe.hoverAt }),
    };
  }
  if (probe.tap !== undefined) {
    if (!touch) {
      throw new Error(`${probe.name}: a tap on a spec that is not touch`);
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

export function keyframeNulls(entry: Readonly<Record<string, unknown>>): string[] {
  const keyframes = entry["keyframes"];
  return isObject(keyframes)
    ? Object.entries(keyframes)
        .filter(([, frames]) => frames === null)
        .map(([rule]) => rule)
    : [];
}

interface Null {
  readonly width: number;
  readonly probe: Probe;
  readonly keyframes?: string;
}

// a probe that read, at a width, what a probe after it had clicked at an earlier one
interface Clicked {
  readonly width: number;
  readonly probe: string;
  readonly by: string;
}

class Reading {
  private readonly taken = new Set<string>();
  readonly nulls: Null[] = [];
  readonly clicked: Clicked[] = [];

  private readonly page: Page;
  private readonly session: Session;

  constructor(page: Page, session: Session) {
    this.page = page;
    this.session = session;
  }

  private async settle(ms: number): Promise<unknown> {
    return call(this.session.window.mainFrame(), settleFor, ms);
  }

  async atWidth(width: number): Promise<Record<string, unknown>> {
    await this.session.window.setViewportSize({ width, height: 900 });
    await this.settle(this.page.settleMs ?? 800);
    const got: Record<string, unknown> = {};
    for (const probe of this.page.probes) {
      if (probe.widths !== undefined && !probe.widths.includes(width)) {
        continue;
      }
      const frame = frameOf(this.session, probe);
      got[probe.name] = await this.probe(frame, probe, width);
      // gone before the next probe's action, which it could take
      if (probe.inject !== undefined) {
        await call(frame, removeInjected, null);
      }
    }
    return got;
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
      await call(frame, watchAnimations, probe.animations);
    }
    await this.perform(frame, probe, action, width);
    const head = await call(frame, place, given(probe));
    if (head === null || head === undefined) {
      if (watched) {
        await call(frame, animationsWatched, null);
      }
      this.nulls.push({ width, probe });
      return null;
    }
    if (typeof head !== "string") {
      throw new Error(`${probe.name}: place gave no text`);
    }
    await this.tellClicked(frame, probe, width);
    return this.read(frame, probe, head, width, watched);
  }

  // a probe's own click, or an earlier probe's, is what it was written to read after
  private async tellClicked(frame: Frame, probe: Probe, width: number): Promise<void> {
    const hit = await call(frame, clickedBy, null);
    const { probes } = this.page;
    for (const { name } of probes.slice(probes.indexOf(probe) + 1)) {
      if (Array.isArray(hit) && hit.includes(name) && probe.afterClickOf !== name) {
        this.clicked.push({ width, probe: probe.name, by: name });
      }
    }
  }

  private async perform(frame: Frame, probe: Probe, action: Action, width: number): Promise<void> {
    const mouse = this.session.window.mouse;
    switch (action.kind) {
      case "hover": {
        // scrolled first, so what it hovers is in the window
        await call(frame, scrolledTo, probe.scroll ?? 0);
        let to: readonly [number, number];
        if (action.at !== undefined) {
          to = action.at(width);
        } else {
          const box = await frame
            .locator(action.target ?? "")
            .first()
            .boundingBox();
          if (box === null || box.width === 0 || box.height === 0) {
            throw new Error(`${probe.name}: ${action.target ?? ""} has no box to hover`);
          }
          to = [box.x + box.width / 2, box.y + box.height / 2];
        }
        // in steps, as a hand moves: apple.com's script opens a flyout on its own mouseover, 120ms on
        await mouse.move(to[0], to[1], { steps: 12 });
        await this.session.window.waitForTimeout(probe.hoveredMs ?? 1500);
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
          throw new Error(`${probe.name}: ${action.target} has no box to tap`);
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
        await this.session.window.waitForTimeout(probe.typedMs ?? 2500);
        return;
      case "click": {
        // a point: for a layer over the element that takes its click
        if (action.at !== undefined) {
          const [x, y] = action.at(width);
          const hit = await this.session.window.evaluateHandle<Element | null>(
            `(${elementAt})(${String(x)}, ${String(y)})`,
          );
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
    const values = await call(frame, read, given(probe));
    if (!isObject(values)) {
      throw new Error(`${probe.name}: read gave no object`);
    }
    let entry: Record<string, unknown> = { html: strip(head), ...values };
    for (const rule of keyframeNulls(entry)) {
      this.nulls.push({ width, probe, keyframes: rule });
    }
    if (watched) {
      entry = { ...entry, animations: await call(frame, animationsWatched, null) };
    }
    if (probe.states !== undefined && probe.states.length > 0) {
      entry = { ...entry, states: await this.forceStates(frame, probe) };
    }
    return entry;
  }

  private async forceStates(frame: Frame, probe: Probe): Promise<Record<string, unknown>> {
    const nodeId = await stateNode(this.session, frame);
    if (nodeId === undefined || nodeId === 0) {
      throw new Error(`${probe.name}: the DevTools session does not see the tagged element`);
    }
    // transitions off, animations left running: ended, a filled one read at its base's value and ran again once the
    // still style went (ribbon:ribbon.link)
    const tag = await frame.addStyleTag({ content: still });
    await tag.evaluate((e) => {
      if (e instanceof Element) {
        e.setAttribute("data-cui-still", "");
      }
    });
    await call(frame, stillInShadow, still);
    const states: Record<string, unknown> = {};
    for (const state of probe.states ?? []) {
      await this.session.devTools.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: state.split("+") });
      const under = await call(frame, read, given(probe));
      if (!isObject(under)) {
        throw new Error(`${probe.name}: read gave no object`);
      }
      states[state] = under["styles"];
      await this.session.devTools.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
    }
    await call(frame, unstill, null);
    return states;
  }
}

// without the page's words: a record says where a value was read, not what the page says
export function strip(head: string): string {
  return head.replace(/>[^<]*/g, ">").replace(/ (aria-label|alt|title|placeholder)="[^"]+("|$)/g, ' $1="…$2');
}

async function prepare(window: Window, page: Page): Promise<Session> {
  const reload = async (): Promise<void> => {
    await window.reload({ waitUntil: "load" });
  };
  if (page.colorScheme !== undefined) {
    await window.emulateMedia({ colorScheme: page.colorScheme });
    await reload();
  }
  const devTools = await window.context().newCDPSession(window);
  const touch = page.touch === true;
  if (touch) {
    // (hover: none) matches on the touch screen the DevTools protocol emulates, which an emulated hover media feature
    // does not make in Chromium
    await devTools.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await reload();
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
  page: Page,
  // told each step before it is taken, so a run the page ends names where it was
  say: (step: string) => void = () => undefined,
): Promise<{ raw: Record<string, unknown>; nulls: readonly Null[]; clicked: readonly Clicked[] }> {
  const browserName = page.browser ?? "chromium";
  const widths = widthsOf(page);
  const window = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    say(`loading ${page.url}`);
    await window.goto(page.url, { waitUntil: "load", timeout: 120_000 });
    const session = await prepare(window, page);
    const final = new URL(window.url());
    const date = new Date().toISOString();
    const reading = new Reading(page, session);
    if (page.waitMs !== undefined && page.waitMs > 0) {
      await window.waitForTimeout(page.waitMs);
    }
    const byWidth = new Map<number, Record<string, unknown>>();
    for (const width of widths) {
      say(`reading at ${String(width)}px`);
      byWidth.set(width, await reading.atWidth(width));
    }
    return {
      raw: {
        url: page.url,
        finalUrl: `${final.protocol}//${final.host}${final.pathname === "" ? "/" : final.pathname}`,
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

// the widths the first of two probes is read at before the second's click, which is at the first width that has it
function widthsBefore(page: Page, probe: string, by: string): number[] {
  const isReadAt = (name: string, width: number): boolean =>
    page.probes.find((one) => one.name === name)?.widths?.includes(width) ?? true;
  const widths = widthsOf(page);
  return widths
    .slice(0, widths.findIndex((width) => isReadAt(by, width)) + 1)
    .filter((width) => isReadAt(probe, width));
}

export function lines(
  name: string,
  page: Page,
  raw: Readonly<Record<string, unknown>>,
  nulls: readonly Null[],
  clicked: readonly Clicked[],
): string[] {
  const widths = widthsOf(page).join(", ");
  return [
    ...nulls.map(({ width, probe, keyframes }) =>
      keyframes === undefined
        ? `NULL ${String(width)}px ${probe.name}: ${probe.select ?? ""} ${probe.inject ?? ""} ${probe.into ?? ""} ${probe.stateOn ?? ""}`
        : `NULL ${String(width)}px ${probe.name}: @keyframes ${keyframes} not found`,
    ),
    ...clicked.map(({ width, probe, by }) => {
      const before = widthsBefore(page, probe, by);
      return `CLICKED ${String(width)}px ${probe}: ${by} clicked what it reads, or what that is inside, at an earlier width: ${before.length === 0 ? "" : `read ${probe} with widths: [${before.join(", ")}], `}have ${by} click another like it, or say in ${probe} that it is read as the click left it, afterClickOf: "${by}"`;
    }),
    `${name}: ${String(page.probes.length)} probes at ${widths}px, ${String(nulls.length)} null; ${String(raw["browser"])}; ${String(raw["finalUrl"])}`,
  ];
}

export function specOf(name: string | undefined): Page {
  const build = name !== undefined && Object.hasOwn(specs, name) ? specs[name] : undefined;
  if (build === undefined) {
    throw new Error(`${name === undefined ? "no page" : `no page ${name}`}: one of ${Object.keys(specs).join(", ")}`);
  }
  return build();
}

async function main(name: string | undefined): Promise<boolean> {
  const page = specOf(name);
  const browser = await launchFor(page);
  let measured: Awaited<ReturnType<typeof measure>>;
  try {
    measured = await measure(browser, page, (step) => {
      console.log(`apple.com: ${name ?? ""}: ${step}`);
    });
  } finally {
    await browser.close();
  }
  const { raw, nulls, clicked } = measured;
  const report = lines(name ?? "", page, raw, nulls, clicked);
  const probes = readsIn(root).apple.get(ident(name ?? ""));
  if (nulls.length > 0) {
    report.splice(-1, 0, `${name ?? ""}: a probe read null: nothing written`);
  } else if (clicked.length > 0) {
    report.splice(-1, 0, `${name ?? ""}: a probe read what a later one had clicked: nothing written`);
  } else if (probes === undefined) {
    report.splice(-1, 0, `${name ?? ""}: no look table or sweep reads it: nothing written`);
  } else {
    const path = join(recordsDir, `${name ?? ""}.ts`);
    writeRecord(path, pageRecord(readingOf(name ?? "", raw), probes));
    report.splice(-1, 0, `${name ?? ""}: wrote ${path}`);
  }
  console.log(report.join("\n"));
  return nulls.length === 0 && clicked.length === 0;
}

if (import.meta.main) {
  try {
    process.exit((await main(process.argv[2])) ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
