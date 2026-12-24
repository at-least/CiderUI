// Where an engine reports otherwise than it draws, the value is read as drawn, alike in every engine (each seen in
// Firefox 153, its pixels Chromium's):
// - an SVG shape's box is its geometry's, as Chromium and WebKit report it, where Firefox's getBoundingClientRect holds
//   its stroke (a 1px gridline 69.5px down for 70px; a rotated stroke's box larger still);
// - a content of attr(<name>) is the attribute's value as CSS writes a string, which Firefox draws and reports unresolved;
// - a user-select of auto is its nearest ancestor's not auto, inherited as Chromium and WebKit compute it, where Firefox
//   reports auto (and selects as they do).
// a type, not an interface: an interface is no Json (driver.ts), having no index signature
interface ReadArgs {
  readonly selector: string;
  readonly pseudo: string | null;
  readonly props: readonly string[];
}

// every function it calls is inside it: page.evaluate sends its source alone
export function readValues({ selector, pseudo, props }: ReadArgs): Record<string, string> {
  // an <svg> is a CSS box; Firefox refuses getBBox on a shape not drawn
  function shapeBox(
    el: Element,
  ): { left: number; top: number; width: number; height: number; right: number } | undefined {
    if (!(el instanceof SVGGraphicsElement) || el instanceof SVGSVGElement || el.getClientRects().length === 0) {
      return undefined;
    }
    const { x, y, width, height } = el.getBBox();
    const m = el.getScreenCTM();
    if (m === null) {
      return undefined;
    }
    const corners = [
      [x, y],
      [x + width, y],
      [x, y + height],
      [x + width, y + height],
    ].map(([cx = 0, cy = 0]) => [m.a * cx + m.c * cy + m.e, m.b * cx + m.d * cy + m.f] as const);
    const xs = corners.map(([cx]) => cx);
    const ys = corners.map(([, cy]) => cy);
    const [left, top, right] = [Math.min(...xs), Math.min(...ys), Math.max(...xs)];
    return { left, top, right, width: right - left, height: Math.max(...ys) - top };
  }

  function computed(cs: CSSStyleDeclaration, prop: string): string {
    if (CSS.supports(prop, "initial")) {
      return cs.getPropertyValue(prop);
    }
    if (CSS.supports(`-webkit-${prop}`, "initial")) {
      return cs.getPropertyValue(`-webkit-${prop}`);
    }
    throw new Error(`unknown property ${prop}`);
  }

  function inheritedSelect(from: Element | null): string {
    for (let el = from; el !== null; el = el.parentElement) {
      const value = computed(getComputedStyle(el), "user-select");
      if (value !== "auto") {
        return value;
      }
    }
    return "auto";
  }

  function cssString(text: string): string {
    const escaped = Array.from(text, (c) => {
      const code = c.charCodeAt(0);
      if (code < 0x20 || code === 0x7f) {
        return `\\${code.toString(16)} `;
      }
      return c === '"' || c === "\\" ? `\\${c}` : c;
    });
    return `"${escaped.join("")}"`;
  }

  const el = document.querySelector(selector);
  if (el === null) {
    throw new Error(`no element for ${selector}`);
  }
  const cs = getComputedStyle(el, pseudo);
  const box = shapeBox(el) ?? el.getBoundingClientRect();
  const parent = (): { left: number; top: number } => {
    if (el.parentElement === null) {
      throw new Error(`${selector} has no parent to place it in`);
    }
    return shapeBox(el.parentElement) ?? el.parentElement.getBoundingClientRect();
  };
  const boxes: Record<string, () => number> = {
    "box-height": () => box.height,
    "box-width": () => box.width,
    "box-top": () => box.top,
    "box-left": () => box.left,
    "box-right": () => box.right,
    "box-x": () => box.left - parent().left,
    "box-y": () => box.top - parent().top,
  };
  const hit = (): string =>
    [
      [0.1, 0.1],
      [0.9, 0.1],
      [0.1, 0.9],
      [0.9, 0.9],
      [0.5, 0.5],
    ]
      .map(([x = 0, y = 0]) => {
        const found = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y);
        return found === null ? "none" : [found.tagName.toLowerCase(), ...found.classList].join(".");
      })
      .join(" ");
  const read = (prop: string): string => {
    const length = boxes[prop];
    if (length !== undefined) {
      return `${String(length())}px`;
    }
    if (prop === "focused") {
      return String(document.activeElement === el);
    }
    if (prop === "hit") {
      return hit();
    }
    const value = computed(cs, prop);
    if (prop === "content") {
      const name = /^attr\(([-\w]+)\)$/.exec(value)?.[1];
      if (name === undefined) {
        return value;
      }
      const attribute = el.getAttribute(name);
      if (attribute === null) {
        throw new Error(`${selector} has no ${name} for its content's attr(${name})`);
      }
      return cssString(attribute);
    }
    if (prop === "user-select" && value === "auto") {
      return inheritedSelect(pseudo === null ? el.parentElement : el);
    }
    return value;
  };
  return Object.fromEntries(props.map((prop) => [prop, read(prop)]));
}

// a type, not an interface: an interface is no Json (driver.ts), having no index signature
interface ComputeArgs {
  readonly selector: string;
  readonly tokens: readonly { readonly prop: string; readonly value: string; readonly source: string }[];
}

// a custom element, which no part's `> div` rule selects, beside the target, so an em is the target's parent's
export function computeTokens({ selector, tokens }: ComputeArgs): string[] {
  const parent = document.querySelector(selector)?.parentElement ?? null;
  if (parent === null) {
    throw new Error(`no element with a parent for ${selector}`);
  }
  // a block for each token: Safari 27.2 read a block restyled in place at its first style (15px read 16px), WebKit on
  // Linux does not, so npm run safari is its test (console-table's "table phone")
  return tokens.map(({ prop, value, source }) => {
    // a style drops, unsaid, a value its property does not take, and reads as the property's initial one
    if (!CSS.supports(prop, value)) {
      throw new Error(`${selector}: ${prop} takes no ${value} (${source}): name a token of the property's kind`);
    }
    const probe = document.createElement("cui-tb-probe");
    probe.style.cssText = "display: block";
    probe.style.setProperty(prop, value);
    parent.append(probe);
    try {
      return getComputedStyle(probe).getPropertyValue(prop);
    } finally {
      probe.remove();
    }
  });
}
