import assert from "node:assert/strict";
import { test } from "node:test";
import { fails, verdictOf } from "./verdict.ts";
import type { Verdict } from "./verdict.ts";

test("a control's verdict is its shorter side against the default and the minimum target", () => {
  const rows: [string, [number, number], Verdict][] = [
    ["the default", [44, 44], "ok"],
    ["read half a pixel short each way", [43, 43], "ok"],
    ["wider than the default", [80, 44], "ok"],
    ["its height just under the default", [80, 42.5], "MIN"],
    ["its width just under the default", [42.5, 80], "MIN"],
    ["the minimum", [28, 28], "MIN"],
    ["just under the minimum", [44, 27.5], "SHORT"],
    ["no target", [0, 0], "SHORT"],
  ];
  for (const [name, target, want] of rows) {
    assert.equal(verdictOf(target, false), want, name);
  }
});

test("a link in a sentence is listed as text, whatever its size", () => {
  assert.equal(verdictOf([60, 20], true), "text");
  assert.equal(verdictOf([0, 0], true), "text");
});

test("a control under the default or the minimum fails, one at the default or text does not", () => {
  const rows: [Verdict, boolean][] = [
    ["ok", false],
    ["text", false],
    ["MIN", true],
    ["SHORT", true],
  ];
  for (const [verdict, want] of rows) {
    assert.equal(fails(verdict), want, verdict);
  }
});
