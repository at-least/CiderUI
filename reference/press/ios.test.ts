// What reference/press/MEASURED.md and browser/safari/safari.ts say of the finger's press, held to ios-records.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { PageReading, Reading } from "./ios.ts";
import { iosPress } from "./ios-records.ts";

const pages: Readonly<Record<string, PageReading>> = iosPress.pages;

function page(name: string): PageReading {
  const read = pages[name];
  assert.ok(read !== undefined, `the record has no page ${name}`);
  return read;
}

function readings(from: PageReading, probe: string): Reading[] {
  const all = from.probes[probe] ?? [];
  assert.ok(all.length > 0, `${from.url} has no ${probe}`);
  return all.map((one) => {
    assert.ok(one !== null, `${from.url}: no ${probe} on the page`);
    return one;
  });
}

test("the control draws :active under a held finger on its page with ontouchstart every time, on its page with none never", () => {
  assert.deepEqual(page("control-listening").handlers, ["body.ontouchstart", "body[ontouchstart]"]);
  assert.deepEqual(page("control-silent").handlers, []);
  for (const reading of readings(page("control-listening"), "button")) {
    assert.deepEqual([reading.hit, reading.rest.active, reading.held.active], [true, false, true]);
  }
  for (const reading of readings(page("control-silent"), "button")) {
    assert.deepEqual([reading.hit, reading.held.active], [true, false]);
  }
});

test("apple.com's pills draw no :active under a held finger, and its pages carry no ontouch handler", () => {
  for (const name of ["home", "store"]) {
    const read = page(name);
    assert.deepEqual(read.handlers, []);
    for (const probe of Object.keys(read.probes)) {
      for (const reading of readings(read, probe)) {
        assert.ok(reading.hit, `${reading.html}: the finger went down on another element`);
        assert.equal(reading.held.active, false, `${reading.html}: :active under the finger`);
      }
    }
  }
});

test("apple.com's pills match neither :active nor :hover under a held finger and draw what they draw at rest, held and lifted", () => {
  for (const name of ["home", "store"]) {
    const read = page(name);
    for (const probe of Object.keys(read.probes)) {
      for (const reading of readings(read, probe)) {
        assert.equal(reading.held.hover, false, `${reading.html}: :hover under the finger`);
        assert.deepEqual(
          reading.held.styles,
          reading.rest.styles,
          `${reading.html}: held, it draws other than at rest`,
        );
        assert.deepEqual(
          reading.lifted.styles,
          reading.rest.styles,
          `${reading.html}: lifted, it draws other than at rest`,
        );
      }
    }
  }
});

test("the control's button matches :hover after the lift on both its pages, where apple.com's pills match none", () => {
  for (const name of ["control-listening", "control-silent"]) {
    for (const reading of readings(page(name), "button")) {
      assert.equal(reading.lifted.hover, true, `${name}: no :hover after the lift`);
    }
  }
  for (const name of ["home", "store"]) {
    const read = page(name);
    for (const probe of Object.keys(read.probes)) {
      for (const reading of readings(read, probe)) {
        assert.equal(reading.lifted.hover, false, `${reading.html}: :hover after the lift`);
      }
    }
  }
});
