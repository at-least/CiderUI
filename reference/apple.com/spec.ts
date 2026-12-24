export type Point = (width: number) => readonly [number, number];

export function at(x: number, y: number): Point {
  return () => [x, y];
}

// put on with no event: the page's script hears nothing
export type SetStep =
  | { readonly kind: "attr"; readonly selector: string; readonly name: string; readonly value: string }
  | { readonly kind: "noAttr"; readonly selector: string; readonly name: string }
  | { readonly kind: "value" | "addClass"; readonly selector: string; readonly value: string };

export function attr(selector: string, name: string, value: string): SetStep {
  return { kind: "attr", selector, name, value };
}

export function noAttr(selector: string, name: string): SetStep {
  return { kind: "noAttr", selector, name };
}

export function setValue(selector: string, value: string): SetStep {
  return { kind: "value", selector, value };
}

export function addClass(selector: string, value: string): SetStep {
  return { kind: "addClass", selector, value };
}

// what the DevTools protocol forces on an element: it takes any other word too, and forces nothing
export type Forced = "hover" | "active" | "focus" | "focus-visible" | "focus-within";
export type State = Forced | "focus+focus-visible";
// what getComputedStyle reads of an element beside itself: any other word reads the element
export type Pseudo = "::before" | "::after" | "::placeholder" | "::marker";

interface ProbeFields {
  readonly name: string;
  readonly into?: string;
  readonly stateOn?: string;
  readonly frame?: string;
  readonly pseudo?: Pseudo;
  readonly props?: readonly string[];
  readonly vars?: readonly string[];
  // a base64 SVG's viewBox, shapes and paint, never the picture: apple.com's asset
  readonly image?: readonly string[];
  readonly keyframes?: boolean;
  readonly sections?: readonly [section: string, attribute: string, row: string];
  readonly matches?: readonly string[];
  readonly box?: boolean;
  readonly position?: boolean;
  readonly states?: readonly State[];
  readonly scroll?: number;
  readonly blur?: boolean;
  readonly set?: readonly SetStep[];
  readonly hover?: string;
  readonly hoverAt?: Point;
  readonly hoveredMs?: number;
  readonly pointer?: Point;
  readonly tap?: string;
  readonly type?: readonly string[];
  readonly typedMs?: number;
  // what it opens stays so for later probes and widths: such probes go last, or in a spec of their own
  readonly click?: string;
  readonly clickAt?: Point;
  readonly afterClickMs?: number;
  // the probes after this one whose click at an earlier width hit what this one reads, or what is in or around it: read
  // as those clicks left it, which the probe refuses where it is not said
  readonly afterClickOf?: readonly string[];
  readonly animations?: string;
  readonly widths?: readonly number[];
}

interface OnThePage {
  // " >>> " steps into a shadow root
  readonly select: string;
}

interface Added {
  // for a class the page defines but may not use
  readonly inject: string;
}

// an element of the page's, or one the probe adds, or an element inside that
export type Probe = ProbeFields & ((OnThePage & Partial<Added>) | (Added & Partial<OnThePage>));

export interface Page {
  readonly url: string;
  // the whole address, without its query, that the site sends url to on purpose: at any other the page is refused
  readonly endsAt?: RegExp;
  // chrome plays what needs Widevine, which Playwright's Chromium cannot
  readonly browser?: "chromium" | "chrome";
  readonly colorScheme?: "dark" | "light";
  readonly touch?: boolean;
  readonly widths?: readonly number[];
  readonly waitMs?: number;
  // after each resize
  readonly settleMs?: number;
  readonly probes: readonly Probe[];
}

// what a page or a probe that does not say is read by: a record's digest is the same whether a spec writes one out or not
export const pageDefaults = { browser: "chromium", touch: false, waitMs: 0, settleMs: 800 } as const;
export const probeDefaults = { scroll: 0, hoveredMs: 1500, typedMs: 2500 } as const;

// one inside each of apple.com's width bands
export const defaultWidths: readonly number[] = [1600, 1200, 900, 390];

// each side of the width the global nav changes its layout at: its flyouts under the bar, its menu a sheet
export const navWideWidths: readonly number[] = [1600, 1200, 900, 834];
export const navPhoneWidths: readonly number[] = [833, 390];

export function given(probe: Probe): Record<string, unknown> {
  const fields = [
    "name",
    "select",
    "inject",
    "into",
    "stateOn",
    "pseudo",
    "props",
    "vars",
    "image",
    "keyframes",
    "sections",
    "matches",
    "box",
    "position",
    "scroll",
    "blur",
    "set",
  ] as const;
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const value = probe[field];
    const unset =
      value === undefined ||
      value === false ||
      value === 0 ||
      value === "" ||
      (Array.isArray(value) && value.length === 0);
    if (!unset) {
      out[field] = value;
    }
  }
  return out;
}

// a probe that clicks is named with the ones after it, which read what the click opened
export function touched(page: Page, names: readonly string[], states: readonly State[]): Page {
  if (states.length === 0) {
    throw new Error(`touched(${page.url}): empty states`);
  }
  const probes = page.probes
    .filter((probe) => names.includes(probe.name))
    .map((probe) =>
      probe.states === undefined || probe.states.length === 0
        ? probe
        : { ...probe, states: probe.states.filter((state) => states.includes(state)) },
    );
  const missing = names.filter((name) => !probes.some((probe) => probe.name === name));
  if (missing.length > 0) {
    throw new Error(`no probe ${missing.join(" ")} in ${page.url}'s spec`);
  }
  return { ...page, touch: true, probes };
}

export function pick(probes: readonly Probe[], ...names: string[]): Probe[] {
  const out = probes.filter((probe) => names.includes(probe.name));
  const missing = names.filter((name) => !out.some((probe) => probe.name === name));
  if (missing.length > 0) {
    throw new Error(`pick: no probe ${missing.join(" ")}`);
  }
  return out;
}

export const typeProps: readonly string[] = [
  "font-family",
  "font-size",
  "line-height",
  "font-weight",
  "letter-spacing",
  "color",
];
export const boxProps: readonly string[] = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-bottom",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
  "border-top-left-radius",
  "background-color",
  "box-shadow",
  "min-width",
  "min-height",
  "max-width",
];
export const spaceProps: readonly string[] = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
];
export const motionProps: readonly string[] = [
  "transition-property",
  "transition-duration",
  "transition-timing-function",
];
export const blurProps: readonly string[] = ["backdrop-filter"];
export const linkProps: readonly string[] = ["text-decoration-line", "text-decoration-color", "text-underline-offset"];
export const focusProps: readonly string[] = ["outline-style", "outline-color", "outline-width", "outline-offset"];
export const pageProps: readonly string[] = [
  ...typeProps,
  "background-color",
  "-webkit-font-smoothing",
  "font-synthesis",
  "text-rendering",
];
export const textProps: readonly string[] = [
  "display",
  "text-align",
  "white-space",
  "text-decoration-line",
  "cursor",
  "vertical-align",
  "opacity",
];
export const flexProps: readonly string[] = [
  "display",
  "flex-direction",
  "flex-wrap",
  "align-items",
  "justify-content",
  "row-gap",
  "column-gap",
];
export const animationProps: readonly string[] = [
  "animation-name",
  "animation-duration",
  "animation-delay",
  "animation-timing-function",
  "animation-fill-mode",
  "animation-iteration-count",
];
