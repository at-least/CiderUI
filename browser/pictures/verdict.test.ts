import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type Commit,
  commitsIn,
  keptHolds,
  line,
  named,
  pictureName,
  renamed,
  said,
  tally,
  uncommitted,
  verdict,
} from "./verdict.ts";

const message = (pictures: string): string =>
  `components/site/pill-button: a lighter border.\n\nThe body.\n\n${pictures}\nGate: one-gate test (gate: passed)\nUntested: none\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`;

const commit = (id: string, pictures: string): Commit => ({ id, message: message(pictures) });

const wrongOf = (changed: ReadonlySet<string>, ...lines: readonly string[]): string =>
  verdict(
    changed,
    lines.map((pictures, i) => commit(`c${String(i + 1)}`, pictures)),
  ).wrong;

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
  assert.equal(wrongOf(changed, line(changed)), "");
  assert.equal(wrongOf(new Set(), "Pictures-changed: none"), "");
  assert.equal(wrongOf(new Set([btn390]), line(changed)), `1 named and not changed; write Pictures-changed: ${btn390}`);
  assert.equal(
    wrongOf(changed, `Pictures-changed: ${btn390}`),
    `1 changed and not named; write Pictures-changed: ${btn390}, ${btn900}`,
  );
  assert.equal(wrongOf(new Set(), ""), "the commit names no Pictures-changed: line: write Pictures-changed: none");
});

test("a branch passes where each changed picture is named by one of its commits, whichever, and fails where none names it", () => {
  const changed = new Set([btn390, btn900]);
  assert.equal(wrongOf(changed, `Pictures-changed: ${btn390}`, `Pictures-changed: ${btn900}`, ""), "");
  assert.equal(wrongOf(changed, line(changed), "Pictures-changed: none"), "");
  assert.equal(
    wrongOf(changed, "", `Pictures-changed: ${btn390}`),
    `1 changed and named by no commit: write Pictures-changed: ${btn900} in the message of the commit that changes them, or of HEAD`,
  );
  assert.equal(
    wrongOf(changed, "", ""),
    `the commit names no Pictures-changed: line: write Pictures-changed: ${btn390}, ${btn900}`,
  );
});

test("a picture one commit names and the branch does not change fails with both mends, and one two name is said and passes", () => {
  assert.equal(
    wrongOf(new Set([btn900]), `Pictures-changed: ${btn390}, ${btn900}`, ""),
    `${btn390} is named by c1 and HEAD draws it as the base does: take it out of that commit's Pictures-changed: line, or, where a later commit draws it as it was, name it in that later commit's line too`,
  );
  const back = verdict(new Set(), [
    commit("c1", `Pictures-changed: ${btn390}`),
    commit("c2", `Pictures-changed: ${btn390}`),
  ]);
  assert.equal(back.wrong, "");
  assert.match(back.drawnBack, /^btn\/default at 390 is named by c1, c2 and HEAD draws it as the base does: /);
});

test("no commit from the base to HEAD passes where nothing changed, and fails where the base alone moved", () => {
  assert.equal(wrongOf(new Set()), "");
  assert.match(wrongOf(new Set([btn390])), /^HEAD holds no commit the base does not, .* changes btn\/default at 390, /);
});

test("a part renamed is followed through the commits after, in the pairs and in the pictures named before it", () => {
  const read = said([
    commit("c1", "Pictures-changed: btn/default at 390"),
    commit("c2", "Pictures-renamed: btn -> pill\nPictures-changed: pill/default at 900"),
    commit("c3", "Pictures-renamed: pill -> pill-button"),
  ]);
  assert.deepEqual(
    read.parts,
    new Map([
      ["pill", "pill-button"],
      ["btn", "pill-button"],
    ]),
  );
  assert.deepEqual(
    read.pictures,
    new Map([
      ["pill-button/default at 390", ["c1"]],
      ["pill-button/default at 900", ["c2"]],
    ]),
  );
});

test("git log's commits are read each with its id and its whole message", () => {
  assert.deepEqual(commitsIn("a1\nOne\n\nPictures-changed: none\0b2\nTwo\n"), [
    { id: "a1", message: "One\n\nPictures-changed: none" },
    { id: "b2", message: "Two\n" },
  ]);
  assert.deepEqual(commitsIn(""), []);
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
      commit(
        "c1",
        "Pictures-renamed: btn -> pill-button, console-menu -> console-sidebar\nPictures-renamed: dl -> description-list",
      ),
    ),
    new Map([
      ["btn", "pill-button"],
      ["console-menu", "console-sidebar"],
      ["dl", "description-list"],
    ]),
  );
  assert.deepEqual(renamed(commit("c1", "Pictures-changed: none")), new Map());
  assert.throws(() => renamed(commit("c1", "Pictures-renamed: btn pill-button")), /write it as btn -> pill-button$/);
});
