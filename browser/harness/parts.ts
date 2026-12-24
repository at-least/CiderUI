import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dirname, "..", "..");

// worktrees: .claude/worktrees holds other checkouts
export const ignoredDirs: ReadonlySet<string> = new Set(["node_modules", ".build", ".swiftpm", ".git", "worktrees"]);

export const sets = ["site", "console"] as const;

export type Set = (typeof sets)[number];

// what a page links: a set's sheet or, "zola", the Zola theme's pages' two (decision 116)
export const sheets = [...sets, "zola"] as const;

export type Sheet = (typeof sheets)[number];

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
    .toSorted((a, b) => Number(a.name > b.name) - Number(a.name < b.name));
}

// decision 116
export function readThemeParts(): string[] {
  return readdirSync(join(root, "browser", "zola"), { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(root, "browser", "zola", entry.name, `${entry.name}.look.ts`)),
    )
    .map((entry) => entry.name)
    .toSorted();
}

export interface Example {
  // whose surfaces it stands on: a Zola theme's part stands on the site set's
  readonly set: Set;
  readonly sheet: Sheet;
  readonly part: string;
  readonly id: string;
  readonly markup: string;
}

function examplesOf(from: string, dir: string, of: Pick<Example, "set" | "sheet" | "part">): Example[] {
  return readdirSync(join(from, dir, "examples"))
    .filter((file) => file.endsWith(".html"))
    .toSorted()
    .map((file) => ({
      ...of,
      id: file.slice(0, -".html".length),
      markup: readFileSync(join(from, dir, "examples", file), "utf8"),
    }));
}

export function readExamples(from: string = root): Example[] {
  return readParts(from).flatMap(({ set, name, dir }) => examplesOf(from, dir, { set, sheet: set, part: name }));
}

// what the sweeps read: the sets' examples and the Zola theme's parts'
export function readSweptExamples(): Example[] {
  return [
    ...readExamples(),
    ...readThemeParts().flatMap((part) =>
      examplesOf(root, `browser/zola/${part}`, { set: "site", sheet: "zola", part }),
    ),
  ];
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
    // the console follows the system's dark, which only Chromium emulates per element: color-scheme stands for it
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
