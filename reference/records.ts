// A probe writes only what a reader reads.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

export interface Reads {
  readonly apple: Map<string, Set<string>>;
  readonly asc: Map<string, Set<string>>;
  readonly tokens: Set<string>;
}

const importLine = /import \{([^}]*)\} from "([^"]*)"/g;
const recordCall = /\brecord\(\s*(\w+),\s*"([^"]+)"/g;
const ascCall = /\basc\(\s*(\w+),\s*"([^"]+)"/g;
const tbCall = /\btb\(\s*\w+,\s*\{([^}]*)\}/g;
const tbValue = /:\s*"([A-Za-z][\w-]*)"/g;
const tokenCall = /\btoken\(\s*"([A-Za-z][\w-]*)",?\s*\)/g;
const from = {
  apple: /\/reference\/apple\.com\/records\/[\w-]+\.ts$/,
  tokens: /\/reference\/asc\/records\/tokens\.ts$/,
  asc: /\/reference\/asc\/records\/[\w-]+\.ts$/,
  live: /\/reference\/[\w-]+\/records\.ts$/,
};

function add(read: Map<string, Set<string>>, page: string, probe: string): void {
  const probes = read.get(page) ?? new Set<string>();
  probes.add(probe);
  read.set(page, probes);
}

const noReads = (): Reads => ({ apple: new Map(), asc: new Map(), tokens: new Set() });

export function readsOf(file: string, text: string): Reads {
  const reads = noReads();
  const imported = {
    apple: new Set<string>(),
    asc: new Set<string>(),
    live: new Set<string>(),
  };
  for (const [, names = "", path = ""] of text.matchAll(importLine)) {
    const source = (["apple", "tokens", "asc", "live"] as const).find((key) => from[key].test(path));
    // the toolkit's tokens are read by their names in tb() and token() calls, whatever they are imported as
    if (source !== undefined && source !== "tokens") {
      for (const name of names.split(",")) {
        imported[source].add(name.trim());
      }
    }
  }
  for (const [, page = "", probe = ""] of text.matchAll(recordCall)) {
    if (imported.live.has(page)) {
      continue;
    }
    if (!imported.apple.has(page)) {
      throw new Error(
        `${file}: record(${page}, …): import ${page} by its own name from reference/apple.com/records/<page>.ts, or from a live probe's reference/<probe>/records.ts`,
      );
    }
    add(reads.apple, page, probe);
  }
  for (const [, page = "", probe = ""] of text.matchAll(ascCall)) {
    if (!imported.asc.has(page)) {
      throw new Error(`${file}: asc(${page}, …): import ${page} by its own name from reference/asc/records/<page>.ts`);
    }
    add(reads.asc, page, probe);
  }
  for (const [, values = ""] of text.matchAll(tbCall)) {
    for (const [, name = ""] of values.matchAll(tbValue)) {
      reads.tokens.add(name);
    }
  }
  for (const [, name = ""] of text.matchAll(tokenCall)) {
    reads.tokens.add(name);
  }
  return reads;
}

function files(dir: string, skip: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return path === skip ? [] : files(path, skip);
    }
    return entry.name.endsWith(".ts") ? [path] : [];
  });
}

export function readsIn(root: string): Reads {
  const reads = noReads();
  // the harness's unit tests read pages of their own
  const harness = join(root, "browser", "harness");
  for (const dir of ["components", "browser"]) {
    for (const file of files(join(root, dir), harness)) {
      const one = readsOf(relative(root, file), readFileSync(file, "utf8"));
      for (const source of ["apple", "asc"] as const) {
        for (const [page, probes] of one[source]) {
          for (const probe of probes) {
            add(reads[source], page, probe);
          }
        }
      }
      for (const token of one.tokens) {
        reads.tokens.add(token);
      }
    }
  }
  return reads;
}

// what a run read, whole, on stdout, where what it says of itself is on stderr: a page that no table reads has no record,
// and is compared with what is written of it from here. Resolved once it is written, as the program then exits
async function printReading(reading: unknown): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const fail = (error: Error): void => {
      reject(new Error(`what was read is not printed whole: ${error.message}`, { cause: error }));
    };
    // a reader that closes stdout (| head) is told as this event, which ends the program where nothing listens for it: it
    // comes after the write's callback, so a write that failed leaves it listened for
    process.stdout.once("error", fail);
    process.stdout.write(`${JSON.stringify(reading, null, 2)}\n`, (error) => {
      if (error === null || error === undefined) {
        process.stdout.off("error", fail);
        resolve();
      }
    });
  });
}

// how a run ended: what it says of itself, its record written or refused by then, and what it read, where that is printed
export interface Ended {
  readonly pass: boolean;
  readonly lines: readonly string[];
  readonly reading?: unknown;
}

// tells it, what it says last, and gives whether the run passed. The record is written before, as only a run that ended
// is told: what reads the reading may close it and end the program
export async function tell({ pass, lines, reading }: Ended): Promise<boolean> {
  try {
    if (reading !== undefined) {
      await printReading(reading);
    }
  } finally {
    for (const line of lines) {
      console.error(line);
    }
  }
  return pass;
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// what a page handed back, by the type its reader takes it for, or an error that says what is wrong at which place
export function textAt(value: unknown, at: string): string {
  if (typeof value !== "string") {
    throw new Error(`${at} is not a string`);
  }
  return value;
}

export function numberAt(value: unknown, at: string): number {
  if (typeof value !== "number") {
    throw new Error(`${at} is not a number`);
  }
  return value;
}

export function booleanAt(value: unknown, at: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${at} is not true or false`);
  }
  return value;
}

export function objectAt(value: unknown, at: string): Record<string, unknown> {
  if (!isObject(value)) {
    throw new Error(`${at} is not an object`);
  }
  return value;
}

// the name a page's record is exported by
export function ident(name: string): string {
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

// JSON with its keys sorted, as asc/hand-back.js's canon() writes it (Array.prototype.sort's UTF-16 order)
export function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).toSorted(([a], [b]) => Number(a > b) - Number(a < b));
    return `{${entries.map(([key, v]) => `${JSON.stringify(key)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

// a spec's fields that say something: one left out, one written as its default and one that asks for nothing are the same
export function saidOf<V>(
  fields: Readonly<Record<string, V>>,
  defaults: Readonly<Record<string, unknown>>,
): Record<string, V> {
  return Object.fromEntries(
    Object.entries(fields).filter(
      ([field, value]) =>
        value !== undefined &&
        value !== false &&
        value !== defaults[field] &&
        !(Array.isArray(value) && value.length === 0),
    ),
  );
}

// what a probe is read by, in short: a record holds it beside what was read, so that a spec changed since is told
export function digestOf(value: unknown): string {
  return createHash("sha256").update(canonical(value), "utf8").digest("hex").slice(0, 16);
}

// the probes whose record was read by another digest than the spec has now, each with the two
export function readByOther(held: Readonly<Record<string, string>>, now: Readonly<Record<string, string>>): string[] {
  return Object.entries(held)
    .filter(([probe, digest]) => now[probe] !== digest)
    .map(([probe, digest]) => `${probe} was read by ${digest}, and is read by ${now[probe] ?? "no probe"} now`);
}

// a key bare where it is a name, and a string in the quotes that need fewer escapes, as every record has them: a page read
// again changes the lines of the values it changed alone
export function tsKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : tsString(key);
}

export function tsString(text: string): string {
  const doubles = text.split('"').length;
  const singles = text.split("'").length;
  const json = JSON.stringify(text);
  return doubles > singles ? `'${json.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'` : json;
}

const lineWidth = 120;

// a property and its value on one line, the value on the line under it where the two are wider than a line
export function valueLine(indent: string, key: string, value: string): string {
  const line = `${indent}${tsKey(key)}: ${tsString(value)},`;
  return line.length <= lineWidth ? line : `${indent}${tsKey(key)}:\n${indent}  ${tsString(value)},`;
}

// an object of lines already written, its closing brace at the indent
export function block(indent: string, lines: readonly string[]): string {
  return lines.length === 0 ? "{}" : ["{", ...lines, `${indent}}`].join("\n");
}

// each property's value, one a line
export function stylesText(indent: string, list: Iterable<readonly [property: string, value: string]>): string {
  return block(
    indent,
    [...list].map(([property, value]) => valueLine(`${indent}  `, property, value)),
  );
}

// the digest of each probe a record holds, by its name
export function readByText(
  indent: string,
  readBy: Readonly<Record<string, string>>,
  probes: readonly string[],
): string {
  return stylesText(
    indent,
    probes.map((probe) => {
      const digest = readBy[probe];
      if (digest === undefined) {
        throw new Error(`the spec has no probe ${probe}, whose digest its record holds`);
      }
      return [probe, digest] as const;
    }),
  );
}

// a value read from a page as the records lay it out: each object over lines, an array of names on one line where
// it fits the line, from the column the value starts at
export function tsLiteral(value: unknown, indent: string, column: number): string {
  if (typeof value === "string") {
    return tsString(value);
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return String(value);
  }
  if (Array.isArray(value)) {
    const items: unknown[] = value;
    if (items.length === 0) {
      return "[]";
    }
    const flat = `[${items.map((item) => tsLiteral(item, indent, 0)).join(", ")}]`;
    if (!flat.includes("\n") && column + flat.length <= lineWidth) {
      return flat;
    }
    const inner = `${indent}  `;
    return `[\n${items.map((item) => `${inner}${tsLiteral(item, inner, inner.length)},\n`).join("")}${indent}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return "{}";
    }
    const inner = `${indent}  `;
    const lines = entries.map(([key, item]) => {
      const head = `${inner}${tsKey(key)}: `;
      return `${head}${tsLiteral(item, inner, head.length)},\n`;
    });
    return `{\n${lines.join("")}${indent}}`;
  }
  throw new Error(`a record holds no ${typeof value}: read the page's value as text, a number or a list`);
}

// as the probe writes it: its first line marks it generated, so the standard neither lays it out nor lints it
export function writeRecord(path: string, text: string): void {
  writeFileSync(path, text);
}
