import assert from "node:assert/strict";
import { test } from "node:test";
import { readsOf } from "./records.ts";

test("a reader reads the probes of the pages it imports from the records, and not a live probe's", () => {
  const reads = readsOf(
    "btn.look.ts",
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
      "btn.look.ts",
      `import { home as h } from "../../../reference/apple.com/records/home.ts";
look(import.meta.dirname, [{ target: ".a", want: record(h, "button", colors) }]);
`,
    );
  }, /record\(h, …\): import h by its own name/);
  assert.throws(() => {
    readsOf("b.look.ts", `asc(button, "button", ["color"])`);
  }, /asc\(button, …\): import button/);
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
