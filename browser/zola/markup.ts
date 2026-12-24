// Zola escapes a listing's text, so every tag here is markup; a comment is none
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sheetFiles } from "../harness/document.ts";
import { drawnNames } from "../harness/lint.ts";
import { root } from "../harness/parts.ts";

const sheets = sheetFiles("zola");

// decision 116; the kit's classes and the theme's own, which are cz-
export function readSiteClasses(): ReadonlySet<string> {
  const css = sheets.map((path) => readFileSync(join(root, path), "utf8"));
  const own = css.flatMap((sheet) => [...sheet.matchAll(/\.(cz-[\w-]+)/g)].map(([, name = ""]) => name));
  return new Set([...css.flatMap(drawnNames), ...own]);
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
// and an element that is such content only where it has the attribute
const interactiveWith: Readonly<Record<string, string>> = { audio: "controls", video: "controls", img: "usemap" };

// ARIA 1.2's values of the attributes that take a word of a list
const ariaValues: Readonly<Record<string, readonly string[]>> = {
  "aria-atomic": ["false", "true"],
  "aria-autocomplete": ["both", "inline", "list", "none"],
  "aria-busy": ["false", "true"],
  "aria-checked": ["false", "mixed", "true"],
  "aria-current": ["date", "false", "location", "page", "step", "time", "true"],
  "aria-disabled": ["false", "true"],
  "aria-expanded": ["false", "true"],
  "aria-grabbed": ["false", "true", "undefined"],
  "aria-haspopup": ["dialog", "false", "grid", "listbox", "menu", "tree", "true"],
  "aria-hidden": ["false", "true"],
  "aria-invalid": ["false", "grammar", "spelling", "true"],
  "aria-live": ["assertive", "off", "polite"],
  "aria-modal": ["false", "true"],
  "aria-multiline": ["false", "true"],
  "aria-multiselectable": ["false", "true"],
  "aria-orientation": ["horizontal", "undefined", "vertical"],
  "aria-pressed": ["false", "mixed", "true"],
  "aria-readonly": ["false", "true"],
  "aria-required": ["false", "true"],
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
    const written = [...attributes.matchAll(attribute)];
    const needs = interactiveWith[name];
    const takesInput = interactive.has(name) || written.some(([, key = ""]) => key.toLowerCase() === needs);
    const outer = takesInput ? open.find((each) => each === "a" || each === "button") : undefined;
    if (outer !== undefined || (name === "label" && open.includes("label"))) {
      problems.push(`${at}: a <${name}> inside a <${outer ?? "label"}>`);
    }
    if (name === "main") {
      mains += 1;
    }
    const seen = new Set<string>();
    for (const [, rawKey = "", double, single, bare] of written) {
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
        for (const word of value.split(/\s+/).filter((each) => /^(cui|cz)-/.test(each))) {
          if (!classes.has(word)) {
            problems.push(`${at}: ${word} is no class of ${sheets.join(" or ")}`);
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
