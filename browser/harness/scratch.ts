import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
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

// whether a process has the pid, one too that has ended and that its parent has not collected yet
export function hasProcess(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process is there, another user's
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

// whether the process still does something, which one that has ended does not, collected or not. macOS has no /proc, so
// there one that has ended is said to run until its parent collects it
export function isRunning(pid: number): boolean {
  if (!hasProcess(pid)) {
    return false;
  }
  if (process.platform !== "linux") {
    return true;
  }
  try {
    // the state stands after the program's name, which is in parentheses and may hold one itself: Z has ended, X is going
    const stat = readFileSync(`/proc/${String(pid)}/stat`, "utf8");
    return !/^[ZX]/.test(stat.slice(stat.lastIndexOf(")") + 2));
  } catch (error) {
    // collected since it was asked for: before the file was opened, or before it was read
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ESRCH")) {
      return false;
    }
    throw error;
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
