// scripts/dist.ts builds each on the host: the image runs no Tailwind of its own.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { withoutComments } from "./css.ts";
import { root } from "./parts.ts";

function kitEntry(imports: readonly string[], classes: string): string {
  return [
    `@import "tailwindcss" source(none);`,
    `@source inline(${JSON.stringify(classes)});`,
    ...imports.map((sheet) => `@import ${JSON.stringify(join(root, sheet))};`),
    "",
  ].join("\n");
}

// a site's own sheet as README.md tells it (`browser/docs/readme.test.ts` builds README's own entry)
function ownEntry(classes: string): string {
  return [
    `@import ${JSON.stringify(join(root, "styles", "utilities.css"))};`,
    `@source inline(${JSON.stringify(classes)});`,
    "",
  ].join("\n");
}

export function utilities(css: string): string[] {
  return [...withoutComments(css).matchAll(/@utility (cui-[\w-]+)/g)].map(([, name = ""]) => name);
}

export function readUtilities(sheet: string): string[] {
  return utilities(readFileSync(join(root, sheet), "utf8"));
}

export function readTypeClasses(): string[] {
  return readUtilities("styles/type.css");
}

type SweepSheet = "type" | "kit" | "own" | "breakpoints" | "padding";

export function readSweepEntries(): Record<SweepSheet, string> {
  return {
    // the type's classes, a variant of a rung and a utility over one (browser/type/)
    type: kitEntry(
      ["styles/index.css", "styles/type.css"],
      [...readTypeClasses(), "lg:cui-headline-elevated", "text-[20px]"].join(" "),
    ),
    // the base, the site set's slots, the dark variant and the breakpoints (browser/page/)
    kit: kitEntry(
      ["styles/index.css", "styles/site.css"],
      "dark:underline outline-none md:underline lg:underline xl:underline bg-secondary bg-error text-alt bg-alt font-sans",
    ),
    // a site's own colors, spinner and dark variant (browser/page/)
    own: ownEntry(
      "text-body text-secondary text-error bg-page bg-alt border border-t border-border border-divider text-link animate-spin dark:underline",
    ),
    // every breakpoint Tailwind names, of which the kit's alone are built (browser/page/)
    breakpoints: ownEntry("sm:underline md:underline lg:underline xl:underline 2xl:underline"),
    // a utility over a part, and at the kit's breakpoint (browser/assets/)
    padding: ownEntry("px-8 md:px-8"),
  };
}

export const sweepDir = join(root, "node_modules", ".cache", "ciderui-sweeps");

export function sweepSheet(name: SweepSheet): string {
  const path = join(sweepDir, `${name}.css`);
  if (!existsSync(path)) {
    throw new Error(`${path} is not built: npm run dist builds the sweeps' sheets (npm run pw runs it first)`);
  }
  return readFileSync(path, "utf8");
}
