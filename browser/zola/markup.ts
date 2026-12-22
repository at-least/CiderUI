// Zola escapes a listing's text, so every tag here is markup; a comment is none
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../harness/parts.ts";

// decision 116
export function readSiteClasses(): ReadonlySet<string> {
  const sheets = ["dist/site.css", "zola/static/ciderui-zola.css"].map((path) =>
    readFileSync(join(root, path), "utf8"),
  );
  return new Set(sheets.flatMap((sheet) => [...sheet.matchAll(/\.(cui-[\w-]+)/g)].map(([, name = ""]) => name)));
}

const tag = /<(\/?)([a-z][a-z0-9]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const attribute = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
const referencesOne = ["for", "popovertarget", "commandfor", "form"];
const referencesMany = ["aria-labelledby", "aria-describedby", "aria-controls"];
const voids = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);
// HTML's interactive content, which neither a link nor a button may hold
const interactive = new Set(["a", "button", "select", "textarea", "input", "label", "details", "iframe", "embed"]);

// ARIA 1.2's values of the stateful attributes
const ariaValues: Readonly<Record<string, readonly string[]>> = {
  "aria-checked": ["false", "mixed", "true"],
  "aria-current": ["date", "false", "location", "page", "step", "time", "true"],
  "aria-disabled": ["false", "true"],
  "aria-expanded": ["false", "true"],
  "aria-invalid": ["false", "grammar", "spelling", "true"],
  "aria-pressed": ["false", "mixed", "true"],
  "aria-selected": ["false", "true"],
  "aria-sort": ["ascending", "descending", "none", "other"],
};

export function markupProblems(html: string, classes: ReadonlySet<string>): string[] {
  const markup = html.replaceAll(/<!--[\s\S]*?-->/g, "");
  const problems: string[] = [];
  const ids = new Map<string, number>();
  const references: [string, string][] = [];
  const open: string[] = [];
  let mains = 0;
  for (const [whole = "", closing = "", rawName = "", attributes = ""] of markup.matchAll(tag)) {
    const name = rawName.toLowerCase();
    const at = whole.slice(0, 80);
    if (closing !== "") {
      const index = open.lastIndexOf(name);
      if (index >= 0) {
        open.splice(index);
      }
      continue;
    }
    const outer = interactive.has(name) ? open.find((each) => each === "a" || each === "button") : undefined;
    if (outer !== undefined || (name === "label" && open.includes("label"))) {
      problems.push(`${at}: a <${name}> inside a <${outer ?? "label"}>`);
    }
    if (name === "main") {
      mains += 1;
    }
    const seen = new Set<string>();
    for (const [, rawKey = "", double, single, bare] of attributes.matchAll(attribute)) {
      const key = rawKey.toLowerCase();
      const value = double ?? single ?? bare ?? "";
      if (seen.has(key)) {
        problems.push(`${at}: ${key} is written twice`);
      }
      seen.add(key);
      const legal = ariaValues[key];
      if (legal !== undefined && !legal.includes(value)) {
        problems.push(`${at}: ${key}="${value}" is none of ${legal.join(", ")}`);
      }
      if (key === "class") {
        for (const word of value.split(/\s+/).filter((each) => each.startsWith("cui-"))) {
          if (!classes.has(word)) {
            problems.push(`${at}: ${word} is no class of dist/site.css or zola/static/ciderui-zola.css`);
          }
        }
      } else if (key === "id") {
        if (value === "" || /\s/.test(value)) {
          problems.push(`${at}: id="${value}" is no id: one token, not empty`);
        }
        ids.set(value, (ids.get(value) ?? 0) + 1);
      } else if (key === "href" && value.startsWith("#") && value !== "#") {
        references.push([at, value.slice(1)]);
      } else if (referencesOne.includes(key)) {
        references.push([at, value]);
      } else if (referencesMany.includes(key)) {
        references.push(
          ...value
            .trim()
            .split(/\s+/)
            .map((id): [string, string] => [at, id]),
        );
      }
    }
    if (!voids.has(name) && !whole.endsWith("/>")) {
      open.push(name);
    }
  }
  if (mains > 1) {
    problems.push(`${String(mains)} <main> elements: a page has one`);
  }
  for (const [id, count] of ids) {
    if (count > 1) {
      problems.push(`id="${id}" is written ${String(count)} times`);
    }
  }
  for (const [at, id] of references) {
    if (!ids.has(id)) {
      problems.push(`${at}: names the id ${id}, which the page lacks`);
    }
  }
  return problems;
}
