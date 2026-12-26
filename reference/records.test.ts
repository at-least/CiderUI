import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { specs as applePages } from "./apple.com/pages.ts";
import { specs as ascPages } from "./asc/pages.ts";
import { recordText } from "./press/ios.ts";
import { iosPress } from "./press/ios-records.ts";
import { recordsText } from "./press/probe.ts";
import { homePress, storePress } from "./press/records.ts";
import { readsOf, tsLiteral } from "./records.ts";

test("a reader reads the probes of the pages it imports from the records, and not a live probe's", () => {
  const reads = readsOf(
    "pill-button.look.ts",
    `import { home, store } from "../../../reference/apple.com/records/home.ts";
import { storePress } from "../../../reference/press/records.ts";
look(import.meta.dirname, [
  { target: ".a", want: record(home, "tile.dark-button", colors) },
  { target: ".b", want: record(storePress, "button", colors, { state: "press" }) },
  { target: ".d", want: record(store, "button", colors) },
  { target: ".c", want: record(
    home,
    "button",
    colors,
  ) },
]);
`,
  );
  assert.deepEqual(
    reads.apple,
    new Map([
      ["home", new Set(["tile.dark-button", "button"])],
      ["store", new Set(["button"])],
    ]),
  );
});

test("a page called by a name it is not imported under is refused, naming the import", () => {
  assert.throws(() => {
    readsOf(
      "pill-button.look.ts",
      `import { home as h } from "../../../reference/apple.com/records/home.ts";
look(import.meta.dirname, [{ target: ".a", want: record(h, "button", colors) }]);
`,
    );
  }, /record\(h, …\): import h by its own name/);
  assert.throws(() => {
    readsOf("b.look.ts", `asc(button, "button", ["color"])`);
  }, /asc\(button, …\): import button/);
});

test("a call of another function whose name ends in record or asc reads no probe", () => {
  const reads = readsOf("a.look.ts", `prerecord(page, "hero");\ncasc(page, "row");\n`);
  assert.deepEqual([reads.apple.size, reads.asc.size], [0, 0]);
});

test("an asc call written across lines is read, and an import of a path that only begins as a record's is none", () => {
  const reads = readsOf(
    "t.look.ts",
    `import { overview } from "../../../reference/asc/records/overview.ts";
asc(
  overview,
  "row",
  ["color"],
);
`,
  );
  assert.deepEqual(reads.asc, new Map([["overview", new Set(["row"])]]));
  for (const path of [
    "reference/apple.com/records/home.ts.orig",
    "reference/asc/records/overview.tsx",
    "reference/press/records.ts.orig",
  ]) {
    assert.throws(
      () => readsOf("t.look.ts", `import { home } from "../../../${path}";\nrecord(home, "button", colors);`),
      /record\(home, …\): import home/,
      path,
    );
  }
});

test("a reader of the toolkit's tokens names them in tb() calls' values and token() calls, and no other literal", () => {
  const reads = readsOf(
    "a.look.ts",
    `import { button } from "../../../reference/asc/records/button.ts";
import { tokens } from "../../../reference/asc/records/tokens.ts";
const fill = token(
  "color-v2-bgPlaceholder",
);
const note = "color-v2-notAToken";
look(import.meta.dirname, [
  { target: ".a", want: asc(button, "button", ["color"]) },
  { target: ".a", want: tb(tokens, { "font-size": "component-Badge-variant-size-md-textStyle-fontSize", color: fill }) },
  {
    target: ".b",
    want: tb(
      tokens,
      { "line-height": "component-Badge-lineHeight" },
    ),
  },
]);
`,
  );
  assert.deepEqual(reads.asc, new Map([["button", new Set(["button"])]]));
  assert.deepEqual(
    reads.tokens,
    new Set([
      "component-Badge-variant-size-md-textStyle-fontSize",
      "component-Badge-lineHeight",
      "color-v2-bgPlaceholder",
    ]),
  );
  assert.equal(
    readsOf("b.look.ts", `const a = { "font-size": "x" };`).tokens.size,
    0,
    "a literal in no tb() or token() call names none",
  );
});

test("no page has two probes of one name, of which a record would hold the last alone, nor a probe that names a property twice", () => {
  const pages = [
    ...Object.entries(applePages).map(([name, build]) => ({ name, probes: build().probes })),
    ...Object.entries(ascPages).map(([name, { probes = [] }]) => ({ name, probes })),
  ];
  const repeated = (all: readonly string[]): string[] => [...new Set(all.filter((one, i) => all.indexOf(one) !== i))];
  const twice = pages.flatMap(({ name, probes }) => [
    ...repeated(probes.map((probe) => probe.name)).map(
      (one) => `${name}: ${String(probes.filter((probe) => probe.name === one).length)} probes named ${one}`,
    ),
    ...probes.flatMap((probe) =>
      repeated(probe.props ?? []).map((prop) => `${name}:${probe.name} names ${prop} twice`),
    ),
  ]);
  assert.deepEqual(twice, []);
});

// tells a run that passed, whose reading is far longer than a pipe holds
const telling = `import { tell } from ${JSON.stringify(join(import.meta.dirname, "records.ts"))};
const rows = Array.from({ length: 50_000 }, (_, i) => \`row \${String(i)}\`);
process.exit((await tell({ pass: true, lines: ["wrote a.ts", "a: 1 probe"], reading: { rows } })) ? 0 : 1);`;

test("a run's reading is printed whole before the program exits, however long it is, and what it says of itself on stderr", () => {
  const reading = { rows: Array.from({ length: 50_000 }, (_, i) => `row ${String(i)}`) };
  const ran = spawnSync(process.execPath, ["--input-type=module", "-e", telling], { encoding: "utf8" });
  assert.deepEqual([ran.status, ran.stderr], [0, "wrote a.ts\na: 1 probe\n"]);
  assert.deepEqual(JSON.parse(ran.stdout), reading);
});

test("a run whose reading is cut by what reads it (| head) says what it wrote, and that the reading is not whole", () => {
  const ran = spawnSync("sh", ["-c", '"$0" --input-type=module -e "$1" | head -c 1', process.execPath, telling], {
    encoding: "utf8",
  });
  assert.equal(ran.stdout, "{");
  assert.match(ran.stderr, /^wrote a\.ts\na: 1 probe\n[^]*Error: what was read is not printed whole: write EPIPE\n/);
});

test("what is told, however often, leaves nothing listening on stdout", () => {
  const program = `import { tell } from ${JSON.stringify(join(import.meta.dirname, "records.ts"))};
const before = process.stdout.listenerCount("error");
await tell({ pass: true, lines: [], reading: 1 });
await tell({ pass: true, lines: [], reading: 2 });
console.error(process.stdout.listenerCount("error") - before);`;
  const ran = spawnSync(process.execPath, ["--input-type=module", "-e", program], { encoding: "utf8" });
  assert.deepEqual([ran.status, ran.stdout, ran.stderr], [0, "1\n2\n", "0\n"]);
});

test("a press probe writes its record again line for line, so a page read again changes the lines it changed alone", () => {
  const pages = { storePress, homePress };
  assert.equal(
    readFileSync(join(import.meta.dirname, "press/records.ts"), "utf8"),
    recordsText(Object.entries(pages).map(([ident, page]) => ({ ident, page }))),
  );
  assert.equal(readFileSync(join(import.meta.dirname, "press/ios-records.ts"), "utf8"), recordText(iosPress));
  assert.equal(tsLiteral({ a: ["x", 1], "b-c": {}, d: [] }, "", 0), '{\n  a: ["x", 1],\n  "b-c": {},\n  d: [],\n}');
});
