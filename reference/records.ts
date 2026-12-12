// A probe writes only what a reader reads: the toolkit's tokens a tb() call's values or a token() call names; a
// token() name ending in "-" reads every token it starts.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { format, resolveConfig } from "prettier";

export interface Reads {
  readonly apple: Map<string, Set<string>>;
  readonly asc: Map<string, Set<string>>;
  readonly tokens: Set<string>;
}

const importLine = /import \{([^}]*)\} from "([^"]*)"/g;
const recordCall = /record\(\s*(\w+),\s*"([^"]+)"/g;
const ascCall = /asc\(\s*(\w+),\s*"([^"]+)"/g;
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
    tokens: new Set<string>(),
    asc: new Set<string>(),
    live: new Set<string>(),
  };
  for (const [, names = "", path = ""] of text.matchAll(importLine)) {
    const source = (["apple", "tokens", "asc", "live"] as const).find((key) => from[key].test(path));
    if (source !== undefined) {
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
  const harness = join(root, "test", "harness");
  for (const dir of ["components", "test"]) {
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

// formattedAs: the repository path a record written outside the repository is copied to, whose prettier config it takes
export async function writeRecord(path: string, text: string, formattedAs: string = path): Promise<void> {
  const options = await resolveConfig(formattedAs);
  writeFileSync(path, await format(text, { ...options, filepath: formattedAs }));
}
