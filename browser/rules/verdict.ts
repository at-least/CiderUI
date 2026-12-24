import type { Example } from "../harness/parts.ts";

export const outline = ["outline-style", "outline-color", "outline-width", "outline-offset"] as const;

export type Ring = Readonly<Record<(typeof outline)[number], string>>;

// rule 9's exception, read in its part's test: a site's text field draws its edge in the ring's place
export const noRing: readonly string[] = ["cui-text-field-input"];

// rule 9's moved rings: a control at an edge that clips draws the ring inside itself, its own width in
interface InsideRing {
  readonly selector: string;
  // the last width it is drawn inside at, none where it is at every one
  readonly upTo?: number;
}

export const ringInside: readonly InsideRing[] = [
  { selector: ".cui-console-sidebar-footer .cui-console-button" },
  { selector: ".cui-console-tabs > .cui-console-tab", upTo: 640 },
];

export function insideAt(width: number): string[] {
  return ringInside.filter(({ upTo }) => upTo === undefined || width <= upTo).map(({ selector }) => selector);
}

export interface TabStop {
  readonly own: readonly string[];
  readonly inside: string;
  readonly focused: Ring;
}

export function focusVerdict(stop: TabStop, ring: Ring): { off: string[]; used: string[] } {
  const used: string[] = [];
  const want: Ring = stop.inside === "" ? ring : { ...ring, "outline-offset": `-${ring["outline-width"]}` };
  if (stop.inside !== "") {
    used.push(stop.inside);
  }
  const off = outline
    .filter((prop) => stop.focused[prop] !== want[prop])
    .map((prop) => `${prop} ${stop.focused[prop]}`);
  const exempt = noRing.filter((name) => stop.own.includes(name));
  if (exempt.length === 0) {
    return { off, used };
  }
  return { off: [], used: off.length > 0 ? [...used, ...exempt] : used };
}

export function idleExceptions(used: ReadonlySet<string>): string[] {
  return [...noRing, ...ringInside.map(({ selector }) => selector)].filter((name) => !used.has(name));
}

export type RGB = readonly [number, number, number];

// WCAG 2's contrast ratio of two opaque sRGB colors, each channel 0 to 255
export function contrast(a: RGB, b: RGB): number {
  const luminance = (color: RGB): number =>
    [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const channel = (color[i] ?? 0) / 255;
      return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    }, 0);
  const [lighter = 0, darker = 0] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

// WCAG 2.2's 1.4.11 asks 3:1 of what shows a control's state against what is beside it
export const focusContrast = 3;

// the ring on a tinted banner on a dark card is under 3:1 (2.74:1 on the warning's tint, 2.94:1 on the success's): the
// accent is one color in both schemes, and no fitting of it is decided. Each entry fails once its ring stands 3:1, so
// the list holds only what is short.
export const shortOnADarkCardsBanner: readonly string[] = [
  "console-banner/banner on card dark: a.cui-console-link",
  "console-banner/banner on card dark: a.cui-console-button[data-size=sm]",
  "console-banner/colors on card dark: a.cui-console-link",
];

type Named = Pick<Example, "part" | "id">;

// two parts' examples may have one id (console-banner's colors and console-status's)
export function exampleOn(example: Named, surface: string): string {
  return `${example.part}/${example.id} on ${surface}`;
}

export function letOffExamples<E extends Named>(letOff: readonly string[], examples: readonly E[]): E[] {
  return examples.filter((example) => letOff.some((known) => known.startsWith(exampleOn(example, ""))));
}

export interface Painted {
  readonly ground: RGB;
  readonly outline: RGB;
  readonly fill: RGB;
}

export interface OutlineRead {
  // exampleOn's
  readonly example: string;
  // passes.ts's passName
  readonly pass: string;
  readonly stop: string;
  readonly style: string;
  readonly lineWidth: string;
  readonly painted: Painted | undefined;
}

const rgb = (color: RGB): string => `rgb(${color.join(", ")})`;

export function outlineVerdict(read: OutlineRead, letOff: readonly string[]): { failures: string[]; letOffAs: string } {
  const where = `${read.example} at ${read.pass}`;
  if (read.style === "none" || read.lineWidth === "0px" || read.painted === undefined) {
    return {
      failures: [
        `${where}: ${read.stop} focused draws outline ${read.style} ${read.lineWidth}, want a line of some width`,
      ],
      letOffAs: "",
    };
  }
  const p = read.painted;
  const ratio = contrast(p.outline, p.ground);
  const known = `${read.example}: ${read.stop}`;
  const failures: string[] = [];
  let letOffAs = "";
  if (ratio < focusContrast && letOff.includes(known)) {
    letOffAs = known;
  } else if (ratio < focusContrast) {
    failures.push(
      `${where}: ${read.stop} focused draws its outline ${rgb(p.outline)} on ${rgb(p.ground)}, ${ratio.toFixed(2)}:1, want at least ${String(focusContrast)}:1`,
    );
  }
  if (rgb(p.outline) === rgb(p.fill)) {
    failures.push(
      `${where}: ${read.stop} focused draws its outline in its own fill, ${rgb(p.fill)}, want another color`,
    );
  }
  return { failures, letOffAs };
}
