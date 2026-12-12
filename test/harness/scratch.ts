import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface Ending {
  after(remove: () => void): void;
}

// removed when its test ends, pass or fail: of is the test's context, or node:test's after for a file's own
export function scratchDirectory(of: Ending, prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  of.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  return dir;
}
