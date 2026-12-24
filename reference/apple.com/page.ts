import type { Probe, SetStep } from "./spec.ts";

// which of a probe's selectors matched no element
export interface Missing {
  readonly missing: "select" | "into" | "set" | "stateOn";
  readonly selector: string;
}

type Style = string | { readonly viewBox: string | null; readonly shapes: readonly object[] };

interface InPage {
  readonly animationsWatched: () => unknown;
  readonly clickedBy: () => { readonly around: readonly string[]; readonly inside: readonly string[] };
  readonly elementAt: (point: readonly [number, number]) => Element | null;
  readonly place: (probe: Probe) => Promise<{ readonly head: string } | Missing>;
  readonly read: (probe: Probe) => Readonly<Record<string, unknown>>;
  readonly removeInjected: () => void;
  readonly scrolledTo: (y: number) => Promise<void>;
  readonly settle: (ms: number) => Promise<void>;
  readonly stillInShadow: (css: string) => void;
  readonly unmatched: (states: readonly string[]) => string[];
  readonly unstill: () => void;
  readonly watchAnimations: (within: string) => void;
}

// What apple.com's probe runs in the page. probe.ts sends this function's text before each call of one of the functions
// it gives, as a function sent to a page carries nothing of what is around it here: it names nothing of this file's.
export function inPage(): InPage {
  const settle = async (ms: number): Promise<void> =>
    new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(resolve, ms);
        });
      });
    });

  const scrolledTo = async (y: number): Promise<void> => {
    if (window.scrollY === y) {
      return;
    }
    window.scrollTo(0, y);
    await settle(900);
  };

  // the first in the document, else in a shadow root
  const walk = (root: Document | ShadowRoot, selector: string): Element | null => {
    const own = root.querySelector(selector);
    if (own) {
      return own;
    }
    for (const { shadowRoot } of root.querySelectorAll("*")) {
      const inside = shadowRoot && walk(shadowRoot, selector);
      if (inside) {
        return inside;
      }
    }
    return null;
  };

  const roots = (root: Document | ShadowRoot): (Document | ShadowRoot)[] => [
    root,
    ...[...root.querySelectorAll("*")].flatMap(({ shadowRoot }) => (shadowRoot ? roots(shadowRoot) : [])),
  ];

  // the element a probe reads or puts a state on, once place() has tagged it
  const tagged = (tag: string): Element => {
    const found = walk(document, `[${tag}]`);
    if (!found) {
      throw new Error(`no element of the page has ${tag}`);
    }
    return found;
  };

  const set = (target: Element, step: SetStep): void => {
    switch (step.kind) {
      case "attr":
        target.setAttribute(step.name, step.value);
        break;
      case "noAttr":
        target.removeAttribute(step.name);
        break;
      case "value":
        Reflect.set(target, "value", step.value);
        break;
      case "addClass":
        target.classList.add(step.value);
        break;
    }
  };

  // the markup of the element a probe reads, once it is tagged with the one its states are put on
  const place = async (probe: Probe): Promise<{ readonly head: string } | Missing> => {
    await scrolledTo(probe.scroll ?? 0);
    if (probe.blur === true) {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        active.blur();
      }
    }
    for (const step of probe.set ?? []) {
      const target = document.querySelector(step.selector);
      if (!target) {
        return { missing: "set", selector: step.selector };
      }
      set(target, step);
    }
    // what a blur or a set moves (the page's script checking a field, a label's transition) settled before it is read
    if (probe.blur === true || probe.set !== undefined) {
      await settle(900);
    }
    for (const root of roots(document)) {
      for (const tag of ["data-cui-probe", "data-cui-state"]) {
        for (const e of root.querySelectorAll(`[${tag}]`)) {
          e.removeAttribute(tag);
        }
      }
    }
    let scope: Document | Element = document;
    let el: Element | null | undefined;
    if (probe.inject !== undefined) {
      const host = probe.into === undefined ? document.body : document.querySelector(probe.into);
      if (!host) {
        return { missing: "into", selector: probe.into ?? "body" };
      }
      const template = document.createElement("template");
      template.innerHTML = probe.inject.trim();
      const node = template.content.firstElementChild;
      if (!node) {
        throw new Error("its inject is no element");
      }
      node.setAttribute("data-cui-injected", "");
      host.append(node);
      scope = node;
      el = probe.select === undefined || node.matches(probe.select) ? node : node.querySelector(probe.select);
    } else {
      const [first = "", ...inside] = (probe.select ?? "").split(" >>> ");
      el = document.querySelector(first);
      for (const part of inside) {
        el = el?.shadowRoot?.querySelector(part);
      }
    }
    if (!el) {
      return { missing: "select", selector: probe.select ?? "" };
    }
    const on =
      probe.stateOn === undefined ? el : (scope.querySelector(probe.stateOn) ?? document.querySelector(probe.stateOn));
    if (!on) {
      return { missing: "stateOn", selector: probe.stateOn ?? "" };
    }
    el.setAttribute("data-cui-probe", "");
    on.setAttribute("data-cui-state", "");
    // without the probe's tags, and without query strings (the store's carry session ids)
    const head = el.outerHTML
      .replace(/ data-cui-[a-z]+=""/g, "")
      .replace(/(href|src|srcset)="([^"?]*)\?[^"]*"/g, '$1="$2?…"')
      .slice(0, 240);
    return { head };
  };

  const picture = (property: string, value: string): Style => {
    const data = /^url\("data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)"\)$/.exec(value)?.[1];
    if (data === undefined) {
      throw new Error(`${property} is not a base64 SVG`);
    }
    const svg = new DOMParser().parseFromString(atob(data), "image/svg+xml").documentElement;
    const paint = (e: Element, attribute: string): string | null =>
      e.closest(`[${attribute}]`)?.getAttribute(attribute) ?? null;
    const shapes = [...svg.querySelectorAll("circle, ellipse, rect, path, polygon, polyline, line")];
    return {
      viewBox: svg.getAttribute("viewBox"),
      shapes: shapes.map((e) => ({ shape: e.tagName, fill: paint(e, "fill"), stroke: paint(e, "stroke") })),
    };
  };

  const keyframesNamed = (name: string): object[] | null => {
    let rule: CSSKeyframesRule | null = null;
    for (const sheet of document.styleSheets) {
      // a stylesheet from another origin cannot be read: the rule, if it is there, stays not found, and the run fails
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const one of rules) {
        if (one instanceof CSSKeyframesRule && one.name === name) {
          rule = one;
        }
      }
    }
    return (
      rule &&
      [...rule.cssRules]
        .filter((k) => k instanceof CSSKeyframeRule)
        .map((k) => ({ at: k.keyText, style: k.style.cssText }))
    );
  };

  const read = (probe: Probe): Readonly<Record<string, unknown>> => {
    const el = tagged("data-cui-probe");
    const cs = getComputedStyle(el, probe.pseudo ?? null);
    const styles: Record<string, Style> = {};
    const out: Record<string, unknown> = { styles };
    for (const p of probe.props ?? []) {
      styles[p] = cs.getPropertyValue(p);
    }
    for (const v of probe.vars ?? []) {
      styles[v] = cs.getPropertyValue(v).trim();
    }
    for (const p of probe.image ?? []) {
      styles[p] = picture(p, cs.getPropertyValue(p));
    }
    if (probe.keyframes === true) {
      const names = cs.animationName
        .split(",")
        .map((n) => n.trim())
        .filter((n) => n !== "none");
      out["keyframes"] = Object.fromEntries(names.map((name) => [name, keyframesNamed(name)]));
    }
    if (probe.sections) {
      const [section, attribute, row] = probe.sections;
      out["sections"] = [...el.querySelectorAll(section)].map((s) => [
        s.getAttribute(attribute),
        s.querySelectorAll(row).length,
      ]);
    }
    if (probe.matches) {
      out["matches"] = Object.fromEntries(probe.matches.map((s) => [s, el.matches(s)]));
    }
    if (probe.box === true) {
      const r = el.getBoundingClientRect();
      out["box"] = {
        width: r.width,
        height: r.height,
        ...(probe.position === true ? { top: r.top, left: r.left } : {}),
      };
    }
    return out;
  };

  const watchAnimations = (within: string): void => {
    const seen = new Set<Animation>();
    const start = performance.now();
    const found: object[] = [];
    const name = (e: Element): string => {
      const classes = [...e.classList].slice(0, 3).map((c) => `.${c}`);
      return `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ""}${classes.join("")}`;
    };
    const notValues = ["offset", "computedOffset", "easing", "composite"];
    const look = (): void => {
      for (const a of document.getAnimations()) {
        const effect = a.effect instanceof KeyframeEffect ? a.effect : null;
        const target = effect?.target;
        if (seen.has(a) || !effect || !target?.closest(within)) {
          continue;
        }
        seen.add(a);
        const timing = effect.getTiming();
        const frames = effect.getKeyframes();
        const transition = a instanceof CSSTransition ? a.transitionProperty : undefined;
        const prop = Object.keys(frames[0] ?? {}).find((k) => !notValues.includes(k));
        found.push({
          kind: a.constructor.name,
          what: transition ?? (a instanceof CSSAnimation ? a.animationName : undefined),
          on: name(target),
          duration: timing.duration,
          delay: Math.round((timing.delay ?? 0) * 100) / 100,
          direction: timing.direction,
          // a transition's timing is its effect's, an animation's its keyframes'
          easing: transition === undefined ? frames[0]?.easing : timing.easing,
          from: prop === undefined ? null : frames[0]?.[prop],
          to: prop === undefined ? null : frames.at(-1)?.[prop],
          seen: Math.round(performance.now() - start),
        });
      }
    };
    Reflect.set(window, "cuiAnimations", found);
    Reflect.set(window, "cuiTimer", window.setInterval(look, 4));
  };

  const animationsWatched = (): unknown => {
    clearInterval(Number(Reflect.get(window, "cuiTimer")));
    return Reflect.get(window, "cuiAnimations");
  };

  const elementAt = ([x, y]: readonly [number, number]): Element | null => {
    let hit = document.elementFromPoint(x, y);
    for (;;) {
      const inner = hit?.shadowRoot?.elementFromPoint(x, y);
      if (!inner || inner === hit) {
        return hit;
      }
      hit = inner;
    }
  };

  const hostOf = (e: Element): Element | null => {
    const root = e.getRootNode();
    return root instanceof ShadowRoot ? root.host : null;
  };

  // every element under it, those of the shadow roots under it too
  const allUnder = (root: Element | ShadowRoot): Element[] =>
    [...root.querySelectorAll("*")].flatMap((e) => [e, ...(e.shadowRoot ? allUnder(e.shadowRoot) : [])]);

  const clicksOn = (e: Element): string[] => {
    const names: unknown = Reflect.get(e, "cuiClicked");
    return Array.isArray(names) ? names.map(String) : [];
  };

  // the probes whose click hit the element read or one it is inside, and those whose click hit one inside it: what a
  // click opens there changes its height, or the state it is drawn in
  const clickedBy = (): { readonly around: readonly string[]; readonly inside: readonly string[] } => {
    const el = tagged("data-cui-probe");
    const around: string[] = [];
    for (let e: Element | null = el; e; e = e.parentElement ?? hostOf(e)) {
      around.push(...clicksOn(e));
    }
    const inside = [...allUnder(el), ...(el.shadowRoot ? allUnder(el.shadowRoot) : [])].flatMap(clicksOn);
    return { around, inside };
  };

  const removeInjected = (): void => {
    for (const e of document.querySelectorAll("[data-cui-injected]")) {
      e.remove();
    }
  };

  // a document's style does not reach into a shadow root: one too in each root around the element read and the one the
  // state is forced on, as a color passes down from the outer to the inner
  const stillInShadow = (css: string): void => {
    const shadows = new Set<ShadowRoot>();
    for (const tag of ["data-cui-probe", "data-cui-state"]) {
      let within = tagged(tag).getRootNode();
      while (within instanceof ShadowRoot) {
        shadows.add(within);
        within = within.host.getRootNode();
      }
    }
    for (const root of shadows) {
      const style = document.createElement("style");
      style.textContent = css;
      style.setAttribute("data-cui-still", "");
      root.append(style);
    }
  };

  // the states, of those forced, that the element they are forced on is not in
  const unmatched = (states: readonly string[]): string[] => {
    const on = tagged("data-cui-state");
    return states.filter((state) => !on.matches(`:${state}`));
  };

  // flushed before the still style goes, or the state's last change starts a transition a later probe reads in flight
  const unstill = (): void => {
    document.body.getBoundingClientRect();
    for (let still = walk(document, "[data-cui-still]"); still; still = walk(document, "[data-cui-still]")) {
      still.remove();
    }
  };

  return {
    animationsWatched,
    clickedBy,
    elementAt,
    place,
    read,
    removeInjected,
    scrolledTo,
    settle,
    stillInShadow,
    unmatched,
    unstill,
    watchAnimations,
  };
}
