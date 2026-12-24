// The packages package-lock.json pins, installed by `npm ci` where node_modules holds others or none, as in a fresh
// worktree: every check and step of the gate past this one reads them. OneGate's standard installs them too, but a run
// skips it on files that met it already, as in another worktree. What node_modules holds is npm's to say, by the install
// it would make, so one changed by hand under an unchanged lockfile is told from the lockfile's.
import { root } from "../browser/harness/parts.ts";
import { endOf, outputOf } from "./programs.ts";
import { refuseWords } from "./words.ts";

interface Package {
  readonly name: string;
  readonly version: string;
}

function isPackage(value: unknown): value is Package {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "version" in value &&
    typeof value.version === "string"
  );
}

const nameOf = (value: unknown): string =>
  isPackage(value) ? `${value.name} ${value.version}` : `a package npm names ${JSON.stringify(value)}`;

// each package npm would add, change or remove, by name
function plannedIn(answer: unknown): string[] {
  const listed = (key: string): readonly unknown[] => {
    const list: unknown = typeof answer === "object" && answer !== null ? Reflect.get(answer, key) : undefined;
    if (!Array.isArray(list)) {
      throw new Error(
        `packages: npm install --dry-run --json has no list "${key}": npm changed its form; read it and match it in scripts/packages.ts`,
      );
    }
    return list;
  };
  return [
    ...listed("add").map((one) => `${nameOf(one)} is missing`),
    ...listed("change").map((one) => {
      const [from, to] = ["from", "to"].map((side) =>
        nameOf(typeof one === "object" && one !== null ? Reflect.get(one, side) : undefined),
      );
      return `${String(from)} stands in the place of ${String(to)}`;
    }),
    ...listed("remove").map((one) => `${nameOf(one)} is in no lockfile`),
  ].toSorted();
}

function answerOf(called: string, printed: string): unknown {
  try {
    return JSON.parse(printed);
  } catch (error) {
    throw new Error(`packages: ${called} printed what is no JSON: ${printed.trim()}`, { cause: error });
  }
}

const shown = 5;

// how node_modules differs from what package-lock.json pins, or nothing
function difference(checkout: string): string {
  // what npm's cache holds is asked of no registry; what it lacks is fetched into it, as the tarball of a package that
  // bundles others, which npm opens to plan and which npm ci caches on no system but the package's own
  const words = ["install", "--dry-run", "--prefer-offline", "--json", "--no-audit", "--no-fund"];
  const called = `npm ${words.join(" ")}`;
  const { status, stdout, stderr } = endOf("packages", "npm", words, { cwd: checkout });
  if (status !== 0) {
    // npm ci would empty node_modules first and fail for the same reason
    throw new Error(
      `packages: ${called} could not compare node_modules with package-lock.json, and nothing was installed: ${stderr.trim()}`,
    );
  }
  const planned = plannedIn(answerOf(called, stdout));
  const more = planned.length - shown;
  return [...planned.slice(0, shown), ...(more > 0 ? [`${String(more)} more`] : [])].join(", ");
}

export function installLocked(checkout: string, install: () => void): string {
  const differs = difference(checkout);
  if (differs === "") {
    return "packages: node_modules holds what package-lock.json pins, nothing installed";
  }
  console.log(`packages: node_modules is not package-lock.json's: ${differs}: installing by npm ci`);
  install();
  return "packages: node_modules installed from package-lock.json";
}

if (import.meta.main) {
  try {
    refuseWords(
      process.argv.slice(2),
      "node scripts/packages.ts with none, and it installs what package-lock.json pins",
    );
    const install = (): void => {
      outputOf("packages", "npm", ["ci", "--no-audit", "--no-fund"], { cwd: root, shows: "everything" });
    };
    console.log(installLocked(root, install));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
