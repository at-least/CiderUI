// decision 88
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";

const lucide = join(root, "node_modules", "lucide-static");

const rootAttributes = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
};

function attributes(source: string): Record<string, string> {
  return Object.fromEntries(
    [...source.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key = "", value = ""]) => [key, value]),
  );
}

test("every icon file's <svg> carries the one root the generator writes", () => {
  const files = readdirSync(join(lucide, "icons")).filter((file) => file.endsWith(".svg"));
  assert.ok(files.length > 1900, `node_modules/lucide-static/icons holds ${String(files.length)} icons: run npm ci`);
  for (const file of files) {
    const svg = readFileSync(join(lucide, "icons", file), "utf8");
    const open = /<svg\b([^>]*)>/.exec(svg);
    assert.ok(open !== null, `${file} holds no <svg>`);
    const { xmlns, width, height, ...rest } = attributes(open[1] ?? "");
    delete rest["class"];
    assert.deepEqual(rest, rootAttributes, file);
    assert.deepEqual([xmlns, width, height], ["http://www.w3.org/2000/svg", "24", "24"], file);
  }
});

test("icon-nodes.json is each icon's file: its elements in the file's order, each with its attributes", () => {
  const nodes: unknown = JSON.parse(readFileSync(join(lucide, "icon-nodes.json"), "utf8"));
  assert.ok(typeof nodes === "object" && nodes !== null, 'not so: typeof nodes === "object" && nodes !== null');
  const icons = Object.entries(nodes);
  assert.equal(icons.length, 1903);
  for (const [name, elements] of icons) {
    const svg = readFileSync(join(lucide, "icons", `${name}.svg`), "utf8");
    const body = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
    const inFile = [...body.matchAll(/<([a-z]+)\b([^>]*?)\/?>/g)].map(([, tag = "", rest = ""]) => [
      tag,
      attributes(rest),
    ]);
    assert.deepEqual(elements, inFile, name);
  }
});
