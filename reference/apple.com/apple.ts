import { join } from "node:path";
import {
  block,
  digestOf,
  ident,
  isObject,
  numberAt,
  objectAt,
  readByText,
  saidOf,
  stylesText,
  textAt,
  tsKey,
} from "../records.ts";
import { defaultWidths, type Page, type Probe, pageDefaults, probeDefaults } from "./spec.ts";

export const recordsDir = join(import.meta.dirname, "records");

type Style = string | { readonly viewBox: string | null; readonly shapes: readonly unknown[] };

interface Entry {
  readonly styles: ReadonlyMap<string, Style>;
  readonly states: ReadonlyMap<string, ReadonlyMap<string, Style>>;
  readonly box?: { readonly width: number; readonly height: number; readonly top?: number; readonly left?: number };
}

export interface Reading {
  readonly name: string;
  readonly url: string;
  readonly browser: string;
  readonly date: string;
  readonly widths: ReadonlyMap<number, ReadonlyMap<string, Entry | null>>;
}

function stylesOf(value: unknown, at: string): Map<string, Style> {
  return new Map(
    Object.entries(objectAt(value, `${at}: styles`)).map(([property, style]): [string, Style] => {
      if (typeof style === "string") {
        return [property, style];
      }
      if (isObject(style) && Array.isArray(style["shapes"])) {
        const viewBox = style["viewBox"];
        return [property, { viewBox: typeof viewBox === "string" ? viewBox : null, shapes: style["shapes"] }];
      }
      throw new Error(`${at}: ${property} is neither a string nor a picture`);
    }),
  );
}

function entryOf(value: unknown, at: string): Entry | null {
  if (value === null) {
    return null;
  }
  const fields = objectAt(value, at);
  const states = new Map(
    Object.entries(isObject(fields["states"]) ? fields["states"] : {}).map(([state, stateStyles]) => [
      state,
      stylesOf(stateStyles, `${at}: ${state}`),
    ]),
  );
  const entry = { styles: stylesOf(fields["styles"], at), states };
  if (fields["box"] === undefined) {
    return entry;
  }
  const box = objectAt(fields["box"], `${at}: box`);
  const size = {
    width: numberAt(box["width"], `${at}: box's width`),
    height: numberAt(box["height"], `${at}: box's height`),
  };
  if (box["top"] === undefined && box["left"] === undefined) {
    return { ...entry, box: size };
  }
  return {
    ...entry,
    box: { ...size, top: numberAt(box["top"], `${at}: box's top`), left: numberAt(box["left"], `${at}: box's left`) },
  };
}

export function readingOf(name: string, raw: unknown): Reading {
  if (!isObject(raw) || !isObject(raw["widths"])) {
    throw new Error(`${name}: no reading with widths`);
  }
  const widths = new Map(
    Object.entries(raw["widths"])
      .map(([width, probes]): [number, Map<string, Entry | null>] => {
        const at = `${name} at ${width}px`;
        return [
          Number(width),
          new Map(
            Object.entries(objectAt(probes, at)).map(([probe, entry]) => [probe, entryOf(entry, `${at}, ${probe}`)]),
          ),
        ];
      })
      .toSorted(([a], [b]) => a - b),
  );
  return {
    name,
    url: textAt(raw["url"], `${name}: url`),
    browser: textAt(raw["browser"], `${name}: browser`),
    date: textAt(raw["date"], `${name}: date`),
    widths,
  };
}

// a picture (an icon's shapes) is no text a check compares
function texts(list: ReadonlyMap<string, Style>): [string, string][] {
  return [...list].filter((entry): entry is [string, string] => typeof entry[1] === "string");
}

// what each field of a probe is to a digest: "acts" does to the page what stays done for the probes after it and at each
// later width; "how" is how or where that is done; "reads" is of the probe's own reading alone; and "apart" is in no
// digest, as a probe's name is its record's key and afterClickOf says of a reading what it is, not how it is made
const kinds: Readonly<Record<keyof Probe, "acts" | "how" | "reads" | "apart">> = {
  name: "apart",
  afterClickOf: "apart",
  blur: "acts",
  set: "acts",
  hover: "acts",
  hoverAt: "acts",
  tap: "acts",
  type: "acts",
  click: "acts",
  clickAt: "acts",
  frame: "how",
  scroll: "how",
  hoveredMs: "how",
  pointer: "how",
  typedMs: "how",
  afterClickMs: "how",
  widths: "how",
  select: "reads",
  inject: "reads",
  into: "reads",
  stateOn: "reads",
  pseudo: "reads",
  props: "reads",
  vars: "reads",
  image: "reads",
  keyframes: "reads",
  sections: "reads",
  matches: "reads",
  box: "reads",
  position: "reads",
  states: "reads",
  animations: "reads",
};
const kindOf: ReadonlyMap<string, string> = new Map(Object.entries(kinds));

// a probe's fields as data, a point as it is at each width it is read at
function fieldsOf(probe: Probe, widths: readonly number[], wanted: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(saidOf({ ...probe, widths }, probeDefaults))
      // text that is empty is none to the page (spec.ts's given)
      .filter(([field, value]) => value !== "" && wanted.includes(kindOf.get(field) ?? ""))
      .map(([field, value]) => [field, typeof value === "function" ? widths.map((width) => value(width)) : value]),
  );
}

function acts(probe: Probe): boolean {
  return Object.keys(fieldsOf(probe, [], ["acts"])).length > 0;
}

// the digest of what each probe is read by: how its page is opened, its own fields, and what the probes that act before
// its last reading do, those after it too where they act at an earlier width
export function readBy(page: Page): Record<string, string> {
  const { browser, colorScheme, touch, waitMs, settleMs } = page;
  const opened = saidOf({ browser, colorScheme, touch, waitMs, settleMs }, pageDefaults);
  const pageWidths = page.widths ?? defaultWidths;
  const widthsRead = (probe: Probe): readonly number[] =>
    pageWidths.filter((width) => probe.widths?.includes(width) ?? true);
  return Object.fromEntries(
    page.probes.map((probe, at) => {
      const own = widthsRead(probe);
      const last = pageWidths.indexOf(own.at(-1) ?? 0);
      const done = (others: readonly Probe[], upTo: number): object[] =>
        others.filter(acts).flatMap((other) => {
          const widths = widthsRead(other).filter((width) => pageWidths.indexOf(width) <= upTo);
          return widths.length === 0 ? [] : [fieldsOf(other, widths, ["acts", "how"])];
        });
      const digest = digestOf({
        opened,
        before: done(page.probes.slice(0, at), last),
        after: done(page.probes.slice(at + 1), last - 1),
        read: fieldsOf(probe, own, ["acts", "how", "reads"]),
      });
      return [probe.name, digest];
    }),
  );
}

export function pageRecord(
  reading: Reading,
  probes: ReadonlySet<string>,
  digests: Readonly<Record<string, string>>,
): string {
  const names = [...probes].toSorted();
  const unread = names.find(
    (name) => ![...reading.widths.values()].some((entries) => (entries.get(name) ?? null) !== null),
  );
  if (unread !== undefined) {
    throw new Error(
      `record(${ident(reading.name)}, "${unread}"): the ${reading.name} page's reading has no such probe`,
    );
  }

  const lines = [
    `// Code generated by node reference/apple.com/probe.ts from ${reading.url}: the probes a look table or a sweep reads. DO NOT EDIT.`,
    'import type { ApplePage } from "../../../browser/harness/record.ts";',
    "",
    `export const ${ident(reading.name)} = {`,
    `  file: ${JSON.stringify(`reference/apple.com/records/${reading.name}.ts`)},`,
    `  name: ${JSON.stringify(reading.name)},`,
    `  url: ${JSON.stringify(reading.url)},`,
    `  browser: ${JSON.stringify(reading.browser)},`,
    `  date: ${JSON.stringify(reading.date)},`,
    `  readBy: ${readByText("  ", digests, names)},`,
    "  probes: {",
  ];
  for (const name of names) {
    lines.push(`    ${tsKey(name)}: {`);
    for (const [width, entries] of reading.widths) {
      const entry = entries.get(name);
      if (entry === undefined || entry === null) {
        continue;
      }
      const states = [...entry.states].map(
        ([state, list]) => `          ${tsKey(state)}: ${stylesText("          ", texts(list))},`,
      );
      lines.push(
        `      ${String(width)}: {`,
        `        styles: ${stylesText("        ", texts(entry.styles))},`,
        `        states: ${block("        ", states)},`,
      );
      const box = entry.box;
      if (box !== undefined) {
        const at =
          box.top === undefined || box.left === undefined ? "" : `, top: ${String(box.top)}, left: ${String(box.left)}`;
        lines.push(`        box: { width: ${String(box.width)}, height: ${String(box.height)}${at} },`);
      }
      lines.push("      },");
    }
    lines.push("    },");
  }
  lines.push("  },", "} as const satisfies ApplePage;", "");
  return lines.join("\n");
}
