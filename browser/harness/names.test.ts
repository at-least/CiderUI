import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readParts, root } from "./parts.ts";

const modules = { site: "CiderSite", console: "CiderConsole" } as const;

// PillButton as pill-button, ConsoleEmptyState as console-empty-state
export function kebab(type: string): string {
  return type.replaceAll(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
}

// the types of a module's own files, a file holding the type of its name
function typesOf(module: string): string[] {
  return readdirSync(join(root, "Sources", module))
    .filter((file) => file.endsWith(".swift") && !file.endsWith(".generated.swift"))
    .map((file) => file.slice(0, -".swift".length));
}

// the files besides Kit.swift that write the Kit class `cui-<folder>`, to name in a failure
function writersOf(module: string, folder: string): string[] {
  const kit = readFileSync(join(root, "Sources", module, "Kit.swift"), "utf8");
  const names = [...kit.matchAll(/static let (\w+): Class = "([\w-]+)"/g)]
    .filter(([, , value = ""]) => value === `cui-${folder}` || value.startsWith(`cui-${folder}-`))
    .map(([, name = ""]) => name);
  return typesOf(module).filter((type) => {
    const text = readFileSync(join(root, "Sources", module, `${type}.swift`), "utf8");
    return type !== "Kit" && names.some((name) => new RegExp(String.raw`\bKit\.${name}\b`).test(text));
  });
}

export function nameFindings(
  part: { readonly dir: string; readonly name: string },
  types: readonly string[],
  css: string | undefined,
  hasLook: boolean,
  writers: readonly string[],
): string[] {
  const findings: string[] = [];
  if (!types.some((type) => kebab(type) === part.name)) {
    const named = writers.map((writer) => `${writer}.swift (${kebab(writer)})`).join(", ");
    findings.push(
      `${part.dir}: no Swift type of its set is named ${part.name}: rename the folder, its .css, its .look.ts and its ` +
        `class to the kebab-case name of the type that writes it${named === "" ? "" : `, written in ${named}`}`,
    );
  }
  if (css === undefined) {
    findings.push(`${part.dir}: no ${part.name}.css: its stylesheet takes the folder's name`);
  } else if (!new RegExp(String.raw`\.cui-${part.name}(?![\w])`).test(css)) {
    findings.push(
      `${part.dir}: ${part.name}.css draws no class cui-${part.name} or cui-${part.name}-*: rename its classes`,
    );
  }
  if (!hasLook) {
    findings.push(`${part.dir}: no ${part.name}.look.ts: its look table takes the folder's name`);
  }
  return findings;
}

test("each part's folder, class, look table and Swift file are one name, the Swift type's", () => {
  const findings = readParts().flatMap((part) => {
    const module = modules[part.set];
    const cssPath = join(root, part.dir, `${part.name}.css`);
    return nameFindings(
      part,
      typesOf(module),
      existsSync(cssPath) ? readFileSync(cssPath, "utf8") : undefined,
      existsSync(join(root, part.dir, `${part.name}.look.ts`)),
      writersOf(module, part.name),
    );
  });
  assert.deepEqual(findings, []);
});

test("a part named otherwise than its type is found, with the file that writes it", () => {
  assert.equal(kebab("ConsoleEmptyState"), "console-empty-state");
  assert.equal(kebab("GlobalNav"), "global-nav");
  const ribbon = { dir: "components/site/ribbon", name: "ribbon" };
  assert.deepEqual(nameFindings(ribbon, ["Prose"], ".cui-ribbon {}", true, ["Prose"]), [
    "components/site/ribbon: no Swift type of its set is named ribbon: rename the folder, its .css, its .look.ts and " +
      "its class to the kebab-case name of the type that writes it, written in Prose.swift (prose)",
  ]);
  assert.deepEqual(nameFindings(ribbon, ["Ribbon"], ".cui-prose {}", false, []), [
    "components/site/ribbon: ribbon.css draws no class cui-ribbon or cui-ribbon-*: rename its classes",
    "components/site/ribbon: no ribbon.look.ts: its look table takes the folder's name",
  ]);
  assert.deepEqual(nameFindings(ribbon, ["Ribbon"], ".cui-ribbon-content {}", true, []), []);
});
