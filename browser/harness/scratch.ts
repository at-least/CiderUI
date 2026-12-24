import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface Ending {
  after: (remove: () => void) => void;
}

export function scratchDirectory(of: Ending, prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  of.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  return dir;
}

export function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process is there, another user's
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

// each entry is named for the run that made it, by its pid alone or with more after a dash
export function removeLeftBehind(cache: string): void {
  for (const entry of existsSync(cache) ? readdirSync(cache) : []) {
    // no pid is 0, which process.kill takes for the caller's own group, always there
    const pid = /^([1-9]\d*)(?:-|$)/.exec(entry)?.[1];
    if (pid === undefined || !isRunning(Number(pid))) {
      rmSync(join(cache, entry), { recursive: true, force: true });
    }
  }
}

// removes the files of a folder but the newest, by when each was written
export function keepNewest(folder: string, count: number): void {
  const older = readdirSync(folder)
    .map((name) => join(folder, name))
    .map((path) => ({ path, written: statSync(path).mtimeMs }))
    .toSorted((a, b) => b.written - a.written)
    .slice(count);
  for (const { path } of older) {
    rmSync(path);
  }
}
