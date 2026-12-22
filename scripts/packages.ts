// The packages package-lock.json pins, installed by `npm ci` where node_modules was installed from another lockfile or
// none, as in a fresh worktree: every check and step of the gate past this one reads them. OneGate's standard installs
// them too, but a run skips it on files that met it already, as in another worktree. The lockfile they were installed
// from is kept beside them, so an unchanged one installs nothing.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../browser/harness/parts.ts";
import { refuseWords } from "./words.ts";

export function installLocked(checkout: string, install: () => number): string {
  const lock = readFileSync(join(checkout, "package-lock.json"), "utf8");
  const installedFrom = join(checkout, "node_modules", ".ciderui-installed-from-package-lock.json");
  if (existsSync(installedFrom) && readFileSync(installedFrom, "utf8") === lock) {
    return "packages: node_modules is package-lock.json's already, nothing installed";
  }
  const status = install();
  if (status !== 0) {
    throw new Error(`packages: npm ci ended with ${String(status)}: mend what it printed above`);
  }
  writeFileSync(installedFrom, lock);
  return "packages: node_modules installed from package-lock.json";
}

if (import.meta.main) {
  try {
    refuseWords(
      process.argv.slice(2),
      "node scripts/packages.ts with none, and it installs what package-lock.json pins",
    );
    const install = (): number =>
      spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: root, stdio: "inherit" }).status ?? 1;
    console.log(installLocked(root, install));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
