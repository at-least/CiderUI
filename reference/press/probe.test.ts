// reference/press/records.ts, held to what probe.ts reads.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import type { ApplePage } from "../../browser/harness/record.ts";
import { imageRefusal, inImage } from "../image.ts";
import { props, specs, widths } from "./probe.ts";
import { homePress, storePress } from "./records.ts";
import { readBy } from "./targets.ts";

const records: Readonly<Record<string, ApplePage>> = { homePress, storePress };

test("the mouse press's record holds the pages, buttons, widths, states and properties that its probe reads", () => {
  assert.deepEqual(Object.keys(records).toSorted(), specs.map(({ ident }) => ident).toSorted());
  const again = "node reference/press/probe.ts reads it again";
  const each = [...widths].toSorted((a, b) => a - b).map(String);
  for (const { ident, name, url, targets, inject } of specs) {
    const record = records[ident];
    assert.ok(record !== undefined, `records.ts has no ${ident}: ${again}`);
    assert.deepEqual([record.name, record.url], [name, url], `${ident} is of another page: ${again}`);
    assert.deepEqual(record.readBy, readBy(targets, inject), `${ident}: a button or its markup changed: ${again}`);
    assert.match(record.browser, /^chromium [\d.]+ on linux$/, ident);
    assert.deepEqual(
      Object.keys(record.probes),
      targets.map(({ probe }) => probe),
      `${ident}: ${again}`,
    );
    for (const [probe, held] of Object.entries(record.probes)) {
      assert.deepEqual(Object.keys(held), each, `${ident} ${probe}: ${again}`);
      for (const [width, read] of Object.entries(held)) {
        const { styles, states } = read ?? {};
        const at = `${ident} ${probe} at ${width}px: ${again}`;
        assert.deepEqual(Object.keys(states ?? {}), ["hover", "press"], at);
        for (const drawn of [styles, ...Object.values(states ?? {})]) {
          assert.deepEqual(Object.keys(drawn ?? {}), props, at);
        }
      }
    }
  }
});

function ran(...args: string[]): unknown[] {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, "probe.ts"), ...args], {
    encoding: "utf8",
  });
  return [status, stdout, stderr];
}

test("the mouse's probe takes no word, and one given it is refused before a page is read", () => {
  assert.deepEqual(ran("home"), [
    1,
    "",
    "no word home is known: call node reference/press/probe.ts with none, and it reads every button and writes its record\n",
  ]);
});

// in the image the program would read apple.com
test("the mouse's probe is refused outside the image, before a browser is opened", { skip: inImage() }, () => {
  const refusal = imageRefusal("press: the mouse's press", "node reference/press/probe.ts", false);
  assert.deepEqual(ran(), [1, "", `${refusal ?? ""}\n`]);
});
