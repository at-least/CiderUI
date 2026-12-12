import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { readParts, root, readThemeParts } from "./parts.ts";
import { PlannedLook } from "./plan.ts";
import type { PlannedCase } from "./plan.ts";

export type Parts = "every part" | readonly [string, ...string[]];

export function readLookFiles(names: Parts): string[] {
  const all = [
    ...readParts().map((part) => ({ name: part.name, dir: part.dir })),
    ...readThemeParts().map((name) => ({ name, dir: `test/zola/${name}` })),
  ];
  if (names === "every part") {
    return all.map((part) => join(root, part.dir, `${part.name}.look.ts`));
  }
  const unknown = names.filter((name) => !all.some((part) => part.name === name));
  if (unknown.length > 0) {
    throw new Error(
      `no part ${unknown.join(", ")}: a part is a directory of components/site, components/console or, the Zola theme's, test/zola`,
    );
  }
  return all.filter((part) => names.includes(part.name)).map((part) => join(root, part.dir, `${part.name}.look.ts`));
}

// Playwright's -g reads "<project> <file> <describe> <title>": the file before the name and the space after it keep
// out a part whose name ends or starts with this one's (btn's and console-btn's)
export function partsPattern(names: readonly [string, ...string[]]): string {
  readLookFiles(names);
  return `look\\.spec\\.ts (${names.join("|")}) `;
}

export async function tableOf(file: string): Promise<PlannedLook> {
  const module: unknown = await import(pathToFileURL(file).href);
  const table: unknown = typeof module === "object" && module !== null ? Reflect.get(module, "table") : undefined;
  if (!(table instanceof PlannedLook)) {
    throw new Error(
      `${relative(root, file)} exports no table: write export const table = look(import.meta.dirname, [...])`,
    );
  }
  return table;
}

export async function tables(names: Parts): Promise<PlannedLook[]> {
  const found: PlannedLook[] = [];
  for (const file of readLookFiles(names)) {
    found.push(await tableOf(file));
  }
  return found;
}

export function caseTitle(table: PlannedLook, testCase: PlannedCase): string {
  return `${table.part} ${testCase.name}`;
}
