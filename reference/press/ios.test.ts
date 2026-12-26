// What reference/press/MEASURED.md and browser/safari/safari.ts say of the finger's press, held to ios-records.ts.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { scratchDirectory } from "../../browser/harness/scratch.ts";
import {
  commandOf,
  type PageReading,
  type PressReading,
  props,
  type Reading,
  recordedUrl,
  recordText,
  type State,
  save,
  specs,
  tries,
  unread,
} from "./ios.ts";
import { iosPress } from "./ios-records.ts";
import { readBy } from "./targets.ts";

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

// on a Mac the program would make an iPhone and read apple.com
const onMac = process.platform === "darwin" && "the program is refused on another system than macOS alone";

test("the iPhone's probe is refused off the Mac, before an iPhone is made for it", { skip: onMac }, () => {
  const run = (...args: string[]): unknown[] => {
    const ran = spawnSync(process.execPath, [join(import.meta.dirname, "ios.ts"), ...args], { encoding: "utf8" });
    return [ran.status, ran.stdout, ran.stderr];
  };
  const refusal = (command: string): string =>
    `ios: Safari on an iPhone's simulator is read on macOS alone, where Xcode is, and this is ${process.platform}: on the Mac, ${command}\n`;
  assert.deepEqual(run(), [1, "", refusal("node reference/press/ios.ts")]);
  assert.deepEqual(run("--write"), [1, "", refusal("node reference/press/ios.ts --write")]);
  // the iPhone is the run's own, which the command makes anew
  assert.deepEqual(run("--ios-device=A1", "--write"), [1, "", refusal("node reference/press/ios.ts --write")]);
});

test("the iPhone's probe takes --write and its iPhone, and refuses any other word before anything is asked of the Mac", () => {
  assert.deepEqual(commandOf([]), { write: false });
  assert.deepEqual(commandOf(["--write"]), { write: true });
  assert.deepEqual(commandOf(["--ios-device=A1", "--write"]), { write: true, device: "A1" });
  for (const words of [["--wirte"], ["--write", "home"], ["--write", "--write"]]) {
    assert.throws(() => commandOf(words), {
      message: `"${words.join(" ")}" is no command: usage: node reference/press/ios.ts [--write]`,
    });
  }
  assert.throws(
    () => commandOf(["--ios-device=A1", "--ios-device=A2"]),
    /^Error: ios: --ios-device=<udid> names the iPhone of an --ios run, which one-gate simulator gives it: it names one, and here are --ios-device=A1 and --ios-device=A2: run it without them$/,
  );
});

test("the iPhone's record holds the pages, addresses, buttons and tries that its probe reads", () => {
  const read = Object.entries(pages).map(([name, { url, readBy: digests, probes }]) => ({
    name,
    url,
    readBy: digests,
    probes: Object.fromEntries(Object.entries(probes).map(([probe, all]) => [probe, all.length])),
  }));
  assert.deepEqual(
    read,
    specs(1).map(({ name, url, targets, inject }) => ({
      name,
      url: recordedUrl(url),
      readBy: readBy(targets, inject),
      probes: Object.fromEntries(targets.map(({ probe }) => [probe, tries])),
    })),
    "the record is of other pages, buttons or tries than ios.ts reads: on the Mac, node reference/press/ios.ts --write",
  );
  for (const [name, { probes }] of Object.entries(pages)) {
    for (const probe of Object.keys(probes)) {
      for (const { rest, held, lifted } of readings(page(name), probe)) {
        for (const { styles } of [rest, held, lifted]) {
          assert.deepEqual(Object.keys(styles).toSorted(), props.toSorted(), `${name} ${probe}`);
        }
      }
    }
  }
});

test("a try that was not made, found no button, put its finger on another element or left the page is told, and is no record", () => {
  const state: State = { styles: {}, active: false, hover: false };
  const good: Reading = { html: "a", hit: true, rest: state, held: state, heldMs: 400, lifted: state };
  const spec = [{ name: "home", url: "https://a.test/", targets: [{ probe: "tile.dark-button", select: ".dark a" }] }];
  const told = (...all: (Reading | null)[]): string[] => {
    const reading: PressReading = {
      browser: "Safari",
      date: "",
      pages: { home: { url: "https://a.test/", handlers: [], readBy: {}, probes: { "tile.dark-button": all } } },
    };
    return unread(reading, spec);
  };
  assert.deepEqual(told(good, good, good), []);
  assert.deepEqual(told(null, { ...good, hit: false }, { ...good, lifted: { ...state, gone: "https://a.test/b" } }), [
    "NULL home tile.dark-button try 1: no element matches .dark a",
    "NULL home tile.dark-button try 2: the finger went down on another element than .dark a",
    "NULL home tile.dark-button try 3: .dark a left the page, or the page was left, before it was read",
  ]);
  assert.deepEqual(told(good), [
    "NULL home tile.dark-button try 2: it was not read",
    "NULL home tile.dark-button try 3: it was not read",
  ]);
  const none: PressReading = { browser: "Safari", date: "", pages: {} };
  assert.deepEqual(
    unread(none, spec),
    [1, 2, 3].map((nth) => `NULL home tile.dark-button try ${String(nth)}: it was not read`),
  );
});

test("a finger's reading is written where --write asks it and each try found its button, and is told whole each time", (context) => {
  const dir = scratchDirectory(context, "ciderui-press-");
  const file = join(dir, "ios-records.ts");
  const read = specs(1);
  const missed: PressReading = {
    ...iosPress,
    pages: { ...iosPress.pages, home: { ...page("home"), probes: { "tile.dark-button": [null] } } },
  };
  const told = unread(missed, read);
  assert.notDeepEqual(told, []);
  for (const write of [true, false]) {
    assert.deepEqual(save(missed, read, write, dir), {
      pass: false,
      lines: [...told, "ios: nothing written"],
      reading: missed,
    });
  }
  assert.deepEqual(save(iosPress, read, false, dir), {
    pass: true,
    lines: ["ios: nothing written, as --write is not given"],
    reading: iosPress,
  });
  assert.deepEqual(readdirSync(dir), []);
  assert.deepEqual(save(iosPress, read, true, dir), { pass: true, lines: [`ios: wrote ${file}`], reading: iosPress });
  assert.equal(readFileSync(file, "utf8"), recordText(iosPress));
});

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
