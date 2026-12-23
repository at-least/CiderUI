import assert from "node:assert/strict";
import { test } from "node:test";
import { keptHolds, line, named, pictureName, renamed, tally, uncommitted, verdict } from "./verdict.ts";

const message = (pictures: string): string =>
  `components/site/pill-button: a lighter border.\n\nThe body.\n\n${pictures}\nGate: one-gate test (gate: passed)\nUntested: none\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`;

const btn390 = pictureName("btn", "default", 390);
const btn900 = pictureName("btn", "default", 900);

test("the pictures named are every Pictures-changed: line's, none naming none, and no line naming nothing", () => {
  assert.deepEqual(named(message(`Pictures-changed: ${btn390}, ${btn900}`)), new Set([btn390, btn900]));
  assert.deepEqual(
    named(message(`Pictures-changed: ${btn390}\nPictures-changed: ${btn900}`)),
    new Set([btn390, btn900]),
  );
  assert.deepEqual(named(message("Pictures-changed: none")), new Set());
  assert.deepEqual(named(message(`Pictures-changed: ${btn390},`)), new Set([btn390]), "a trailing comma names nothing");
  assert.equal(named(message("")), undefined);
});

test("a commit passes naming exactly the pictures changed, and fails naming one too many, one too few or no line", () => {
  const changed = new Set([btn390, btn900]);
  assert.equal(verdict(changed, message(line(changed))), "");
  assert.equal(verdict(new Set(), message("Pictures-changed: none")), "");
  assert.equal(
    verdict(new Set([btn390]), message(line(changed))),
    `1 named and not changed; write Pictures-changed: ${btn390}`,
  );
  assert.equal(
    verdict(changed, message(`Pictures-changed: ${btn390}`)),
    `1 changed and not named; write Pictures-changed: ${btn390}, ${btn900}`,
  );
  assert.equal(
    verdict(new Set(), message("")),
    "the commit names no Pictures-changed: line: write Pictures-changed: none",
  );
});

test("a run's tally sums each example's pictures, and judges nothing where a side took other than every picture", () => {
  const one = { compared: [btn390, btn900], changed: [btn900], base: 2, head: 2 };
  const two = { compared: ["a/b at 390", "a/b at 900"], changed: [btn900, "a/b at 390"], base: 2, head: 2 };
  assert.deepEqual(tally([one, two], { base: 2, head: 2 }, 2), { compared: 4, changed: ["a/b at 390", btn900] });
  assert.deepEqual(tally([one, { ...two, head: 1 }], { base: 2, head: 2 }, 2), {
    wrong: "head took 3 pictures, want 4",
  });
  assert.deepEqual(tally([], { base: 0, head: 0 }, 3), { wrong: "base took 0 pictures, want 0" });
  assert.deepEqual(tally([one], { base: 2, head: 1 }, 2), { wrong: "base took 2 pictures, want 4" });
});

test("a kept result holds while it changed nothing or its pictures are still there, and is taken again otherwise", () => {
  assert.equal(keptHolds({ changed: [] }, false), true);
  assert.equal(keptHolds({ changed: [] }, true), true);
  assert.equal(keptHolds({ changed: [btn390] }, true), true);
  assert.equal(keptHolds({ changed: [btn390] }, false), false);
});

test("a run is refused while what the pictures are drawn from holds changes HEAD does not, and not for the harness's", () => {
  assert.equal(uncommitted([]), "");
  assert.equal(
    uncommitted(["browser/pictures/pictures.spec.ts", "browser/harness/page.ts", "README.md", "distant.css"]),
    "",
  );
  assert.equal(
    uncommitted([
      "fonts/Inter.woff2",
      "README.md",
      "dist/site.css",
      "components/site/pill-button/examples/default.html",
    ]),
    "components/site/pill-button/examples/default.html, dist/site.css, fonts/Inter.woff2 hold changes HEAD does not: commit them (the pictures are HEAD's), then run again",
  );
});

test("a part renamed or folded is read from every Pictures-renamed: line, and a pair of another form is refused", () => {
  assert.deepEqual(
    renamed(
      message(
        "Pictures-renamed: btn -> pill-button, console-menu -> console-sidebar\nPictures-renamed: dl -> description-list",
      ),
    ),
    new Map([
      ["btn", "pill-button"],
      ["console-menu", "console-sidebar"],
      ["dl", "description-list"],
    ]),
  );
  assert.deepEqual(renamed(message("Pictures-changed: none")), new Map());
  assert.throws(() => renamed(message("Pictures-renamed: btn pill-button")), /write it as btn -> pill-button$/);
});
