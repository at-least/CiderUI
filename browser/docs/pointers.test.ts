import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { test } from "node:test";
import { sheetFiles } from "../harness/document.ts";
import { drawnNames } from "../harness/lint.ts";
import { ignoredDirs, root, sets } from "../harness/parts.ts";

// `go` stays: a document naming a .go path names what is gone
const pathExtension = String.raw`\.(?:md|css|go|mjs|js|json|html|swift|yml|ts|sh|toml|txt)`;
const backtickedPath = new RegExp("`([\\w./@*-]+(?:" + pathExtension + "|/))`", "g");
const repositoryPath = new RegExp(
  String.raw`(?:^|[^\w./-])((?:components|reference|scripts|browser|styles|docs|Sources|Plugins|Tests|test|go|swift)/[\w./-]*` +
    pathExtension +
    String.raw`)\b`,
  "gm",
);
const designCite = /(TypedHTML(?:'s)? )?\b([Dd]ecision|[Rr]ule)s? (\d{1,3}(?:(?:, | and )\d{1,3}\b)*)/g;
const namedClass = /(?:^|[^\w/-])(cui-[a-z][\w-]*)(\*?)/g;
const numberedItem = /^(\d+)\. \*\*(Withdrawn)?/gm;

// read from the tree, not git: a file not yet added counts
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

interface Clause {
  readonly text: string;
  readonly withdrawn: boolean;
}

// what stands between two of a sentence's marks or parentheses, withdrawn where it says so itself: a decision in force is
// one line, however long, and one of its clauses may say what another decision was. A decision that opens **Withdrawn is
// withdrawn whole, up to a blank line, a heading or the next
function clausesOf(text: string): Clause[] {
  let withdrawnItem = false;
  return text.split("\n").flatMap((line) => {
    if (line.trim() === "" || line.startsWith("#")) {
      withdrawnItem = false;
    } else if (/^\d+\. /.test(line)) {
      withdrawnItem = /^\d+\. \*\*Withdrawn/.test(line);
    }
    return line
      .split(/[();:]|\.(?=\s|$)/)
      .map((clause) => ({ text: clause, withdrawn: withdrawnItem || /withdrawn/i.test(clause) }));
  });
}

interface DesignCounts {
  readonly decisions: ReadonlySet<number>;
  readonly rules: number;
  readonly withdrawn: readonly number[];
}

function staleCites(text: string, counts: DesignCounts): string[] {
  const stale: string[] = [];
  for (const clause of clausesOf(text)) {
    for (const [whole, typedHTML, kind = "", numbers = ""] of clause.text.matchAll(designCite)) {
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
        if (!held || (isDecision && counts.withdrawn.includes(n) && !clause.withdrawn)) {
          stale.push(whole);
        }
      }
    }
  }
  return stale;
}

function staleClasses(text: string, classes: ReadonlySet<string>): string[] {
  const stale: string[] = [];
  for (const clause of clausesOf(text)) {
    if (clause.withdrawn) {
      continue;
    }
    for (const [, name = "", star = ""] of clause.text.matchAll(namedClass)) {
      const held = star === "" ? classes.has(name) : [...classes].some((each) => each.startsWith(name));
      if (!held) {
        stale.push(name + star);
      }
    }
  }
  return stale;
}

// decision 116
function kitClasses(): Set<string> {
  return new Set(
    [...sets, "zola" as const]
      .flatMap(sheetFiles)
      .flatMap((sheet) => drawnNames(readFileSync(join(root, sheet), "utf8"), sheet)),
  );
}

test("a stale path is found once, a glob's star within one directory, and what is there passes", () => {
  const exists = new Set(["a/here.css", "here.css", "b/c/deep.css"]);
  const names = new Set(["elsewhere.html"]);
  assert.deepEqual(
    stalePaths(
      "a/doc.md",
      "`here.css` `elsewhere.html` `/v/url.css` `pkg@1/x.js` `gone.css` `gone.css` `a/gone/` `*.css` `a/*.css` `gone/*.css` `b/*.css` browser/gone.mjs",
      names,
      exists,
    ),
    ["gone.css", "a/gone/", "gone/*.css", "b/*.css", "browser/gone.mjs"],
  );
  assert.deepEqual(
    stalePaths("a/code.ts", "`gone.css`", names, exists),
    [],
    "outside a document a backticked name is code",
  );
});

test("a cite of a decision or rule DESIGN.md does not hold, or of one withdrawn in a clause not saying so, is found", () => {
  assert.deepEqual(
    staleCites(
      "decision 3\nrule 2\ndecision 25, 2026-11-06\nrule 15\nrule 0\nsee decision 7\ndecisions 7 and 8 withdrawn\nTypedHTML decision 40\ndecision 100\nTypedHTML's decision 3\n",
      { decisions: new Set([...Array.from({ length: 24 }, (_, i) => i + 1), 100]), rules: 14, withdrawn: [7] },
    ),
    ["decision 25", "rule 15", "rule 0", "decision 7", `TypedHTML's decision 3 (write "TypedHTML decision")`],
  );
});

test("a decision in force that says another is withdrawn is read, but for the clause that says it, and one withdrawn is not", () => {
  const design = [
    "6. **In force** (decision 7 withdrawn, and half of decision 7): `cui-gone`, as decision 7 says. The `cui-old` withdrawn; `cui-tile`.",
    "   Its second line names `cui-docs`.",
    "7. **Withdrawn by decision 6**: `cui-gone`; as decision 7 said.",
    "   Its second line names `cui-gone`, of decision 7.",
    "",
    "Prose after it names `cui-late`.",
  ].join("\n");
  assert.deepEqual(staleClasses(design, new Set(["cui-pill-button"])), [
    "cui-gone",
    "cui-tile",
    "cui-docs",
    "cui-late",
  ]);
  assert.deepEqual(staleCites(design, { decisions: new Set([6, 7]), rules: 1, withdrawn: [7] }), ["decision 7"]);
});

test("a class the kit does not hold is found, a name ending * any class it starts, a clause saying withdrawn passed", () => {
  assert.deepEqual(
    staleClasses(
      "`cui-pill-button` `cui-pill-button-*` `--cui-gone` `cui-tile` `cui-docs-*`\n`cui-gone` withdrawn\n",
      new Set(["cui-pill-button", "cui-pill-button-icon"]),
    ),
    ["cui-tile", "cui-docs-*"],
  );
});

test("decision 105 names every probe under reference/, a program there run by hand", () => {
  const design = readFileSync(join(root, "DESIGN.md"), "utf8");
  const decision = design.split("\n").find((line) => line.startsWith("105. ")) ?? "";
  const probes = repositoryFiles("reference").filter(
    (file) => /\.[jt]s$/.test(file) && readFileSync(join(root, file), "utf8").includes("import.meta.main"),
  );
  assert.ok(probes.length > 0, "no file under reference/ is a program");
  assert.deepEqual(
    probes.filter((file) => !decision.includes(`\`${file}\``)),
    [],
    "decision 105 in DESIGN.md names no such probe: say there whose records a check reads",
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
      file === "browser/docs/pointers.test.ts" ||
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
