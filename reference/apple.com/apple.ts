import { join } from "node:path";

export const here = import.meta.dirname;
export const recordsDir = join(here, "records");

export type Style = string | { readonly viewBox: string | null; readonly shapes: readonly unknown[] };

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

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(at: string, what: string): never {
  throw new Error(`${at}: ${what}`);
}

function textAt(value: unknown, at: string): string {
  return typeof value === "string" ? value : fail(at, "not a string");
}

function numberAt(value: unknown, at: string): number {
  return typeof value === "number" ? value : fail(at, "not a number");
}

function stylesOf(value: unknown, at: string): Map<string, Style> {
  if (!isObject(value)) {
    return fail(at, "styles are not an object");
  }
  return new Map(
    Object.entries(value).map(([property, style]): [string, Style] => {
      if (typeof style === "string") {
        return [property, style];
      }
      if (isObject(style) && Array.isArray(style["shapes"])) {
        const viewBox = style["viewBox"];
        return [property, { viewBox: typeof viewBox === "string" ? viewBox : null, shapes: style["shapes"] }];
      }
      return fail(`${at}: ${property}`, "neither a string nor a picture");
    }),
  );
}

function entryOf(value: unknown, at: string): Entry | null {
  if (value === null) {
    return null;
  }
  if (!isObject(value)) {
    return fail(at, "not an object");
  }
  const states = new Map(
    Object.entries(isObject(value["states"]) ? value["states"] : {}).map(([state, styles]) => [
      state,
      stylesOf(styles, `${at}: ${state}`),
    ]),
  );
  const box = value["box"];
  const entry = { styles: stylesOf(value["styles"], at), states };
  if (box === undefined) {
    return entry;
  }
  if (!isObject(box)) {
    return fail(at, "box is not an object");
  }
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
    return fail(name, "no reading with widths");
  }
  const widths = new Map(
    Object.entries(raw["widths"])
      .map(([width, probes]): [number, Map<string, Entry | null>] => {
        const at = `${name} at ${width}px`;
        if (!isObject(probes)) {
          return fail(at, "not an object");
        }
        return [
          Number(width),
          new Map(Object.entries(probes).map(([probe, entry]) => [probe, entryOf(entry, `${at}, ${probe}`)])),
        ];
      })
      .sort(([a], [b]) => a - b),
  );
  return {
    name,
    url: textAt(raw["url"], `${name}: url`),
    browser: textAt(raw["browser"], `${name}: browser`),
    date: textAt(raw["date"], `${name}: date`),
    widths,
  };
}

export function ident(name: string): string {
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

function styles(indent: string, list: ReadonlyMap<string, Style>): string {
  // a picture (an icon's shapes) is no text a check compares
  const lines = [...list]
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .map(([property, value]) => `${indent}  ${JSON.stringify(property)}: ${JSON.stringify(value)},`);
  return ["{", ...lines, `${indent}}`].join("\n");
}

export function pageRecord(reading: Reading, probes: ReadonlySet<string>): string {
  const lines = [
    `// Written by node reference/apple.com/probe.ts from ${reading.url}: the probes a look table or a sweep reads.`,
    'import type { ApplePage } from "../../../test/harness/record.ts";',
    "",
    `export const ${ident(reading.name)} = {`,
    `  file: ${JSON.stringify(`reference/apple.com/records/${reading.name}.ts`)},`,
    `  name: ${JSON.stringify(reading.name)},`,
    `  url: ${JSON.stringify(reading.url)},`,
    `  browser: ${JSON.stringify(reading.browser)},`,
    `  date: ${JSON.stringify(reading.date)},`,
    "  probes: {",
  ];
  for (const name of [...probes].sort()) {
    lines.push(`    ${JSON.stringify(name)}: {`);
    let found = false;
    for (const [width, entries] of reading.widths) {
      const entry = entries.get(name);
      if (entry === undefined || entry === null) {
        continue;
      }
      found = true;
      lines.push(
        `      ${String(width)}: {`,
        `        styles: ${styles("        ", entry.styles)},`,
        "        states: {",
      );
      for (const [state, list] of entry.states) {
        lines.push(`          ${JSON.stringify(state)}: ${styles("          ", list)},`);
      }
      lines.push("        },");
      const box = entry.box;
      if (box !== undefined) {
        const at =
          box.top === undefined || box.left === undefined ? "" : `, top: ${String(box.top)}, left: ${String(box.left)}`;
        lines.push(`        box: { width: ${String(box.width)}, height: ${String(box.height)}${at} },`);
      }
      lines.push("      },");
    }
    if (!found) {
      throw new Error(
        `record(${ident(reading.name)}, "${name}"): the ${reading.name} page's reading has no such probe`,
      );
    }
    lines.push("    },");
  }
  lines.push("  },", "} as const satisfies ApplePage;", "");
  return lines.join("\n");
}
