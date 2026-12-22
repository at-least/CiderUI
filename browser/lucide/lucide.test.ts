// decision 88
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";

const lucide = join(root, "node_modules", "lucide-static");

function attributes(source: string): Record<string, string> {
  return Object.fromEntries(
    [...source.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key = "", value = ""]) => [key, value]),
  );
}

const iconFiles = (): string[] => readdirSync(join(lucide, "icons")).filter((file) => file.endsWith(".svg"));

function drawing(file: string): string {
  const svg = readFileSync(join(lucide, "icons", file), "utf8");
  return svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
}

// a Lucide icon as the Swift kit writes it (Sources/CiderIcons/Icon.swift), at its line's size and hidden from a reader
function writtenRoot(): Record<string, string> {
  const example = "components/site/pill-button/examples/icon.html";
  const open = /<svg\b([^>]*viewBox="0 0 24 24"[^>]*)>/.exec(readFileSync(join(root, example), "utf8"));
  assert.ok(open !== null, `${example} draws no Lucide icon: name an example that does`);
  const { width, height, "aria-hidden": hidden, ...rest } = attributes(open[1] ?? "");
  assert.deepEqual([width, height, hidden], ["1em", "1em", "true"], example);
  return rest;
}

test("every icon file's <svg> carries the root the Swift kit writes for each", () => {
  const written = writtenRoot();
  const files = iconFiles();
  assert.ok(files.length > 1900, `node_modules/lucide-static/icons holds ${String(files.length)} icons: run npm ci`);
  for (const file of files) {
    const svg = readFileSync(join(lucide, "icons", file), "utf8");
    const open = /<svg\b([^>]*)>/.exec(svg);
    assert.ok(open !== null, `${file} holds no <svg>`);
    const { width, height, ...rest } = attributes(open[1] ?? "");
    delete rest["class"];
    assert.deepEqual(rest, written, file);
    assert.deepEqual([width, height], ["24", "24"], file);
  }
});

test("icon-nodes.json is each icon's file: its elements in the file's order, each with its attributes", () => {
  const nodes: unknown = JSON.parse(readFileSync(join(lucide, "icon-nodes.json"), "utf8"));
  assert.ok(typeof nodes === "object" && nodes !== null, 'not so: typeof nodes === "object" && nodes !== null');
  const icons = Object.entries(nodes);
  const drawings = new Set<string>();
  for (const [name, elements] of icons) {
    const body = drawing(`${name}.svg`);
    drawings.add(body);
    const inFile = [...body.matchAll(/<([a-z]+)\b([^>]*?)\/?>/g)].map(([, tag = "", rest = ""]) => [
      tag,
      attributes(rest),
    ]);
    assert.deepEqual(elements, inFile, name);
  }
  // Lucide keeps a renamed icon's file under its old name, which icon-nodes.json does not hold
  assert.deepEqual(
    iconFiles().filter((file) => !drawings.has(drawing(file))),
    [],
    "icon-nodes.json, which the generator reads, lacks the drawing of each",
  );
});
