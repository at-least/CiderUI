import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

// outside every checkout: npm ci empties node_modules, and a merged worktree is removed
const recordsDir = join(homedir(), "Library", "Caches", "ciderui");
export const gateRecord = join(recordsDir, "gate.jsonl");
export const safariRecord = join(recordsDir, "safari.jsonl");

export function appendRecord(path: string, line: object): void {
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, `${JSON.stringify(line)}\n`);
  } catch (error) {
    throw new Error(
      `the run's record was not written to ${path}: ${error instanceof Error ? error.message : String(error)}: make ${dirname(path)} a directory this user writes, then run again`,
      { cause: error },
    );
  }
}
