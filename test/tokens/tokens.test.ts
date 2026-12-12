// The token contract as tokens.css writes it, held to its sources: each site color apple.com's (or its fitted value and
// why), each console color App Store Connect's light and the dark decision 18 derives from it (or its fitted value),
// the contrast each pair is drawn at, the tracking table's sizes, the slots, and what no stylesheet may write. Text and
// records alone: no browser.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { bag } from "../../reference/apple.com/records/bag.ts";
import { buy } from "../../reference/apple.com/records/buy.ts";
import { giftcard } from "../../reference/apple.com/records/giftcard.ts";
import { home } from "../../reference/apple.com/records/home.ts";
import { newsroom } from "../../reference/apple.com/records/newsroom.ts";
import { overlay } from "../../reference/apple.com/records/overlay.ts";
import { product } from "../../reference/apple.com/records/product.ts";
import { retailDark } from "../../reference/apple.com/records/retail-dark.ts";
import { retail } from "../../reference/apple.com/records/retail.ts";
import { store } from "../../reference/apple.com/records/store.ts";
import { tokens as toolkitRecord } from "../../reference/asc/records/tokens.ts";
import { tracking } from "../../reference/tracking/table.ts";
import { root } from "../harness/parts.ts";
import type { Wanted, Width } from "../harness/want.ts";
import { record } from "../harness/want.ts";

// a side of a color: apple.com's value of a probe at a width, or the kit's fitted value and why
type Side = { readonly wanted: Wanted; readonly width: Width } | { readonly fitted: string; readonly why: string };

const at = (wanted: Wanted, width: Width = 1200): Side => ({ wanted, width });

const fitted = (value: string, why: string): Side => ({ fitted: value, why });

const bg = ["background-color"];
const color = ["color"];
const borderTop = ["border-top-color"];
const hover = { state: "hover" };
const active = { state: "active" };

// the site set's colors, in tokens.css's order, each side's source
const contract: readonly { readonly name: string; readonly light: Side; readonly dark: Side }[] = [
  { name: "--cui-c-bg", light: at(record(home, "page.body", bg)), dark: at(record(product, "page.body", bg)) },
  { name: "--cui-c-bg-alt", light: at(record(home, "hero.tile", bg)), dark: at(record(product, "section.dark", bg)) },
  {
    name: "--cui-c-text",
    light: at(record(home, "page.body", color)),
    dark: at(record(home, "tile.dark-headline", color)),
  },
  {
    name: "--cui-c-text-2",
    light: at(record(product, "stat.caption", color)),
    dark: fitted("#86868b", "apple.com's dark #6e6e73 is below 4.5:1"),
  },
  {
    name: "--cui-c-text-3",
    light: at(record(buy, "option", borderTop)),
    dark: at(record(product, "localnav.explore", ["box-shadow"])),
  },
  {
    name: "--cui-c-border",
    light: at(record(buy, "option", borderTop)),
    dark: at(record(product, "localnav.explore", ["box-shadow"])),
  },
  {
    name: "--cui-c-accent",
    light: at(record(home, "button", bg)),
    dark: at(record(home, "tile.dark-button", bg)),
  },
  {
    name: "--cui-c-accent-hover",
    light: at(record(home, "button", bg, hover)),
    dark: at(record(home, "tile.dark-button", bg, hover)),
  },
  {
    name: "--cui-c-accent-active",
    light: at(record(home, "button", bg, active)),
    dark: at(record(home, "tile.dark-button", bg, active)),
  },
  {
    name: "--cui-c-on-accent",
    light: at(record(home, "button", color)),
    dark: at(record(home, "tile.dark-button", color)),
  },
  {
    name: "--cui-c-link",
    light: at(record(home, "button.secondary", color)),
    dark: at(record(home, "tile.dark-button-secondary", color)),
  },
  {
    name: "--cui-c-neutral",
    light: at(record(store, "button.neutral", bg)),
    dark: at(record(home, "gallery.button-neutral", bg)),
  },
  {
    name: "--cui-c-neutral-hover",
    light: at(record(store, "button.neutral", bg, hover)),
    dark: at(record(home, "gallery.button-neutral", bg, hover)),
  },
  {
    name: "--cui-c-neutral-active",
    light: at(record(store, "button.neutral", bg, active)),
    dark: at(record(home, "gallery.button-neutral", bg, active)),
  },
  {
    name: "--cui-c-on-neutral",
    light: at(record(store, "button.neutral", color)),
    dark: at(record(home, "gallery.button-neutral", color)),
  },
  { name: "--cui-c-bar", light: at(record(home, "nav", bg)), dark: at(record(newsroom, "nav", bg)) },
  { name: "--cui-c-on-bar", light: at(record(home, "nav.link", color)), dark: at(record(newsroom, "nav.link", color)) },
  {
    name: "--cui-c-on-bar-hover",
    light: at(record(home, "nav.link", color, hover)),
    dark: at(record(newsroom, "nav.link", color, hover)),
  },
  {
    name: "--cui-c-menu",
    light: at(record(home, "menu.content", bg), 390),
    dark: at(record(newsroom, "menu.content", bg), 390),
  },
  {
    name: "--cui-c-on-menu",
    light: at(record(home, "menu.link", color), 390),
    dark: at(record(newsroom, "menu.link", color), 390),
  },
  {
    name: "--cui-c-field",
    light: at(record(retail, "field.input", bg)),
    dark: at(record(retailDark, "field.input", bg)),
  },
  {
    name: "--cui-c-field-error",
    light: at(record(giftcard, "error", bg)),
    dark: at(record(retailDark, "field.error", bg)),
  },
  {
    name: "--cui-c-field-disabled",
    light: at(record(giftcard, "field.disabled", bg), 1600),
    dark: at(record(retailDark, "field.disabled", bg)),
  },
  // one source for both sides: a field is light on any page
  {
    name: "--cui-c-field-prefix",
    light: at(record(giftcard, "prefix.currency", bg), 1600),
    dark: at(record(giftcard, "prefix.currency", bg), 1600),
  },
  {
    name: "--cui-c-border-disabled",
    light: at(record(giftcard, "field.disabled", borderTop), 1600),
    dark: at(record(retailDark, "field.disabled", borderTop)),
  },
  {
    name: "--cui-c-error",
    light: at(record(giftcard, "error.message", color)),
    dark: fitted("#ff453a", "apple.com's #e30000 is below 4.5:1 on black"),
  },
  {
    name: "--cui-c-divider",
    light: at(record(bag, "accordion.item", borderTop)),
    dark: at(record(product, "divider", borderTop)),
  },
  { name: "--cui-c-on-footer", light: at(record(home, "footer", color)), dark: at(record(product, "footer", color)) },
  {
    name: "--cui-c-on-footer-link",
    light: at(record(home, "footer.link", color)),
    dark: at(record(product, "footer.link", color)),
  },
  {
    name: "--cui-c-on-footer-title",
    light: at(record(home, "footer.title", color)),
    dark: at(record(product, "footer.title", color)),
  },
  {
    name: "--cui-c-footer-separator",
    light: at(record(home, "footer.section-rule", bg), 390),
    dark: at(record(home, "footer.section-rule", bg), 390),
  },
  // one value on both sides, read at a wide window and a phone's
  { name: "--cui-c-scrim", light: at(record(overlay, "overlay", bg)), dark: at(record(overlay, "overlay", bg), 390) },
];

// a console color whose source is no color role of the same name
const sources: Readonly<Record<string, keyof typeof toolkitRecord.tokens>> = {
  "--cui-c-console-brand-fill-hover":
    "component-Button-variant-colorRole-brand-effect-hover-variant-filled-backgroundColor",
  "--cui-c-console-brand-fill-press":
    "component-Button-variant-colorRole-brand-effect-press-variant-filled-backgroundColor",
  "--cui-c-console-brand-label-hover": "component-Button-variant-colorRole-brand-effect-hover-variant-gray-color",
  "--cui-c-console-brand-label-press": "component-Button-variant-colorRole-brand-effect-press-variant-plain-color",
  "--cui-c-console-on-accent-press": "component-Button-variant-colorRole-brand-effect-press-variant-filled-color",
  "--cui-c-console-gray-fill-hover":
    "component-Button-variant-colorRole-neutral-effect-hover-variant-gray-backgroundColor",
  "--cui-c-console-gray-fill-press":
    "component-Button-variant-colorRole-neutral-effect-press-variant-gray-backgroundColor",
  "--cui-c-console-neutral-label-hover": "component-Button-variant-colorRole-neutral-effect-hover-variant-gray-color",
  "--cui-c-console-error-fill-hover":
    "component-Button-variant-colorRole-error-effect-hover-variant-filled-backgroundColor",
  "--cui-c-console-error-fill-press":
    "component-Button-variant-colorRole-error-effect-press-variant-filled-backgroundColor",
  "--cui-c-console-error-label-hover": "component-Button-variant-colorRole-error-effect-hover-variant-gray-color",
  "--cui-c-console-error-label-press": "component-Button-variant-colorRole-error-effect-press-variant-gray-color",
  "--cui-c-console-card": "color-v2-bgPlaceholder",
  "--cui-c-console-field-border":
    "component-TextInput-variant-colorRole-neutral-focus-off-variant-stroked-border-color",
  "--cui-c-console-brand-label-on-tint": "component-Link-variant-colorRole-brand-effect-default-variant-inline-color",
  "--cui-c-console-dialog-stroke": "component-Modal-variant-variant-modal-stroke",
};

// the prefixes of the tokens a source is read among, every color role and the palette's steps, each ramp walked: these
// literals are what reference/records.ts records them by (a literal ending in "-"), so a name built at run time is recorded
const rolePrefix = "color-role-";
const palettePrefix = "color-palette-";

// a console color fitted off the toolkit's, a side "" where that side is the toolkit's
const fittedConsole: readonly {
  readonly name: string;
  readonly light: string;
  readonly dark: string;
  readonly why: string;
}[] = [
  {
    name: "--cui-c-console-neutral-label-secondary",
    light: "oklch(35.9% 0.012 285.8 / 0.76)",
    dark: "oklch(87.9% 0.015 286.1 / 0.63)",
    why: "the toolkit's 0.60 is 3.4:1 on white, 0.74 4.4:1 on a chip over a card; its dark 0.60 short of 4.5:1 on a success or warning banner's tint over a card (crashcart's demo has one)",
  },
  {
    name: "--cui-c-console-brand-accent-primary",
    light: "",
    dark: "oklch(51.2% 0.203 260.5)",
    why: "white on the derived blue-600 is 2.7:1",
  },
  {
    name: "--cui-c-console-brand-fill-hover",
    light: "oklch(49.7% 0.209 260.5)",
    dark: "oklch(43.6% 0.171 260.6)",
    why: "white on the toolkit's lighter blue is 3.9:1",
  },
  {
    name: "--cui-c-console-brand-fill-press",
    light: "",
    dark: "oklch(43.6% 0.171 260.6)",
    why: "white on the derived blue-600 is 2.7:1",
  },
  {
    name: "--cui-c-console-brand-label-hover",
    light: "oklch(49.7% 0.209 260.5)",
    dark: "oklch(68.3% 0.167 256.6)",
    why: "the toolkit's lighter blue is 3.5:1 on white, its derived dark 3.5:1 on black",
  },
  {
    name: "--cui-c-console-error-accent-primary",
    light: "oklch(49.5% 0.190 31.5)",
    dark: "oklch(50.0% 0.186 31.4)",
    why: "white on the toolkit's red is 3.3:1",
  },
  {
    name: "--cui-c-console-field-border",
    light: "oklch(35.9% 0.012 285.8 / 0.58)",
    dark: "oklch(87.9% 0.015 286.1 / 0.42)",
    why: "a field's edge, at the toolkit's 0.18, is 1.4:1 on white; a control's edge is held to 3:1",
  },
  {
    name: "--cui-c-console-brand-label-on-tint",
    light: "oklch(49.7% 0.209 260.5)",
    dark: "oklch(75.6% 0.120 260.5)",
    why: "a link in a banner's sentence: the toolkit's blue 3.9:1 on the info tint over a card, its derived dark blue-600 4.47:1 on the warning tint over a card (crashcart's unsymbolicated notice)",
  },
  {
    name: "--cui-c-console-info-label-primary",
    light: "oklch(49.7% 0.209 260.5)",
    dark: "oklch(68.3% 0.167 256.6)",
    why: "the toolkit's info blue is 4.0:1 on white; its derived dark blue-500 short of 4.5:1 on its tint over a card",
  },
  {
    name: "--cui-c-console-success-label-primary",
    light: "oklch(38.5% 0.094 150.1)",
    dark: "",
    why: "the toolkit's green is 2.2:1 on white, green-800 short of 4.5:1 on the gray fill over a card",
  },
  {
    name: "--cui-c-console-warning-label-primary",
    light: "oklch(48.6% 0.112 61.8)",
    dark: "",
    why: "the toolkit's yellow is 1.6:1 on white",
  },
  {
    name: "--cui-c-console-error-label-primary",
    light: "oklch(49.5% 0.190 31.5)",
    dark: "oklch(70.6% 0.184 29.4)",
    why: "the toolkit's red is 3.6:1 on white, red-600 4.2:1 on a gray button; its derived dark red-500 short of 4.5:1 on its tint and a gray button over a card (crashcart: 4.09:1, 3.92:1)",
  },
  {
    name: "--cui-c-console-error-fill-hover",
    light: "oklch(37.8% 0.147 29.3)",
    dark: "oklch(40.9% 0.152 29.5)",
    why: "white on the toolkit's lighter red is 3.0:1",
  },
  {
    name: "--cui-c-console-error-fill-press",
    light: "oklch(37.8% 0.147 29.3)",
    dark: "oklch(40.9% 0.152 29.5)",
    why: "white on the toolkit's red is 3.5:1",
  },
  {
    name: "--cui-c-console-error-label-hover",
    light: "oklch(49.5% 0.190 31.5)",
    dark: "oklch(70.6% 0.184 29.4)",
    why: "the toolkit's lighter red is 2.9:1 on white, its derived dark 4.3:1 on a gray button",
  },
  {
    name: "--cui-c-console-error-label-press",
    light: "oklch(49.5% 0.190 31.5)",
    dark: "oklch(70.6% 0.184 29.4)",
    why: "the toolkit's red is 3.8:1 on white; its derived dark red-500 short of 4.5:1 on a gray button over a card",
  },
];

// every named color CSS has; not transparent, currentColor or inherit, which are no color of a stylesheet's own
const named =
  /\b(aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen)\b/i;

const oklchColor = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/;
const comment = /\/\*[\s\S]*?\*\//g;

// CSS Color 4's matrices (OKLab to linear sRGB)
function oklchToSRGB(l: number, c: number, h: number): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lmsL = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const lmsM = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const lmsS = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * lmsL - 3.3077115913 * lmsM + 0.2309699292 * lmsS,
    -1.2684380046 * lmsL + 2.6097574011 * lmsM - 0.3413193965 * lmsS,
    -0.0041960863 * lmsL - 0.7034186147 * lmsM + 1.707614701 * lmsS,
  ];
  const [r = 0, g = 0, bl = 0] = linear.map((channel) => {
    const v = Math.min(1, Math.max(0, channel));
    return v <= 0.0031308 ? 12.92 * v * 255 : (1.055 * v ** (1 / 2.4) - 0.055) * 255;
  });
  return [r, g, bl];
}

interface Sheet {
  readonly path: string;
  // the file with its comments removed
  readonly text: string;
}

interface KitCSS {
  // tokens.css with its comments removed
  readonly tokens: string;
  // :root's first block, in its order
  readonly vars: ReadonlyMap<string, string>;
  // what tokens.css's later blocks (a language's, a setting's) redeclare
  readonly overrides: readonly string[];
  // every other stylesheet written by hand: the root's, Zola's and each part's
  readonly sheets: readonly Sheet[];
  // the sheets' text one after another
  readonly read: string;
}

function file(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

const declaration = /^\s*(--cui-[a-z0-9-]+):\s*([^;]+);/gm;

function readKitCSS(): KitCSS {
  const paths = [
    ...globSync("*.css", { cwd: root })
      .filter((path) => path !== "tokens.css")
      .toSorted(),
    ...globSync("zola/css/*.css", { cwd: root }).toSorted(),
    ...globSync("components/**/*.css", { cwd: root }).toSorted(),
  ];
  const sheets = paths.map((path) => ({ path, text: file(path).replaceAll(comment, "") }));
  const tokens = file("tokens.css").replaceAll(comment, "");
  // the first block alone, :root's: a language's block overrides that table
  const end = tokens.indexOf("\n}\n");
  assert.ok(end >= 0, "tokens.css has no first block that closes");
  const vars = new Map<string, string>();
  for (const [, name = "", value = ""] of tokens.slice(0, end).matchAll(declaration)) {
    vars.set(name, value.trim());
  }
  return {
    tokens,
    vars,
    overrides: [...tokens.slice(end).matchAll(declaration)].map(([, name = ""]) => name),
    sheets,
    read: sheets.map((sheet) => sheet.text).join("\n"),
  };
}

const css = readKitCSS();

function value(name: string): string {
  const declared = css.vars.get(name);
  assert.ok(declared !== undefined, `tokens.css declares no ${name}`);
  return declared;
}

const namesWith = (prefix: string): string[] => [...css.vars.keys()].filter((name) => name.startsWith(prefix));

const light = 0;
const dark = 1;
const bothSides = [light, dark] as const;
const sideNames = ["light", "dark"] as const;

// a token's two sides: light-dark()'s, or one value on both
function sides(name: string): [string, string] {
  const declared = value(name);
  if (!declared.startsWith("light-dark(")) {
    return [declared, declared];
  }
  const inner = declared.slice("light-dark(".length, -1);
  let depth = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const char = inner[i];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    } else if (char === "," && depth === 0) {
      return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
    }
  }
  throw new Error(`${name}: no two sides in ${declared}`);
}

function channels(color: string): [number, number, number, number] {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex !== null) {
    const packed = Number.parseInt(hex[1] ?? "", 16);
    return [packed >> 16, (packed >> 8) & 255, packed & 255, 1];
  }
  const oklch = oklchColor.exec(color);
  if (oklch !== null) {
    const [r, g, b] = oklchToSRGB(Number(oklch[1]) / 100, Number(oklch[2]), Number(oklch[3]));
    return [r, g, b, oklch[4] === undefined ? 1 : Number(oklch[4])];
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(color);
  if (rgb === null) {
    throw new Error(`not a #rrggbb, rgb(r g b / a) or oklch(l% c h / a) color: ${color}`);
  }
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4])];
}

// a color as getComputedStyle prints it
function computedRGB(color: string): string {
  const [r, g, b, a] = channels(color);
  return a === 1
    ? `rgb(${String(r)}, ${String(g)}, ${String(b)})`
    : `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${String(a)})`;
}

// what a reading wants, and where from
function recorded(side: { readonly wanted: Wanted; readonly width: Width }): { value: string; source: string } {
  const [want] = side.wanted.at(side.width).values();
  assert.ok(want !== undefined, "a record() of no property");
  return want;
}

// what one test held and what it found off: every check counted, so a test reading nothing fails
class Checks {
  held = 0;
  readonly off: string[] = [];

  equal(what: string, got: string, want: string): void {
    this.hold(got === want, `${what}: ${got} (want ${want})`);
  }

  hold(ok: boolean, failure: string): void {
    this.held += 1;
    if (!ok) {
      this.off.push(failure);
    }
  }

  done(): void {
    assert.ok(this.held > 0, "no check was made");
    assert.deepEqual(this.off, []);
  }
}

test("the site set's colors are the contract's, in its order", () => {
  const colors = namesWith("--cui-c-").filter((name) => !name.startsWith("--cui-c-console-"));
  assert.deepEqual(
    colors,
    contract.map((entry) => entry.name),
  );
});

test("each side of a site color is apple.com's or its fitted value", () => {
  const checks = new Checks();
  for (const entry of contract) {
    const pair = sides(entry.name);
    for (const [side, source] of [entry.light, entry.dark].entries()) {
      const where = `${entry.name} ${sideNames[side] ?? ""}`;
      if ("fitted" in source) {
        checks.equal(`${where} is its fitted value (${source.why})`, pair[side] ?? "", source.fitted);
        continue;
      }
      const want = recorded(source);
      // a ring drawn as a box-shadow reads as its color first
      const rgb = /rgba?\([^)]*\)/.exec(want.value)?.[0];
      assert.ok(rgb !== undefined, `${where}: no rgb() in ${want.source}: ${want.value}`);
      checks.equal(`${where} is ${want.source}`, computedRGB(pair[side] ?? ""), rgb);
    }
  }
  checks.done();
});

// App Store Connect's toolkit's tokens, by their names without --tb-, in the record's order
const toolkit: ReadonlyMap<string, string> = new Map(Object.entries(toolkitRecord.tokens));

function toolkitValue(key: string): string {
  const found = toolkit.get(key);
  assert.ok(
    found !== undefined,
    `${toolkitRecord.file} holds no ${key}: name it, or a prefix of it ending in "-", in a string literal here and run node reference/asc/probe.ts --run tokens`,
  );
  return found;
}

interface Step {
  readonly key: string;
  readonly value: string;
}

const steps = (side: string): Step[] =>
  [...toolkit].filter(([key]) => key.startsWith(`${palettePrefix}${side}-`)).map(([key, v]) => ({ key, value: v }));

function sourceOf(name: string): string {
  return sources[name] ?? rolePrefix + name.slice("--cui-c-console-".length).replace("on-accent", "onAccent");
}

interface Lch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: string | undefined;
  readonly opaque: string;
}

function lch(color: string): Lch {
  const match = oklchColor.exec(color);
  assert.ok(match !== null, `not an oklch() color: ${color}`);
  const [, l = "", c = "", h = "", alpha] = match;
  return { l: Number(l), c: Number(c), h: Number(h), alpha, opaque: `oklch(${l}% ${c} ${h})` };
}

const sameColor = (a: string, b: string): boolean => a.replace(/ 0\.0\)$/, " 0)") === b.replace(/ 0\.0\)$/, " 0)");

function rampName(key: string): string {
  const ramp = /-palette-(?:light|dark)-([a-zA-Z]+)-/.exec(key)?.[1];
  assert.ok(ramp !== undefined, `no ramp in ${key}`);
  return ramp;
}

const turn = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// the palette's step a color is: the one of its value, else the nearest lightness in the ramp nearest its hue among the
// ramps of its kind (gray or not)
function stepOf(side: string, color: string): Step {
  const target = lch(color);
  const all = steps(side);
  const exact = all.filter((step) => sameColor(step.value, target.opaque));
  if (exact.length > 0) {
    const ramps = new Set(exact.map((step) => rampName(step.key)));
    assert.equal(ramps.size, 1, `${target.opaque} is a step of more than one ramp: ${[...ramps].join(", ")}`);
    const [first] = exact;
    assert.ok(first !== undefined);
    return first;
  }
  const at500 = (ramp: string): Lch => lch(toolkitValue(`${palettePrefix}${side}-${ramp}-500`));
  const gray = target.c < 0.05;
  const ramps = [...new Set(all.map((step) => rampName(step.key)))].filter((ramp) => at500(ramp).c < 0.05 === gray);
  assert.ok(ramps.length > 0, `the ${side} palette has no ramp for ${color}`);
  const ramp = ramps.reduce((best, candidate) =>
    turn(at500(candidate).h, target.h) < turn(at500(best).h, target.h) ? candidate : best,
  );
  const inRamp = all.filter((step) => rampName(step.key) === ramp);
  const best = inRamp.reduce((nearest, candidate) =>
    Math.abs(lch(candidate.value).l - target.l) < Math.abs(lch(nearest.value).l - target.l) ? candidate : nearest,
  );
  return best;
}

const withAlpha = (opaque: string, parsed: Lch): string =>
  parsed.alpha === undefined ? opaque : `${opaque.slice(0, -1)} / ${parsed.alpha})`;

// the dark side decision 18 derives for a console color from the toolkit's light one
function derivedDark(name: string): string {
  const lightSide = toolkitValue(sourceOf(name));
  const parsed = lch(lightSide);
  // a label on a brand or error accent keeps its white, the accent a dark hue on either side; the neutral's accent is
  // black, white in dark, so its label turns with it
  if (name.includes("on-accent") && !name.startsWith("--cui-c-console-neutral-")) {
    return lightSide;
  }
  if (parsed.l === 0 && parsed.c === 0) {
    return withAlpha("oklch(100.0% 0.000 0)", parsed);
  }
  if (parsed.l === 100 && parsed.c === 0) {
    return withAlpha("oklch(0.0% 0.000 0)", parsed);
  }
  return withAlpha(toolkitValue(stepOf("light", lightSide).key.replace("palette-light-", "palette-dark-")), parsed);
}

test("each console color is App Store Connect's light and its derived dark, or its fitted value", () => {
  const checks = new Checks();
  const fitOf = new Map(fittedConsole.map((entry) => [entry.name, entry]));
  for (const entry of fittedConsole) {
    value(entry.name);
  }
  for (const name of namesWith("--cui-c-console-")) {
    const sourceKey = sourceOf(name);
    const lightSide = toolkitValue(sourceKey);
    const pair = sides(name);
    const fitting = fitOf.get(name);
    const derived = derivedDark(name);
    if (fitting !== undefined && fitting.light !== "") {
      checks.equal(
        `${name} light, fitted (${fitting.why}), is a step of --tb-${sourceKey}'s ramp`,
        rampName(stepOf("light", fitting.light).key),
        rampName(stepOf("light", lightSide).key),
      );
      checks.equal(`${name} light is its fitted value`, pair[light], fitting.light);
    } else {
      checks.equal(`${name} light is App Store Connect's --tb-${sourceKey}`, pair[light], lightSide);
    }
    if (fitting !== undefined && fitting.dark !== "") {
      checks.equal(
        `${name} dark, fitted (${fitting.why}), is a step of its derived step's ramp`,
        rampName(stepOf("dark", fitting.dark).key),
        rampName(stepOf("dark", derived).key),
      );
      checks.equal(`${name} dark is its fitted value`, pair[dark], fitting.dark);
    } else {
      checks.equal(`${name} dark is --tb-${sourceKey}'s step of the dark palette`, pair[dark], derived);
    }
  }
  checks.done();
});

// what the layers draw, the first on top and the last opaque: a translucent color is what it draws over the color under
// it
function over(...layers: string[]): string {
  let under = layers.at(-1) ?? "";
  for (let i = layers.length - 2; i >= 0; i -= 1) {
    const top = channels(layers[i] ?? "");
    const base = channels(under);
    const hex = [0, 1, 2]
      .map((ch) => Math.floor((top[ch] ?? 0) * top[3] + (base[ch] ?? 0) * (1 - top[3]) + 0.5))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    under = `#${hex}`;
  }
  return under;
}

function luminance(color: string): number {
  const rgba = channels(color);
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = (rgba[i] ?? 0) / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
}

// WCAG 2's contrast ratio of two opaque colors
function ratio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

const contrastLine = (what: string, got: number, least: number): string =>
  `${what}, at least ${String(least)}:1: ${got.toFixed(2)}:1`;

test("the site set's text and edges stand their contrast on their grounds", () => {
  const checks = new Checks();
  const grounds = ["--cui-c-bg", "--cui-c-bg-alt"];
  const holds = (what: string, got: number, least: number): void => {
    checks.hold(got >= least, contrastLine(what, got, least));
  };
  for (const [fg, least] of [
    ["--cui-c-text", 4.5],
    ["--cui-c-text-2", 4.5],
    ["--cui-c-link", 4.5],
    ["--cui-c-text-3", 3],
    ["--cui-c-error", 4.5],
    ["--cui-c-border", 3],
  ] as const) {
    for (const ground of grounds) {
      for (const side of bothSides) {
        holds(`${fg} on ${ground}, ${sideNames[side]}`, ratio(sides(fg)[side], sides(ground)[side]), least);
      }
    }
  }
  for (const [on, fills] of [
    ["--cui-c-on-accent", ["--cui-c-accent", "--cui-c-accent-hover", "--cui-c-accent-active"]],
    ["--cui-c-on-neutral", ["--cui-c-neutral", "--cui-c-neutral-hover", "--cui-c-neutral-active"]],
    ["--cui-c-on-menu", ["--cui-c-menu"]],
    ["--cui-c-on-bar-hover", ["--cui-c-menu", "--cui-c-bg-alt"]],
    ["--cui-c-text-2", ["--cui-c-menu"]],
  ] as const) {
    for (const fill of fills) {
      for (const side of bothSides) {
        holds(`${on} on ${fill}, ${sideNames[side]}`, ratio(sides(on)[side], sides(fill)[side]), 4.5);
      }
    }
  }
  // the nav's text on its bar, the bar over the page's grounds (what scrolls under it is the page's)
  const bar = "--cui-c-bar";
  for (const on of ["--cui-c-on-bar", "--cui-c-on-bar-hover"]) {
    for (const ground of grounds) {
      for (const side of bothSides) {
        const drawn = over(sides(bar)[side], sides(ground)[side]);
        holds(`${on} on ${bar} over ${ground}, ${sideNames[side]}`, ratio(over(sides(on)[side], drawn), drawn), 4.5);
      }
    }
  }
  // a field's text, its value and its label, on its ground over the field's own (the page's ground, light: a field
  // keeps its light look); in error, its label on the error's ground
  for (const fg of ["--cui-c-text", "--cui-c-text-2"]) {
    const ground = over(sides("--cui-c-field")[light], sides("--cui-c-bg")[light]);
    holds(`${fg} on --cui-c-field over --cui-c-bg, light`, ratio(sides(fg)[light], ground), 4.5);
  }
  holds(
    "--cui-c-error on --cui-c-field-error, light",
    ratio(sides("--cui-c-error")[light], sides("--cui-c-field-error")[light]),
    4.5,
  );
  // the footer's text on its ground, the alternate (light: the footer keeps its light look)
  for (const fg of ["--cui-c-on-footer", "--cui-c-on-footer-link", "--cui-c-on-footer-title"]) {
    const ground = sides("--cui-c-bg-alt")[light];
    holds(`${fg} on --cui-c-bg-alt, light`, ratio(over(sides(fg)[light], ground), ground), 4.5);
  }
  checks.done();
});

// a fill is the layers a label is drawn on, the top first; none is the bare base
type Fill = readonly string[];

const fills = (...names: string[]): Fill[] => names.map((name) => [name]);

function consoleMinimums(): { fg: string; fills: Fill[]; least: number }[] {
  const onFills = fills(
    "--cui-c-console-brand-accent-primary",
    "--cui-c-console-brand-fill-hover",
    "--cui-c-console-error-accent-primary",
    "--cui-c-console-error-fill-hover",
  );
  const pressFills = fills("--cui-c-console-brand-fill-press", "--cui-c-console-error-fill-press");
  const grayFills = fills(
    "--cui-c-console-neutral-fill-tertiary",
    "--cui-c-console-gray-fill-hover",
    "--cui-c-console-gray-fill-press",
  );
  const bare: Fill[] = [[]];
  const roles = ["info", "success", "warning", "error"];
  // a banner's tints: the neutral's and each role's
  const tints = [
    ...fills("--cui-c-console-neutral-fill-quaternary"),
    ...roles.map((role) => [`--cui-c-console-${role}-fill-tertiary`]),
  ];
  return [
    {
      fg: "--cui-c-console-neutral-label-primary",
      fills: [...bare, ...fills("--cui-c-console-neutral-accent-quaternary"), ...grayFills, ...tints],
      least: 4.5,
    },
    // the secondary label: a current menu item's, a banner's neutral icon, a field's placeholder
    { fg: "--cui-c-console-neutral-label-secondary", fills: [...bare, ...grayFills, ...tints], least: 4.5 },
    // a button's label on its fill, at rest, hovered and pressed
    { fg: "--cui-c-console-brand-label-on-accent-primary", fills: [...onFills, ...pressFills], least: 4.5 },
    { fg: "--cui-c-console-on-accent-press", fills: pressFills, least: 4.5 },
    { fg: "--cui-c-console-neutral-label-hover", fills: fills("--cui-c-console-gray-fill-hover"), least: 4.5 },
    // a badge's label on the base, on its own tint and on the gray fill
    ...roles.map((role) => ({
      fg: `--cui-c-console-${role}-label-primary`,
      fills: [...bare, ...fills(`--cui-c-console-${role}-accent-quaternary`, "--cui-c-console-neutral-fill-tertiary")],
      least: 4.5,
    })),
    // a banner's icon on its tint
    ...roles.map((role) => ({
      fg: `--cui-c-console-${role}-label-primary`,
      fills: fills(`--cui-c-console-${role}-fill-tertiary`),
      least: 4.5,
    })),
    // a plain button's, a link's
    ...[
      "--cui-c-console-brand-label-primary",
      "--cui-c-console-brand-label-hover",
      "--cui-c-console-brand-label-press",
    ].map((fg) => ({ fg, fills: bare, least: 4.5 })),
    // a link in a banner's sentence, on the banner's tint
    { fg: "--cui-c-console-brand-label-on-tint", fills: tints, least: 4.5 },
    // a gray button's red label, on the base and on its gray
    ...[
      "--cui-c-console-error-label-primary",
      "--cui-c-console-error-label-hover",
      "--cui-c-console-error-label-press",
    ].map((fg) => ({ fg, fills: [...bare, ...grayFills], least: 4.5 })),
    // a field's edge and its red edge in error
    ...["--cui-c-console-field-border", "--cui-c-console-error-label-primary"].map((fg) => ({
      fg,
      fills: bare,
      least: 3,
    })),
  ];
}

test("each console label stands its contrast on every fill it is drawn on, over the page and a card", () => {
  const checks = new Checks();
  const page = "--cui-c-console-neutral-background-primary";
  const card = "--cui-c-console-card";
  const opaque = ["#ffffff", "#000000"] as const;
  for (const minimum of consoleMinimums()) {
    for (const on of minimum.fills) {
      for (const base of [[page], [card, page]]) {
        const layers = [...on, ...base];
        for (const side of bothSides) {
          const ground = over(...layers.map((layer) => sides(layer)[side]), opaque[side]);
          const got = ratio(over(sides(minimum.fg)[side], ground), ground);
          checks.hold(
            got >= minimum.least,
            contrastLine(`${minimum.fg} on ${layers.join(" over ")}, ${sideNames[side]}`, got, minimum.least),
          );
        }
      }
    }
  }
  checks.done();
});

const trackingPrefix = "--cui-tracking-";

// the table is what was measured; a size no stylesheet reads has no token
test("a tracking token for each size of the table a stylesheet reads", () => {
  const read = tracking.map((row) => String(row.size)).filter((size) => css.read.includes(`${trackingPrefix}${size})`));
  assert.deepEqual(
    namesWith(trackingPrefix).map((name) => name.slice(trackingPrefix.length)),
    read,
  );
});

test("each tracking token is the table's em for its size", () => {
  const declared = namesWith(trackingPrefix);
  assert.ok(declared.length > 0, `tokens.css declares no ${trackingPrefix}* token`);
  for (const name of declared) {
    const row = tracking.find((one) => String(one.size) === name.slice(trackingPrefix.length));
    assert.ok(row !== undefined, `tokens.css declares ${name}, a size the tracking table has no row for`);
    assert.equal(css.vars.get(name), `${String(row.em)}em`, `${name} is the tracking table's em`);
  }
});

// a part's removal leaves no slot behind; a comment naming a token reads nothing
test("every token is read by a stylesheet", () => {
  const all = css.read + css.tokens;
  assert.deepEqual(
    [...css.vars.keys()].filter((name) => !all.includes(`var(${name},`) && !all.includes(`var(${name})`)),
    [],
  );
});

// a setting or a language redeclares a token of the table, never one of its own: a misspelled name changes nothing
test("each later block of tokens.css redeclares a token :root declares", () => {
  assert.ok(css.overrides.length > 0, "tokens.css redeclares no token after :root's block");
  assert.deepEqual(
    css.overrides.filter((name) => !css.vars.has(name)),
    [],
  );
});

test("each set declares the --cui-set-* slots theme.css and base.css read, no more", () => {
  const slotsIn = (...paths: string[]): string[] =>
    [
      ...new Set(
        css.sheets
          .filter((sheet) => paths.includes(sheet.path))
          .flatMap((sheet) => sheet.text.match(/--cui-set-[\w-]+/g) ?? []),
      ),
    ].toSorted();
  const read = slotsIn("theme.css", "base.css");
  assert.ok(read.length > 0, "theme.css and base.css read no --cui-set-* slot");
  for (const sheet of ["site.css", "console.css"]) {
    assert.deepEqual(slotsIn(sheet), read, sheet);
  }
});

test("the font stacks name the system's face, then Inter, and the system's mono", () => {
  assert.equal(
    value("--cui-font"),
    '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif',
  );
  assert.equal(value("--cui-font-mono"), 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace');
});

test("the focus ring is apple.com's width, color and offset", () => {
  const ring = record(home, "button", ["outline-width", "outline-color", "outline-offset"], {
    state: "focus-visible",
  }).at(1200);
  const onFocus = (prop: string): string => ring.get(prop)?.value ?? "";
  assert.equal(value("--cui-focus-ring"), "2px solid var(--cui-c-accent)");
  assert.equal(onFocus("outline-width"), "2px", "the focus ring is apple.com's width");
  assert.equal(
    computedRGB(sides("--cui-c-accent")[light]),
    onFocus("outline-color"),
    "the focus ring is apple.com's color",
  );
  assert.equal(value("--cui-focus-ring-offset"), onFocus("outline-offset"), "--cui-focus-ring-offset is apple.com's");
});

test("the console's shadows are App Store Connect's", () => {
  for (const [name, source] of [
    ["--cui-console-shadow-sidebar", "component-Sidebar-variant-variant-opaque-boxShadow"],
    ["--cui-console-shadow-dialog", "component-Modal-variant-variant-modal-boxShadow"],
  ] as const) {
    assert.equal(value(name), toolkitRecord.tokens[source], `${name} is App Store Connect's --tb-${source}`);
  }
});

test("no stylesheet writes a color of its own", () => {
  const own = css.sheets.flatMap((sheet) => {
    // a custom property's name is no color (--cui-c-console-gray-fill-hover)
    const values = [...sheet.text.matchAll(/:\s*([^;{}]+)[;}]/g)]
      .map(([, declared = ""]) => declared)
      .join(" ; ")
      .replaceAll(/--[\w-]+/g, "");
    const literal =
      /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.exec(values)?.[0] ?? named.exec(values)?.[0];
    return literal === undefined ? [] : [`${sheet.path} writes the color ${literal}, want a token of tokens.css`];
  });
  assert.deepEqual(own, []);
});

// rule 1: nothing !important, which a utility on the same element would lose to. base.css's reduced-motion block is the
// exception: it must override every transition a part declares, whatever its layer or specificity
test("no stylesheet writes !important, but base.css under reduced motion", () => {
  const found = css.sheets.flatMap((sheet) => {
    const still =
      sheet.path === "base.css"
        ? sheet.text.replace(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/, "")
        : sheet.text;
    const important = /!\s*important/i.exec(still)?.[0];
    return important === undefined ? [] : [`${sheet.path} writes ${important}, want none (rule 1)`];
  });
  assert.deepEqual(found, []);
});

// the dialog's backdrop reads the scrim, which the toolkit names none of
test("a console part reads the console's colors alone", () => {
  const consoleSheets = css.sheets.filter((sheet) => sheet.path.startsWith("components/console/"));
  assert.ok(consoleSheets.length > 0, "no stylesheet under components/console read, want every console part's");
  for (const sheet of consoleSheets) {
    const other = [...sheet.text.matchAll(/var\((--cui-c-[\w-]+)/g)]
      .map(([, name = ""]) => name)
      .filter((name) => !name.startsWith("--cui-c-console-") && name !== "--cui-c-scrim");
    assert.deepEqual(other, [], `${sheet.path} reads the console's colors alone`);
  }
});
