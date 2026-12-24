import { type LetOff, type LetOffList, letOffVerdict } from "../harness/letoff.ts";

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

interface ShortOutline extends LetOff {
  // the name of one of parts.ts's surfaces
  readonly surface: string;
}

const accentOnATint =
  "under 3:1 on a banner's tint (2.74:1 the warning's, 2.94:1 the success's): the accent is one color in both schemes, and no fitting of it is decided";

export const shortOnADarkCardsBanner: LetOffList<ShortOutline> = {
  place: "browser/rules/verdict.ts's shortOnADarkCardsBanner",
  said: ({ surface, target }) => `${target} on ${surface}`,
  entries: [
    {
      example: "console-banner/banner",
      surface: "card dark",
      target: "a.cui-console-link",
      reason: accentOnATint,
    },
    {
      example: "console-banner/banner",
      surface: "card dark",
      target: "a.cui-console-button[data-size=sm]",
      reason: accentOnATint,
    },
    {
      example: "console-banner/colors",
      surface: "card dark",
      target: "a.cui-console-link",
      reason: accentOnATint,
    },
  ],
};

export interface Painted {
  readonly ground: RGB;
  readonly outline: RGB;
  readonly fill: RGB;
}

export interface OutlineRead {
  // letoff.ts's exampleName
  readonly example: string;
  readonly surface: string;
  // passes.ts's passName
  readonly pass: string;
  readonly stop: string;
  readonly style: string;
  readonly lineWidth: string;
  readonly painted: Painted | undefined;
}

interface OutlineFault {
  readonly read: OutlineRead;
  // a line drawn, under focusContrast, which alone an entry lets off
  readonly isShort: boolean;
  readonly line: string;
}

const rgb = (color: RGB): string => `rgb(${color.join(", ")})`;

function outlineFaults(read: OutlineRead): OutlineFault[] {
  const focused = `${read.example} on ${read.surface} at ${read.pass}: ${read.stop} focused draws`;
  const p = read.painted;
  if (read.style === "none" || read.lineWidth === "0px" || p === undefined) {
    const line = `${focused} outline ${read.style} ${read.lineWidth}, want a line of some width`;
    return [{ read, isShort: false, line }];
  }
  const ratio = contrast(p.outline, p.ground);
  const faults: OutlineFault[] = [];
  if (ratio < focusContrast) {
    faults.push({
      read,
      isShort: true,
      line: `${focused} its outline ${rgb(p.outline)} on ${rgb(p.ground)}, ${ratio.toFixed(2)}:1, want at least ${String(focusContrast)}:1`,
    });
  }
  if (rgb(p.outline) === rgb(p.fill)) {
    const line = `${focused} its outline in its own fill, ${rgb(p.fill)}, want another color`;
    faults.push({ read, isShort: false, line });
  }
  return faults;
}

export function outlineVerdict(
  example: string,
  reads: readonly OutlineRead[],
  letOff: LetOffList<ShortOutline> = shortOnADarkCardsBanner,
): string[] {
  return letOffVerdict(
    example,
    reads.flatMap(outlineFaults),
    letOff,
    ({ surface, target }, { isShort, read }) => isShort && surface === read.surface && target === read.stop,
    ({ line }) => line,
  );
}
