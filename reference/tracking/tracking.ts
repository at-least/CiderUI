import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { macRefusal } from "../../scripts/mac.ts";
import { imageRefusal } from "../image.ts";
import { isObject } from "../records.ts";

export const here = import.meta.dirname;
export const resultsDir = join(here, "results");
export const tablePath = join(here, "table.ts");

interface ScaleEntry {
  readonly size: number;
  readonly cut: "Text" | "Display";
  readonly letterSpacing: number;
}

// measured, ../apple.com/: the store's t- ladder and the home page's 56px. 32px and 48px are the store's and the product
// page's (+0.004em, -0.003em), not the home page's (+0.002em, -0.002em).
export const scale: readonly ScaleEntry[] = [
  { size: 12, cut: "Text", letterSpacing: -0.01 },
  { size: 14, cut: "Text", letterSpacing: -0.016 },
  { size: 17, cut: "Text", letterSpacing: -0.022 },
  { size: 19, cut: "Display", letterSpacing: 0.012 },
  { size: 21, cut: "Display", letterSpacing: 0.011 },
  { size: 24, cut: "Display", letterSpacing: 0.009 },
  { size: 28, cut: "Display", letterSpacing: 0.007 },
  { size: 32, cut: "Display", letterSpacing: 0.004 },
  { size: 40, cut: "Display", letterSpacing: 0 },
  { size: 48, cut: "Display", letterSpacing: -0.003 },
  { size: 56, cut: "Display", letterSpacing: -0.005 },
  { size: 64, cut: "Display", letterSpacing: -0.009 },
  { size: 80, cut: "Display", letterSpacing: -0.015 },
  { size: 96, cut: "Display", letterSpacing: -0.015 },
];

function scaleAt(size: number): ScaleEntry {
  const entry = scale.find((one) => one.size === size);
  if (entry === undefined) {
    throw new Error(`tracking: no size ${String(size)} in the scale`);
  }
  return entry;
}

export const weights: readonly number[] = [400, 600];

export const sample = "Sphinx of black quartz judge my vow 0123456789 AVATAR Wave";

export const interFont = "fonts/inter-roman-latin.woff2";

// decided before the run: system-ui matches apple.com's cut within 0.003em per character (apple.com's smallest
// nonzero letter-spacing is 0.002em)
export const tolerance = 0.003;

// verify's, decided before the run: tokens.css's --cui-font at ciderui's letter-spacing, per character of apple.com's
// text (the table averages two weights and two browsers; at 56px 0.0015em is 0.08px a character)
const verifyTolerance = 0.0015;

export const browsers = ["safari", "ios", "chrome", "chromium", "firefox"] as const;
export type BrowserName = (typeof browsers)[number];

// read in Playwright's image: the records' control
const linuxBrowsers: readonly BrowserName[] = ["chromium", "firefox"];

// verify judges the kit's stack where it draws Apple's font, which it does in no browser on Linux
const verifyBrowsers = browsers.filter((browser) => !linuxBrowsers.includes(browser));

export function fontStack(tokensCSS: string): { stack: string; families: string[] } {
  const match = /--cui-font:\s*([^;]+);/.exec(tokensCSS);
  // one line, as a result's keys hold it, however the stylesheet's layout breaks it
  const stack = match?.[1]?.replace(/\s+/g, " ");
  if (stack === undefined) {
    throw new Error("tokens.css: no --cui-font declaration");
  }
  return { stack, families: ["system-ui", "-apple-system", "BlinkMacSystemFont", stack] };
}

export interface Row {
  readonly size: number;
  readonly weight: number;
  readonly text: number;
  readonly display: number;
  readonly sys: number;
  readonly fams: Readonly<Record<string, number>>;
  readonly web: number;
  readonly inter: number;
  readonly inter0: number;
  readonly web0: number;
}

export interface Reading {
  readonly browser: string;
  readonly ua: string;
  readonly rows: readonly Row[];
}

// the widths each mode's script reads in a row; a row's others are 0, which no analysis of the mode looks at
const widthsOf: Readonly<Record<Mode, readonly (keyof Row)[]>> = {
  measure: ["text", "display", "sys"],
  verify: ["web", "fams"],
  inter: ["web", "web0", "inter", "inter0"],
};

function valueText(value: unknown): string {
  return value === undefined ? "not there" : JSON.stringify(value);
}

function placeText({ size, weight }: Pick<Row, "size" | "weight">): string {
  return `${String(size)}px and ${String(weight)}`;
}

// what a refusal of a reading says: which reading it is, and what mends it
export interface Told {
  readonly at: string;
  readonly mend: string;
}

export function parseReading(json: unknown, record: RecordName, { at, mend }: Told): Reading {
  if (!isObject(json) || !Array.isArray(json["rows"])) {
    throw new Error(`${at}: no object with rows: ${mend}`);
  }
  // a width not read, taken as 0, would be a letter-spacing to derive and no distance at all to an analysis
  const unread: string[] = [];
  const rows = json["rows"].map((row: unknown, i): Row => {
    const { size, weight, fams: given } = isObject(row) ? row : {};
    if (!isObject(row) || typeof size !== "number" || typeof weight !== "number") {
      throw new Error(
        `${at}: rows[${String(i)}]'s size is ${valueText(size)} and its weight ${valueText(weight)}, where each is a number: ${mend}`,
      );
    }
    const refuse = (field: string, value: unknown, wanted: string): void => {
      unread.push(`${field} at ${placeText({ size, weight })} is ${valueText(value)}, not ${wanted}`);
    };
    const checked = (field: string, value: unknown): number => {
      if (typeof value === "number" && value > 0) {
        return value;
      }
      refuse(field, value, "a number above 0");
      return 0;
    };
    const width = (key: keyof Row): number => (widthsOf[record.mode].includes(key) ? checked(key, row[key]) : 0);
    const fams: Record<string, number> = {};
    if (widthsOf[record.mode].includes("fams")) {
      if (isObject(given) && Object.keys(given).length > 0) {
        for (const [name, value] of Object.entries(given)) {
          fams[name] = checked(`fams[${JSON.stringify(name)}]`, value);
        }
      } else {
        refuse("fams", given, "an object of each font's width");
      }
    }
    return {
      size,
      weight,
      text: width("text"),
      display: width("display"),
      sys: width("sys"),
      fams,
      web: width("web"),
      inter: width("inter"),
      inter0: width("inter0"),
      web0: width("web0"),
    };
  });
  if (unread.length > 0) {
    throw new Error(`${at}: ${unread.join("; ")}: ${mend}`);
  }
  const text = (key: string): string => {
    const value = json[key];
    return typeof value === "string" ? value : "";
  };
  return { browser: text("browser"), ua: text("ua"), rows };
}

export function recordText(browser: string, date: string, got: object): string {
  return JSON.stringify({ browser, date, ...got }, null, 1);
}

export interface Recorded extends Reading {
  readonly name: string;
  readonly date: string;
}

// a date as recordText is given it, by toISOString: its first ten characters are the day in UTC on every machine
const writtenDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function readAgain({ browser, mode }: RecordName): string {
  return `read it again (node reference/tracking/probe.ts run ${browser} ${mode})`;
}

// a record's own, in results/
export function ofRecord(record: RecordName, mend: string): Told {
  return { at: `reference/tracking/results/${record.name}.json`, mend };
}

// the order is said there alone, and tracking.test.ts holds it
const runningIt =
  'the commands of "Running it" in reference/tracking/MEASURED.md in their order from the first, each on the system named there';

// derive takes the first row at a place and an analysis' worst is of the rows there are: each is every size's only with
// one row at each
function refusePlaces(measured: Reading, { at, mend }: Told): void {
  const wanted = scale.flatMap(({ size }) => weights.map((weight) => placeText({ size, weight })));
  const found = measured.rows.map(placeText);
  const twice = wanted.filter((place) => found.indexOf(place) !== found.lastIndexOf(place));
  const unknown = [...new Set(found)].filter((place) => !wanted.includes(place));
  const faults = [
    { fault: "no row at", places: wanted.filter((place) => !found.includes(place)) },
    { fault: "more than one row at", places: twice },
    { fault: "a row that is none of theirs at", places: unknown },
  ].filter(({ places }) => places.length > 0);
  if (faults.length > 0) {
    throw new Error(
      `${at} is to have one row at each size of tracking.ts's scale and each of its weights, and has ${faults.map(({ fault, places }) => `${fault} ${places.join(", ")}`).join("; ")}: ${mend}`,
    );
  }
}

// a record's text, its every width and place there. mendPlaces is what mends one with other places than the scale's
function recordOf(text: string, record: RecordName, told: Told, mendPlaces: string): Recorded {
  const { at, mend } = told;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new Error(`${at} is not whole JSON (${error instanceof Error ? error.message : String(error)}): ${mend}`, {
      cause: error,
    });
  }
  const date = isObject(json) ? json["date"] : undefined;
  if (typeof date !== "string" || !writtenDate.test(date)) {
    throw new Error(
      `${at}: its "date" is ${valueText(date)}, where a run writes one as 2026-12-22T16:12:50.703Z: ${mend}`,
    );
  }
  const measured = parseReading(json, record, told);
  refusePlaces(measured, { at, mend: mendPlaces });
  return { ...measured, name: record.name, date };
}

export function load(dir: string, name: string): Recorded {
  const record = recordNameOfFile(`${name}.json`);
  const mend = `git checkout reference/tracking/results/${record.name}.json, or ${readAgain(record)}`;
  return recordOf(
    readFileSync(join(dir, `${name}.json`), "utf8"),
    record,
    ofRecord(record, mend),
    `where scale or weights changed since it was read, run ${runningIt}; where they did not, the record is damaged: ${mend}`,
  );
}

// writes a run's record into the folder, over the one there is, once it is checked as load checks it: what is refused is
// what the page gave, and the record there was stays
export function saveRun(
  record: RecordName,
  browser: string,
  date: string,
  got: unknown,
  tracking: readonly Tracking[],
  dir: string,
): { file: string; measured: Recorded } {
  const told: Told = {
    at: `tracking: ${record.browser} ${record.mode}: what the page gave`,
    mend: `nothing is written, and the record there was stands: ${readAgain(record)}`,
  };
  if (!isObject(got)) {
    throw new Error(`${told.at} is ${valueText(got)}, no object: ${told.mend}`);
  }
  const text = recordText(browser, date, got);
  const measured = recordOf(text, record, told, told.mend);
  if (record.mode === "inter") {
    refuseSpacing(measured, record, tracking, told);
  }
  const file = join(dir, `${record.name}.json`);
  writeFileSync(file, text);
  return { file, measured };
}

export function find(result: Reading, size: number, weight: number): Row {
  const row = result.rows.find((one) => one.size === size && one.weight === weight);
  if (row === undefined) {
    throw new Error(`tracking: ${result.browser} has no row at ${String(size)}px and ${String(weight)}`);
  }
  return row;
}

const sampleCharacters = Array.from(sample).length;

function emDelta(pxDelta: number, size: number): number {
  return pxDelta / (sampleCharacters * size);
}

function cutDelta(row: Row, cut: ScaleEntry["cut"]): number {
  return emDelta(row.sys - (cut === "Text" ? row.text : row.display), row.size);
}

export function signed(value: number): string {
  return value >= 0 ? `+${value.toFixed(4)}` : value.toFixed(4);
}

function padStart(text: string, width: number): string {
  return " ".repeat(Math.max(0, width - Array.from(text).length)) + text;
}

export function padEnd(text: string, width: number): string {
  return text + " ".repeat(Math.max(0, width - Array.from(text).length));
}

interface Analysis {
  readonly pass: boolean;
  readonly report: string;
}

export function analyze(label: string, measured: Reading): Analysis {
  let out = `\n${label}\n${measured.ua}\n`;
  out += "size weight cut      apple-ls  Δ(sys−cut)em  Δ(sys−Text)  Δ(sys−Display)  ok\n";
  let pass = true;
  for (const row of measured.rows) {
    const { cut, letterSpacing } = scaleAt(row.size);
    const delta = cutDelta(row, cut);
    const ok = Math.abs(delta) < tolerance;
    pass &&= ok;
    out += `${[
      padStart(String(row.size), 4),
      padStart(String(row.weight), 6),
      padEnd(cut, 8),
      padStart(signed(letterSpacing), 8),
    ].join(" ")}  ${[
      padStart(signed(delta), 12),
      padStart(signed(emDelta(row.sys - row.text, row.size)), 11),
      padStart(signed(emDelta(row.sys - row.display, row.size)), 14),
      ok ? "yes" : "NO",
    ].join("  ")}\n`;
  }
  out += pass
    ? `PASS: system-ui within ${String(tolerance)}em of apple.com's cut at every size\n`
    : `FAIL: system-ui off apple.com's cut by ${String(tolerance)}em or more somewhere\n`;
  return { pass, report: out };
}

function verifyDelta(label: string, row: Row, family: string): number {
  const width = row.fams[family];
  if (width === undefined) {
    throw new Error(
      `tracking: ${label} measured no width in ${family}, only in ${Object.keys(row.fams).join(" | ")}: where tokens.css's --cui-font has changed since, measure again (node reference/tracking/probe.ts run <browser> verify)`,
    );
  }
  return emDelta(width - row.web, row.size);
}

export function worstVerifyDelta(label: string, measured: Reading, family: string): number {
  return Math.max(...measured.rows.map((row) => Math.abs(verifyDelta(label, row, family))));
}

const verifyFix = `to mend it, run ${runningIt}: a record holds the widths of the font and of the letter-spacing it was read at
where it fails after that too, no command mends it: derive fits one table to system-ui in Safari and Chrome, the mean of both at ${weights.join(" and ")}; node reference/tracking/probe.ts analyze <browser> verify, of ${verifyBrowsers.join(", ")} each, shows which of them is off, and whether system-ui is off with the stack
`;

export function analyzeVerify(label: string, measured: Reading, stack: string, families: readonly string[]): Analysis {
  let out = `\n${label}\n${measured.ua}\n`;
  out += "Δ(name at ciderui ls − apple.com cut at apple.com ls), em per character\n";
  out += "size weight";
  for (const family of families) {
    out += padStart(family === stack ? "the stack" : family, 20);
  }
  out += "\n";
  for (const row of measured.rows) {
    const cells = families.map((family) => padStart(signed(verifyDelta(label, row, family)), 20)).join("");
    out += `${padStart(String(row.size), 4)} ${padStart(String(row.weight), 6)}${cells}\n`;
  }
  for (const family of families) {
    const name = family === stack ? `the stack (${stack})` : family;
    const at = worstVerifyDelta(label, measured, family);
    out += `worst |Δ| ${name}: ${at.toFixed(4)}em ${at < verifyTolerance ? "within" : "OUTSIDE"} ${String(verifyTolerance)}\n`;
  }
  const pass = worstVerifyDelta(label, measured, stack) < verifyTolerance;
  out += pass
    ? "PASS: the kit's font stack at ciderui's letter-spacing lands on apple.com's widths\n"
    : `FAIL: the kit's font stack at ciderui's letter-spacing misses apple.com's widths\n${verifyFix}`;
  return { pass, report: out };
}

// no pass mark for the distance, which is what is being measured
export function analyzeInter(label: string, measured: Reading): Analysis {
  let out = `\n${label}\n${measured.ua}\n`;
  out += "size weight  Δ(Inter at ciderui ls − apple.com)  Inter alone: ls to land on apple.com\n";
  let worst = -Infinity;
  for (const row of measured.rows) {
    const delta = emDelta(row.inter - row.web, row.size);
    const own = scaleAt(row.size).letterSpacing - emDelta(row.inter0 - row.web0, row.size);
    worst = Math.max(worst, Math.abs(delta));
    out += `${padStart(String(row.size), 4)} ${padStart(String(row.weight), 6)}  ${padStart(signed(delta), 33)}  ${padStart(signed(own), 36)}\n`;
  }
  out += `worst |Δ| Inter at ciderui's letter-spacing: ${worst.toFixed(4)}em a character\n`;
  return { pass: true, report: out };
}

export function browserOf(named: string | undefined): BrowserName {
  const browser = browsers.find((one) => one === named);
  if (browser === undefined) {
    throw new Error(`${named === undefined ? "no browser" : `browser ${named}`}: one of ${browsers.join(", ")}`);
  }
  return browser;
}

const modes = ["measure", "verify", "inter"] as const;
export type Mode = (typeof modes)[number];

// never a default, which would run measure over its record
export function modeOf(named: string): Mode {
  const mode = modes.find((one) => one === named);
  if (mode === undefined) {
    throw new Error(`${named === "" ? "no mode" : `mode ${named}`}: one of ${modes.join(", ")}`);
  }
  return mode;
}

export interface RecordName {
  readonly name: string;
  readonly browser: BrowserName;
  readonly mode: Mode;
}

function modeRefusal(browser: BrowserName, mode: Mode): string | undefined {
  return mode !== "verify" || verifyBrowsers.includes(browser)
    ? undefined
    : `${browser} has no verify: it is read on Linux, where no font of the kit's stack is Apple's, so its widths say nothing of ciderui's letter-spacing; the browsers of verify are ${verifyBrowsers.join(", ")}`;
}

export function recordNameOfRun(browser: BrowserName, mode: Mode): RecordName {
  const refusal = modeRefusal(browser, mode);
  if (refusal !== undefined) {
    throw new Error(`tracking: ${refusal}`);
  }
  return { name: `${browser}-${mode}`, browser, mode };
}

// a record of the other system is of another system font, and derive reads chrome's
export function systemRefusal(
  browser: BrowserName,
  mode: Mode,
  platform: NodeJS.Platform,
  isInImage: boolean,
): string | undefined {
  const command = `node reference/tracking/probe.ts run ${browser} ${mode}`;
  if (linuxBrowsers.includes(browser)) {
    return imageRefusal(`tracking: ${browser}`, command, isInImage);
  }
  return macRefusal(`tracking: ${browser} is read on macOS, whose system font is Apple's`, command, platform);
}

export function recordNameOfFile(file: string): RecordName {
  const browser = browsers.find((one) => file.startsWith(`${one}-`));
  const mode = modes.find((one) => file === `${String(browser)}-${one}.json`);
  if (browser === undefined || mode === undefined) {
    throw new Error(
      `reference/tracking/results/${file}: not a record's name, <browser>-<mode>.json, the browser one of ${browsers.join(", ")} and the mode one of ${modes.join(", ")}: rename it, or take it out of the folder`,
    );
  }
  const refusal = modeRefusal(browser, mode);
  if (refusal !== undefined) {
    throw new Error(`reference/tracking/results/${file}: ${refusal}: take it out of the folder`);
  }
  return { name: `${browser}-${mode}`, browser, mode };
}

// every record there is, by the folder's listing, so one added later is held with the rest
export function recordNames(dir: string): RecordName[] {
  return readdirSync(dir).toSorted().map(recordNameOfFile);
}

export function analysis(
  mode: Mode,
  label: string,
  measured: Reading,
  font: { stack: string; families: readonly string[] },
): Analysis {
  switch (mode) {
    case "measure":
      return analyze(label, measured);
    case "verify":
      return analyzeVerify(label, measured, font.stack, font.families);
    case "inter":
      return analyzeInter(label, measured);
  }
}

interface Tracking {
  readonly size: number;
  readonly em: number;
}

function emAt(tracking: readonly Tracking[], size: number): number {
  const entry = tracking.find((one) => one.size === size);
  if (entry === undefined) {
    throw new Error(`table.ts has no ${String(size)}`);
  }
  return entry.em;
}

// an inter record holds each text with its letter-spacing and with none, so it tells what it was read at: a record older
// than table.ts, or than the scale, says nothing of the letter-spacing there is now
export function refuseSpacing(
  measured: Reading,
  record: RecordName,
  tracking: readonly Tracking[],
  { at: reading, mend }: Told,
): void {
  // the records' own rounding: Firefox lays each character out at a sixtieth of a pixel, half of which is 0.0007em at 12px
  const rounding = record.browser === "firefox" ? 0.001 : 0.00005;
  const faults = measured.rows.flatMap((row) =>
    [
      { read: emDelta(row.inter - row.inter0, row.size), now: emAt(tracking, row.size), of: "Inter's", at: "table.ts" },
      {
        read: emDelta(row.web - row.web0, row.size),
        now: scaleAt(row.size).letterSpacing,
        of: "apple.com's",
        at: "tracking.ts's scale",
      },
    ].flatMap(({ read, now, of, at }) =>
      Math.abs(read - now) > rounding
        ? [`${of} ${placeText(row)} at ${signed(read)}em, where ${at} has ${signed(now)}em`]
        : [],
    ),
  );
  if (faults.length > 0) {
    throw new Error(`${reading} was read with ${faults.join("; ")}: ${mend}`);
  }
}

interface Derived {
  readonly rows: readonly Tracking[];
  readonly maxGap: number;
}

export function deriveTable(safari: Reading, chrome: Reading): Derived {
  let maxGap = 0;
  const rows = scale.map(({ size, cut, letterSpacing }) => {
    const deltas: number[] = [];
    for (const weight of weights) {
      const sa = cutDelta(find(safari, size, weight), cut);
      const ch = cutDelta(find(chrome, size, weight), cut);
      maxGap = Math.max(maxGap, Math.abs(sa - ch));
      deltas.push(sa, ch);
    }
    const mean = deltas.reduce((sum, delta) => sum + delta) / deltas.length;
    return { size, em: Number((letterSpacing - mean).toFixed(4)) };
  });
  return { rows, maxGap };
}

export function tableText(rows: readonly Tracking[]): string {
  return [
    "// Written by node reference/tracking/probe.ts derive from the Safari and Chrome measurements: the letter-spacing at",
    "// each of apple.com's sizes, ascending, in em (reference/tracking/MEASURED.md).",
    "export const tracking: readonly { readonly size: number; readonly em: number }[] = [",
    ...rows.map(({ size, em }) => `  { size: ${String(size)}, em: ${String(em)} },`),
    "];",
    "",
  ].join("\n");
}

// the records derive and tables read, by name; tables reads every verify record too
export const deriveReads = { safari: "safari-measure", chrome: "chrome-measure" } as const;
export const tablesReads = { ...deriveReads, ios: "ios-measure", inter: "safari-inter" } as const;

interface TableRuns {
  readonly safari: Reading;
  readonly chrome: Reading;
  readonly ios: Reading;
  readonly inter: Reading;
}

function signedEm(value: number): string {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(4)}`;
}

export function formatTables(runs: TableRuns, tracking: readonly Tracking[]): string {
  const measured = [runs.safari, runs.chrome, runs.ios];
  let out =
    "| size | apple.com cut | apple.com letter-spacing | Δ at 400 (Safari / Chrome / iOS) | Δ at 600 (Safari / Chrome / iOS) | ciderui letter-spacing |\n";
  out += "| ---: | --- | ---: | ---: | ---: | ---: |\n";
  for (const { size, cut, letterSpacing } of scale) {
    const cells = weights.map((weight) =>
      measured.map((result) => signedEm(cutDelta(find(result, size, weight), cut))).join(" / "),
    );
    const ours = emAt(tracking, size);
    out += `| ${String(size)}px | ${cut} | ${signedEm(letterSpacing)} | ${cells.join(" | ")} | ${signedEm(ours)} |\n`;
  }
  out += "\n";
  out += "| size | Δ at 400 | Δ at 600 | Inter alone at 400 | Inter alone at 600 |\n";
  out += "| ---: | ---: | ---: | ---: | ---: |\n";
  for (const { size, letterSpacing } of scale) {
    const rows = weights.map((weight) => find(runs.inter, size, weight));
    const deltas = rows.map((row) => signedEm(emDelta(row.inter - row.web, size)));
    const alone = rows.map((row) => signedEm(letterSpacing - emDelta(row.inter0 - row.web0, size)));
    out += `| ${String(size)}px | ${[...deltas, ...alone].join(" | ")} |\n`;
  }
  return out;
}

export function verifyRecords(dir: string): Recorded[] {
  const names = recordNames(dir).filter(({ mode }) => mode === "verify");
  if (names.length === 0) {
    throw new Error(`${dir}: no verify record in it: node reference/tracking/probe.ts run <browser> verify writes one`);
  }
  return names.map(({ name }) => load(dir, name));
}

export function verifyTable(
  records: readonly Recorded[],
  font: { stack: string; families: readonly string[] },
): string {
  const names = font.families.map((family) => (family === font.stack ? "the stack" : `\`${family}\``));
  let out = `| browser | read (UTC) | ${names.map((name) => `${name}, worst \\|Δ\\|`).join(" | ")} |\n`;
  out += `| --- | --- | ${names.map(() => "---:").join(" | ")} |\n`;
  for (const record of records) {
    const worst = font.families.map(
      (family) => `${worstVerifyDelta(`results/${record.name}.json`, record, family).toFixed(4)}em`,
    );
    out += `| ${[record.browser, record.date.slice(0, 10), ...worst].join(" | ")} |\n`;
  }
  return out;
}

export function recordedTables(
  dir: string,
  tracking: readonly Tracking[],
  font: { stack: string; families: readonly string[] },
): string {
  const runs = {
    safari: load(dir, tablesReads.safari),
    chrome: load(dir, tablesReads.chrome),
    ios: load(dir, tablesReads.ios),
    inter: load(dir, tablesReads.inter),
  };
  const inter = recordNameOfFile(`${tablesReads.inter}.json`);
  refuseSpacing(runs.inter, inter, tracking, ofRecord(inter, readAgain(inter)));
  return `${formatTables(runs, tracking)}\n${verifyTable(verifyRecords(dir), font)}`;
}

export function scaleArgument(): Record<string, [string, number]> {
  return Object.fromEntries(scale.map(({ size, cut, letterSpacing }) => [String(size), [cut, letterSpacing]]));
}

export function tableArgument(rows: readonly Tracking[]): Record<string, number> {
  return Object.fromEntries(rows.map(({ size, em }) => [String(size), em]));
}
