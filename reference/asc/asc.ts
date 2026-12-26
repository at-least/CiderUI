import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Asked } from "../answer.ts";
import {
  canonical,
  digestOf,
  type Ended,
  ident,
  isObject,
  numberAt,
  objectAt,
  type Reads,
  readByText,
  saidOf,
  stylesText,
  textAt,
  tsKey,
  valueLine,
  writeRecord,
} from "../records.ts";
import type { Probe, Spec } from "./pages.ts";

const here = import.meta.dirname;
export const recordsDir = join(here, "records");

// the function alone, as the page holds it for the digest a result carries, which is of the reader's text with
// hand-back.js's after it: the file assigns it to a global of its name, so no linter reads it as a function declared and
// never called
function readerText(file: string): string {
  const text = readFileSync(join(here, file), "utf8");
  const assigned = /^globalThis\.(\w+) = (async function \1\([\s\S]*\});\n$/.exec(text);
  if (assigned?.[2] === undefined) {
    throw new Error(
      `reference/asc/${file} is not "globalThis.<name> = async function <name>(…) {…};", the form readerText reads`,
    );
  }
  return assigned[2];
}

export const probeReader = readerText("reader.js");
export const tokensReader = readerText("tokens.js");
export const handBack = readerText("hand-back.js");

export function specGiven(spec: Spec): readonly Probe[] | { prefixes: readonly string[]; exclude: readonly string[] } {
  return "tokens" in spec ? spec.tokens : spec.probes;
}

// as hand-back.js's sha() gives it
export function digest(text: string): number[] {
  return [...createHash("sha256").update(text, "utf8").digest()];
}

export function pageCall(name: string, spec: Spec): string {
  return "tokens" in spec
    ? `(${tokensReader})(${JSON.stringify(spec.tokens)}, ${JSON.stringify(`${name}.json`)}, ${handBack})`
    : `(${probeReader})(${JSON.stringify(spec.probes)}, ${handBack})`;
}

// an id is six digits or more, not a fraction's
export function holdsIDOrAddress(text: string): boolean {
  return /(?<![\d.])\d{6,}/.test(text) || /[0-9a-f]{8}-[0-9a-f]{4}-|@/i.test(text);
}

// each team's id in a text: for replace alone, as test keeps its place in a pattern with g between calls
const teamIDs = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

// a path or a whole address as it may be printed: its ids masked, and a part that is a person's address, with no query
// and no fragment, which may hold either in a form of their own
export function maskPathIDs(path: string): string {
  return path
    .replace(/[?#].*$/s, "")
    .replace(/[^/]*(?:@|%40)[^/]*/gi, "<address>")
    .replace(teamIDs, "<team>")
    .replace(/\d{6,}/g, "<app>");
}

// a program's words with each address in them masked: a load that fails is told by the browser with the whole address.
// What ends a sentence or a quotation after an address is no part of it. Outside of an address a person's, a team's id
// and an app's that a path holds are masked, and no other number, which may be a time or a size
export function maskAddresses(text: string): string {
  return text
    .replace(/(https?:\/\/\S+?)([.,:;"')\]}>]*)(?=\s|$)/g, (_, address: string, after: string) =>
      [maskPathIDs(address), after].join(""),
    )
    .replace(/[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi, "<address>")
    .replace(teamIDs, "<team>")
    .replace(/(?<=\/apps\/)\d{6,}/g, "<app>");
}

export const origin = "https://appstoreconnect.apple.com";

// the spec's page, its path filled, as answer.ts asks after it: signed out, a page is sent to the sign-in's
export function askedOf(filled: string): Asked {
  return {
    url: origin + filled,
    mend: () => signInAgain,
    shown: maskPathIDs,
  };
}

export const signInAgain = "sign in again (node reference/asc/probe.ts --login)";

const idsForm = 'write it as { "asc": { "app": "<digits>", "team": "<uuid>" } }';

// a file of the account's, whose text no error quotes, as JSON.parse's own does
export function privateJSON(text: string, file: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${file} is not whole JSON; what it holds is the account's and is not said here`);
  }
}

// ids.json's ids, its text undefined where there is no file
export function idsOf(text: string | undefined, idsFile: string): Readonly<Record<string, string>> {
  if (text === undefined) {
    throw new Error(`${idsFile} is not there: ${idsForm}`);
  }
  const all = privateJSON(text, idsFile);
  const asc = isObject(all) ? all["asc"] : undefined;
  if (!isObject(asc)) {
    throw new Error(`${idsFile} has no "asc" object: ${idsForm}`);
  }
  return Object.fromEntries(
    Object.entries(asc).map(([key, id]) => {
      if (typeof id !== "string") {
        const kind = typeof id === "number" ? "a number" : "no text";
        throw new Error(`${idsFile}: asc.${key} is ${kind}: write it as text, between quotes: ${idsForm}`);
      }
      return [key, id];
    }),
  );
}

// what a sign-in keeps every few seconds while its window is open
export interface Kept {
  readonly cookies: number;
  readonly domains: number;
  readonly at: string;
  readonly signedIn: boolean;
}

// signed out, App Store Connect sends each of its pages to /login or to another host, and its bare address stands
// between
export function signedInAt(address: string): boolean {
  const url = URL.parse(address);
  return url?.origin === origin && url.pathname !== "/" && !atSignIn(address);
}

// where App Store Connect sends the signed-out: its own /login, or Apple's sign-in on a host of its own
export function atSignIn(address: string): boolean {
  const url = URL.parse(address);
  return (url?.origin === origin && /^\/login(\/|$)/.test(url.pathname)) || url?.origin === "https://idmsa.apple.com";
}

// a page of App Store Connect's or of the sign-in's tells which it is, and any other (a new tab, another site) nothing:
// where none tells, as where none is open any more, the last look stands
export function stillSignedIn(open: readonly string[], before: boolean): boolean {
  return open.some(signedInAt) || (before && !open.some(atSignIn));
}

export function loginEnd(kept: Kept | undefined, file: string, everyMs: number): Ended {
  const every = `${String(everyMs / 1000)}s`;
  if (kept === undefined || kept.cookies === 0) {
    return {
      pass: false,
      lines: [
        `asc: no cookie was kept: they are kept every ${every} while the window is open, and it closed before there was one: ${signInAgain}`,
      ],
    };
  }
  const what = `asc: kept ${String(kept.cookies)} cookies of ${String(kept.domains)} domains, last at ${kept.at}, in ${file}`;
  return kept.signedIn
    ? { pass: true, lines: [`${what}; what changed after that, in the window's last ${every}, is not kept`] }
    : {
        pass: false,
        lines: [`${what}, but no page was signed in to App Store Connect when one was last open: ${signInAgain}`],
      };
}

// what a run says as it begins to wait for the spec's elements, and where they did not come
export function waitLine(name: string, spec: Spec, waitMs: number): string {
  const wait = `waiting up to ${String(waitMs / 1000)}s for what ${name} reads`;
  return spec.byHand === undefined ? wait : `${wait}, which a hand puts there: ${spec.byHand}`;
}

export function notCome(name: string, spec: Spec, waitMs: number): string {
  const late = `not all that ${name} reads came in ${String(waitMs / 1000)}s`;
  return spec.byHand === undefined
    ? late
    : `${late}: ${spec.byHand} while it waits, or read it in a console: node reference/asc/probe.ts ${name} prints the script to paste, and node reference/asc/probe.ts --save ${name} <file> writes the record of what the script gave`;
}

export function fillPath(path: string, ids: Readonly<Record<string, string>>, idsFile: string): string {
  return path.replace(/<(app|team)>/g, (_, key: string) => {
    const id = ids[key];
    if (id === undefined || id === "") {
      throw new Error(`${idsFile} has no asc.${key} for ${path}: ${idsForm}`);
    }
    return id;
  });
}

function shown(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === undefined) {
    return "undefined";
  }
  if (Array.isArray(value)) {
    return value.map(shown).join(",");
  }
  return JSON.stringify(value);
}

// as hand-back.js writes the browser: its full version, and the system by its name in Node
export const fullBrowser = /^chrome \d+\.\d+\.\d+\.\d+ on [a-z0-9]+$/;

export type Verdict = { readonly ok: string } | { readonly fails: readonly string[] };

export function verify(name: string, spec: Spec, file: Readonly<Record<string, unknown>>): Verdict {
  const { sha256, ...result } = file;
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  const tokens = "tokens" in spec;
  const kind = tokens ? "tokens" : "probes";
  const read = result[kind];
  const fails: string[] = [];
  if (!same(digest(canonical(result)), sha256)) {
    fails.push("the result is not what the page handed back (its digest differs)");
  }
  if (!same(result["probesDigest"], digest(canonical(specGiven(spec))))) {
    fails.push(`the page was given other ${kind} than pages.ts's ${name}`);
  }
  if (!same(result["readerDigest"], digest((tokens ? tokensReader : probeReader) + handBack))) {
    fails.push(`the page ran another reader than ${tokens ? "tokens.js" : "reader.js"} with hand-back.js`);
  }
  if (!fullBrowser.test(shown(result["browser"]))) {
    fails.push(
      `browser ${shown(result["browser"])} is not "chrome <full version> on <os>": run the reader as it is now`,
    );
  }
  if (shown(result["path"]) !== spec.path) {
    const masked = maskPathIDs(shown(result["path"]));
    const unsaid =
      masked === shown(result["path"])
        ? ""
        : " with a query, a fragment, an id or an address after or in it, not said here as it may be the account's";
    fails.push(`read on ${masked}${unsaid}, not ${spec.path}`);
  }
  const entries = isObject(read) ? Object.entries(read) : [];
  if (!isObject(read)) {
    fails.push(`${kind} is not an object`);
  }
  for (const [key, value] of entries) {
    if (value === null) {
      fails.push(`${key} matched nothing`);
    }
    const styles = isObject(value) && isObject(value["styles"]) ? Object.entries(value["styles"]) : [];
    const empty = value === "" ? [key] : styles.filter(([, style]) => style === "").map(([prop]) => `${key}: ${prop}`);
    fails.push(...empty.map((property) => `${property} is empty: the page sets no such property`));
  }
  if ("tokens" in spec) {
    for (const prefix of spec.tokens.prefixes) {
      if (!entries.some(([key]) => key.startsWith(prefix))) {
        fails.push(`no token begins ${prefix}`);
      }
    }
  }
  const window = Array.isArray(result["window"]) ? result["window"] : [];
  if (window.length === 0 || shown(window[0]) !== String(spec.width)) {
    fails.push(`read in a window ${shown(window)}, not pages.ts's ${name}'s ${String(spec.width)} wide`);
  }
  if (holdsIDOrAddress(shown(result["path"]) + JSON.stringify(read))) {
    fails.push("it holds what may be the account's: an id or an address");
  }
  if (fails.length > 0) {
    return { fails };
  }
  return {
    ok: `ok ${name}: ${String(entries.length)} ${kind}, ${shown(result["path"])}, ${shown(result["browser"])}, ${window.map(shown).join(" x ")}, ${shown(result["date"])}`,
  };
}

// what a run prints of its reading: all but the digests, which tell a reader nothing, and none of one that may hold what
// is the account's
export function printed(file: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> | undefined {
  const digests = ["sha256", "probesDigest", "readerDigest"];
  const read = Object.fromEntries(Object.entries(file).filter(([key]) => !digests.includes(key)));
  return holdsIDOrAddress(JSON.stringify(read)) ? undefined : read;
}

export interface Reading {
  readonly name: string;
  readonly path: string;
  readonly browser: string;
  readonly date: string;
  readonly width: number;
  readonly probes: ReadonlyMap<string, { readonly styles: ReadonlyMap<string, string>; readonly box?: Box }>;
  readonly tokens: ReadonlyMap<string, string>;
}

interface Box {
  readonly width: number;
  readonly height: number;
}

export function readingOf(name: string, file: Readonly<Record<string, unknown>>): Reading {
  const window = file["window"];
  if (!Array.isArray(window) || window.length !== 3) {
    throw new Error(`${name}: window is not its three values`);
  }
  const probes = new Map<string, { styles: Map<string, string>; box?: Box }>();
  for (const [probe, value] of Object.entries(isObject(file["probes"]) ? file["probes"] : {})) {
    const at = `${name}: ${probe}`;
    const fields = objectAt(value, at);
    const styled = new Map(
      Object.entries(objectAt(fields["styles"], `${at}: styles`)).map(([property, v]) => [
        property,
        textAt(v, `${at}: ${property}`),
      ]),
    );
    const box = fields["box"];
    if (box === undefined) {
      probes.set(probe, { styles: styled });
    } else {
      const { width, height } = objectAt(box, `${at}: box`);
      probes.set(probe, {
        styles: styled,
        box: { width: numberAt(width, `${at}: box's width`), height: numberAt(height, `${at}: box's height`) },
      });
    }
  }
  const tokens = new Map(
    Object.entries(isObject(file["tokens"]) ? file["tokens"] : {}).map(([token, value]) => [
      token,
      textAt(value, `${name}: ${token}`),
    ]),
  );
  return {
    name,
    path: textAt(file["path"], `${name}: path`),
    browser: textAt(file["browser"], `${name}: browser`),
    date: textAt(file["date"], `${name}: date`),
    width: numberAt(window[0], `${name}: window's width`),
    probes,
    tokens,
  };
}

// what reader.js takes for a field that a probe does not have
const probeDefaults = { nth: 0, up: 0 };

// the digest of what each probe is read by, its fields but its name; the path and the window's width are in the record
export function readBy(probes: readonly Probe[]): Record<string, string> {
  return Object.fromEntries(probes.map(({ name, ...fields }) => [name, digestOf(saidOf(fields, probeDefaults))]));
}

export function pageRecord(
  reading: Reading,
  probes: ReadonlySet<string>,
  digests: Readonly<Record<string, string>>,
): string {
  const names = [...probes].toSorted();
  const unread = names.find((name) => !reading.probes.has(name));
  if (unread !== undefined) {
    throw new Error(`asc(${ident(reading.name)}, "${unread}"): the ${reading.name} page's result has no such probe`);
  }
  const lines = [
    `// Code generated by node reference/asc/probe.ts from App Store Connect's ${reading.name} page: the probes a look table or a sweep reads. DO NOT EDIT.`,
    'import type { AscPage } from "../../../browser/harness/record.ts";',
    "",
    `export const ${ident(reading.name)} = {`,
    `  file: ${JSON.stringify(`reference/asc/records/${reading.name}.ts`)},`,
    `  name: ${JSON.stringify(reading.name)},`,
    `  path: ${JSON.stringify(reading.path)},`,
    `  browser: ${JSON.stringify(reading.browser)},`,
    `  date: ${JSON.stringify(reading.date)},`,
    `  width: ${String(reading.width)},`,
    `  readBy: ${readByText("  ", digests, names)},`,
    "  probes: {",
  ];
  for (const [name, probe] of names.flatMap((one) => {
    const read = reading.probes.get(one);
    return read === undefined ? [] : [[one, read] as const];
  })) {
    lines.push(`    ${tsKey(name)}: {`, `      styles: ${stylesText("      ", probe.styles)},`);
    if (probe.box !== undefined) {
      lines.push(`      box: { width: ${String(probe.box.width)}, height: ${String(probe.box.height)} },`);
    }
    lines.push("    },");
  }
  lines.push("  },", "} as const satisfies AscPage;", "");
  return lines.join("\n");
}

// the literals, a token's name or a beginning that ends in "-", that none of the tokens answers
export function lacked(tokens: readonly string[], literals: ReadonlySet<string>): string[] {
  return [...literals].filter((literal) =>
    literal.endsWith("-") ? !tokens.some((token) => token.startsWith(literal)) : !tokens.includes(literal),
  );
}

export function tokensRecord(reading: Reading, literals: ReadonlySet<string>): string | undefined {
  const prefixes = [...literals].filter((literal) => literal.endsWith("-"));
  const read = [...reading.tokens].map(([token, value]) => [token.replace(/^--tb-/, ""), value] as const);
  const lacking = lacked(
    read.map(([token]) => token),
    literals,
  );
  if (lacking.length > 0) {
    throw new Error(
      lacking
        .map((literal) =>
          literal.endsWith("-")
            ? `token("${literal}"): no token of the reading begins --tb-${literal}: name another beginning where it is called`
            : `"${literal}", which a tb(tokens, { … }) or a token("${literal}") names: the reading has no --tb-${literal}: name another there, or write the value of a tb() as kit(reason, { … })`,
        )
        .join("\n"),
    );
  }
  const named = read.filter(([token]) => literals.has(token) || prefixes.some((prefix) => token.startsWith(prefix)));
  if (named.length === 0) {
    return undefined;
  }
  return [
    "// Code generated by node reference/asc/probe.ts from App Store Connect's toolkit: the tokens a look table or a sweep names. DO NOT EDIT.",
    'import type { AscTokens } from "../../../browser/harness/record.ts";',
    "",
    "export const tokens = {",
    '  file: "reference/asc/records/tokens.ts",',
    `  browser: ${JSON.stringify(reading.browser)},`,
    `  date: ${JSON.stringify(reading.date)},`,
    "  tokens: {",
    ...named.map(([token, value]) => valueLine("    ", token, value)),
    "  },",
    "} as const satisfies AscTokens;",
    "",
  ].join("\n");
}

export function recordOf(
  name: string,
  spec: Spec,
  file: unknown,
  reads: Reads,
  dir: string,
): {
  readonly pass: boolean;
  readonly lines: string[];
  readonly record?: { readonly path: string; readonly text: string };
} {
  if (!isObject(file)) {
    throw new Error(`${name}: what the page handed back is no object`);
  }
  const verdict = verify(name, spec, file);
  if ("fails" in verdict) {
    return { pass: false, lines: verdict.fails.map((fail) => `FAIL ${name}: ${fail}`) };
  }
  const reading = readingOf(name, file);
  const probes = reads.asc.get(ident(name));
  const text =
    "tokens" in spec ? tokensRecord(reading, reads.tokens) : probes && pageRecord(reading, probes, readBy(spec.probes));
  if (text === undefined) {
    return { pass: true, lines: [verdict.ok, `${name}: no look table or sweep reads it: nothing written`] };
  }
  return {
    pass: true,
    lines: [verdict.ok],
    record: { path: join(dir, `${"tokens" in spec ? "tokens" : name}.ts`), text },
  };
}

export function save(name: string, spec: Spec, file: unknown, reads: Reads, dir: string): Ended {
  const { pass, lines, record } = recordOf(name, spec, file, reads, dir);
  if (record === undefined) {
    return { pass, lines };
  }
  writeRecord(record.path, record.text);
  return { pass, lines: [...lines, `${name}: wrote ${record.path}`] };
}
