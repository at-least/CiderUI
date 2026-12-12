import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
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

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process is there, another user's
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

// what a run cut off before its cleanup left in dir, each entry named <pid>-...: a run's still going stay
export function removeLeftBehind(cache: string): void {
  for (const entry of existsSync(cache) ? readdirSync(cache) : []) {
    const pid = Number(entry.split("-")[0]);
    if (!Number.isInteger(pid) || !isRunning(pid)) {
      rmSync(join(cache, entry), { recursive: true, force: true });
    }
  }
}
