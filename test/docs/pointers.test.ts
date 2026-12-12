import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { test } from "node:test";
import { root, sets } from "../harness/parts.ts";

// `go` stays: a document naming a .go path names what is gone
const pathExtension = String.raw`\.(?:md|css|go|mjs|js|json|html|swift|yml|ts|sh|toml|txt)`;
const backtickedPath = new RegExp("`([\\w./@*-]+(?:" + pathExtension + "|/))`", "g");
const repositoryPath = new RegExp(
  String.raw`(?:^|[^\w./-])((?:components|reference|scripts|test|go|swift)/[\w./-]*` + pathExtension + String.raw`)\b`,
  "gm",
);
const designCite = /(TypedHTML(?:'s)? )?\b([Dd]ecision|[Rr]ule)s? (\d{1,3}(?:(?:, | and )\d{1,3}\b)*)/g;
const namedClass = /(?:^|[^\w/-])(cui-[a-z][\w-]*)(\*?)/g;
const numberedItem = /^(\d+)\. \*\*(Withdrawn)?/gm;

// the directories .gitignore names: built, installed, or another checkout's (.claude/worktrees)
const ignoredDirs = new Set(["node_modules", ".build", ".swiftpm", ".git", "test-results", "worktrees"]);

// the repository's files, the untracked among them before git add, read from the tree
function repositoryFiles(dir = ""): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = posix.join(dir, entry.name);
    if (!entry.isDirectory()) {
      return [path];
    }
    return ignoredDirs.has(entry.name) ? [] : repositoryFiles(path);
  });
}

function globMatches(pattern: string, names: Iterable<string>): boolean {
  const source = pattern
    .split("*")
    .map((part) => part.replaceAll(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^/]*");
  const matcher = new RegExp(`^${source}$`);
  for (const name of names) {
    if (matcher.test(name)) {
      return true;
    }
  }
  return false;
}

// a path a file names that is not there, each once
function stalePaths(file: string, text: string, names: ReadonlySet<string>, exists: ReadonlySet<string>): string[] {
  const stale: string[] = [];
  const check = (target: string): void => {
    if (target.startsWith("/") || target.includes("@")) {
      return;
    }
    const clean = target.replace(/\/$/, "");
    const beside = posix.join(posix.dirname(file), clean);
    const fromRoot = posix.normalize(clean);
    const held = clean.includes("*")
      ? globMatches(beside, exists) || globMatches(fromRoot, exists)
      : exists.has(beside) || exists.has(fromRoot) || (!clean.includes("/") && names.has(clean));
    if (!held && !stale.includes(target)) {
      stale.push(target);
    }
  };
  if (file.endsWith(".md")) {
    for (const [, target = ""] of text.matchAll(backtickedPath)) {
      check(target);
    }
  }
  for (const [, target = ""] of text.matchAll(repositoryPath)) {
    check(target);
  }
  return stale;
}

interface DesignCounts {
  // the numbers DESIGN.md's decisions hold: a cite names one of them
  readonly decisions: ReadonlySet<number>;
  readonly rules: number;
  readonly withdrawn: readonly number[];
}

// a cite of a decision or rule DESIGN.md does not hold, or of a withdrawn decision on a line that does not say so
function staleCites(text: string, counts: DesignCounts): string[] {
  const stale: string[] = [];
  for (const line of text.split("\n")) {
    const saysWithdrawn = line.toLowerCase().includes("withdrawn");
    for (const [whole, typedHTML, kind = "", numbers = ""] of line.matchAll(designCite)) {
      // TypedHTML's DESIGN.md, not this one, cited in one form so that none is read as this one's
      if (typedHTML === "TypedHTML's ") {
        stale.push(`${whole} (write "TypedHTML decision")`);
      }
      if (typedHTML !== undefined) {
        continue;
      }
      const isDecision = kind.toLowerCase() === "decision";
      for (const [digits] of numbers.matchAll(/\d+/g)) {
        const n = Number(digits);
        const held = isDecision ? counts.decisions.has(n) : n >= 1 && n <= counts.rules;
        if (!held || (isDecision && counts.withdrawn.includes(n) && !saysWithdrawn)) {
          stale.push(whole);
        }
      }
    }
  }
  return stale;
}

// a class a line names that the kit does not hold (a name ending * any class it starts); a line saying withdrawn names
// what went
function staleClasses(text: string, classes: ReadonlySet<string>): string[] {
  const stale: string[] = [];
  for (const line of text.split("\n")) {
    if (line.toLowerCase().includes("withdrawn")) {
      continue;
    }
    for (const [, name = "", star = ""] of line.matchAll(namedClass)) {
      const held = star === "" ? classes.has(name) : [...classes].some((each) => each.startsWith(name));
      if (!held) {
        stale.push(name + star);
      }
    }
  }
  return stale;
}

// every cui- class of the two built sheets and the Zola theme's (its own parts', decision 116)
function kitClasses(): Set<string> {
  return new Set(
    [...sets.map((set) => `dist/${set}.css`), "zola/static/ciderui-zola.css"].flatMap((sheet) =>
      [...readFileSync(join(root, sheet), "utf8").matchAll(/\.(cui-[\w-]+)/g)].map(([, name = ""]) => name),
    ),
  );
}

test("a stale path is found once, a glob's star within one directory, and what is there passes", () => {
  const exists = new Set(["a/here.css", "here.css", "b/c/deep.css"]);
  const names = new Set(["elsewhere.html"]);
  assert.deepEqual(
    stalePaths(
      "a/doc.md",
      "`here.css` `elsewhere.html` `/v/url.css` `pkg@1/x.js` `gone.css` `gone.css` `a/gone/` `*.css` `a/*.css` `gone/*.css` `b/*.css` test/gone.mjs",
      names,
      exists,
    ),
    ["gone.css", "a/gone/", "gone/*.css", "b/*.css", "test/gone.mjs"],
  );
  assert.deepEqual(
    stalePaths("a/code.ts", "`gone.css`", names, exists),
    [],
    "outside a document a backticked name is code",
  );
});

test("a cite of a decision or rule DESIGN.md does not hold, or of one withdrawn on a line not saying so, is found", () => {
  assert.deepEqual(
    staleCites(
      "decision 3\nrule 2\ndecision 25, 2026-11-06\nrule 15\nrule 0\nsee decision 7\ndecisions 7 and 8 withdrawn\nTypedHTML decision 40\ndecision 100\nTypedHTML's decision 3\n",
      { decisions: new Set([...Array.from({ length: 24 }, (_, i) => i + 1), 100]), rules: 14, withdrawn: [7] },
    ),
    ["decision 25", "rule 15", "rule 0", "decision 7", `TypedHTML's decision 3 (write "TypedHTML decision")`],
  );
});

test("a class the kit does not hold is found, a name ending * any class it starts, a line saying withdrawn passed", () => {
  assert.deepEqual(
    staleClasses(
      "`cui-btn` `cui-btn-*` `--cui-gone` `cui-tile` `cui-docs-*`\n`cui-gone` withdrawn\n",
      new Set(["cui-btn", "cui-btn-icon"]),
    ),
    ["cui-tile", "cui-docs-*"],
  );
});

test("README.md is the one README: an agent's document takes another name", () => {
  assert.deepEqual(
    repositoryFiles().filter((file) => posix.basename(file) === "README.md" && file !== "README.md"),
    [],
  );
});

test("every path a document or a comment names exists, every cite is DESIGN.md's, every class it names the kit's", () => {
  const design = readFileSync(join(root, "DESIGN.md"), "utf8");
  const decisionsAt = design.indexOf("## Decisions");
  const rulesAt = design.indexOf("## Rules");
  const tokensAt = design.indexOf("## The token contract");
  assert.ok(
    decisionsAt >= 0 && rulesAt >= 0 && tokensAt >= 0,
    "DESIGN.md lost a heading this test finds its numbers by",
  );
  const items = [...design.slice(decisionsAt).matchAll(numberedItem)];
  const counts: DesignCounts = {
    decisions: new Set(items.map(([, n = ""]) => Number(n))),
    rules: [...design.slice(rulesAt, tokensAt).matchAll(numberedItem)].length,
    withdrawn: items.filter(([, , withdrawn]) => withdrawn !== undefined).map(([, n = ""]) => Number(n)),
  };
  assert.ok(
    counts.decisions.size > 0 && counts.rules > 0 && counts.withdrawn.length > 0,
    `read ${String(counts.decisions.size)} decisions, ${String(counts.rules)} rules, ${String(counts.withdrawn.length)} withdrawn from DESIGN.md`,
  );
  const files = repositoryFiles();
  const names = new Set(files.map((file) => posix.basename(file)));
  const exists = new Set<string>();
  for (const file of files) {
    for (let at = file; at !== "."; at = posix.dirname(at)) {
      exists.add(at);
    }
  }
  const classes = kitClasses();
  const problems: string[] = [];
  for (const file of files) {
    if (
      file === "test/docs/pointers.test.ts" ||
      file.startsWith("dist/") ||
      file.includes("/results/") ||
      file.includes("/records/") ||
      ![".md", ".css", ".js", ".swift", ".sh", ".ts"].includes(posix.extname(file))
    ) {
      continue;
    }
    const text = readFileSync(join(root, file), "utf8");
    for (const path of stalePaths(file, text, names, exists)) {
      problems.push(`${file} names ${path}, which does not exist`);
    }
    for (const cite of staleCites(text, counts)) {
      problems.push(`${file} cites ${cite}: not in DESIGN.md, or withdrawn`);
    }
    if (file === "DESIGN.md" || file === "README.md") {
      for (const name of staleClasses(text, classes)) {
        problems.push(`${file} names ${name}, which the kit does not hold`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
