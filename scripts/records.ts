// one JSON line a run, in a file a later reader greps: which run covered a commit, and why one failed
import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

// per machine and outside every checkout: npm ci empties node_modules, and a worktree is removed once it is merged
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
