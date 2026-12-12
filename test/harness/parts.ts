import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dirname, "..", "..");

// .gitignore's directories; worktrees holds other checkouts (.claude/worktrees)
export const ignoredDirs: ReadonlySet<string> = new Set(["node_modules", ".build", ".swiftpm", ".git", "worktrees"]);

export const sets = ["site", "console"] as const;

export type Set = (typeof sets)[number];

interface Part {
  readonly set: Set;
  readonly name: string;
  readonly dir: string;
}

// the order a set's stylesheet imports them in, which equal-specificity rules are drawn in
export function readParts(from: string = root): Part[] {
  return sets
    .flatMap((set) =>
      readdirSync(join(from, "components", set), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => ({ set, name: entry.name, dir: `components/${set}/${entry.name}` })),
    )
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// decision 116
export function readThemeParts(): string[] {
  return readdirSync(join(root, "test", "zola"), { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(root, "test", "zola", entry.name, `${entry.name}.look.ts`)),
    )
    .map((entry) => entry.name)
    .toSorted();
}

export interface Example {
  readonly set: Set;
  readonly part: string;
  readonly id: string;
  readonly markup: string;
}

export function readExamples(from: string = root): Example[] {
  return readParts(from).flatMap((part) =>
    readdirSync(join(from, part.dir, "examples"))
      .filter((file) => file.endsWith(".html"))
      .toSorted()
      .map((file) => ({
        set: part.set,
        part: part.name,
        id: file.slice(0, -".html".length),
        markup: readFileSync(join(from, part.dir, "examples", file), "utf8"),
      })),
  );
}

interface Surface {
  readonly name: string;
  readonly open: string;
  readonly close: string;
}

export const surfaces: Readonly<Record<Set, readonly Surface[]>> = {
  site: [
    { name: "page", open: `<div class="cui-light">`, close: `</div>` },
    { name: "dark", open: `<div class="cui-dark">`, close: `</div>` },
  ],
  console: [
    { name: "page", open: `<div class="cui-console-page">`, close: `</div>` },
    // the system's dark, which the console follows: its color-scheme, as no engine but Chromium emulates one per element
    { name: "dark", open: `<div class="cui-console-page" style="color-scheme: dark">`, close: `</div>` },
    { name: "card", open: `<div class="cui-console-page"><div class="cui-console-card">`, close: `</div></div>` },
    {
      name: "card dark",
      open: `<div class="cui-console-page" style="color-scheme: dark"><div class="cui-console-card">`,
      close: `</div></div>`,
    },
  ],
};

export function framed(example: Example): string {
  return example.set === "console" ? `<div class="cui-console-page">${example.markup}</div>` : example.markup;
}

export function on(surface: Surface, example: Example): string {
  return surface.open + example.markup + surface.close;
}
