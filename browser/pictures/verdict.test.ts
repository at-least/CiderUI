import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aheadOfHead,
  type Commit,
  commitsIn,
  keptHolds,
  line,
  lineless,
  named,
  pictureName,
  renamed,
  said,
  tally,
  uncommitted,
  type Verdict,
  verdict,
} from "./verdict.ts";

const message = (pictures: string): string =>
  `components/site/pill-button: a lighter border.\n\nThe body.\n\n${pictures}\nGate: one-gate test (gate: passed)\nUntested: none\n\nCo-Authored-By: Acme <noreply@example.com>\n`;

const commit = (id: string, pictures: string): Commit => ({ id, message: message(pictures) });

const btn390 = pictureName("btn", "default", 390);
const btn900 = pictureName("btn", "default", 900);
const pill390 = pictureName("pill", "default", 390);

const judged = (changed: ReadonlySet<string>, ...lines: readonly string[]): Verdict =>
  verdict(
    changed,
    lines.map((pictures, i) => commit(`c${String(i + 1)}`, pictures)),
    new Set([btn390, btn900, pill390]),
  );

const wrongOf = (changed: ReadonlySet<string>, ...lines: readonly string[]): string => judged(changed, ...lines).wrong;

const unchangedIs = (picture: string, id: string): string =>
  `${picture} is named by ${id} and HEAD draws it as the base does: take it out of that commit's Pictures-changed: line, or, where a later commit draws it as it was, name it in that later commit's line too`;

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

test("a branch of one commit is told in the words of any other, and one that names nothing the line to write and that it is the one", () => {
  const changed = new Set([btn390, btn900]);
  assert.equal(wrongOf(changed, line(changed)), "");
  assert.equal(wrongOf(new Set(), "Pictures-changed: none"), "");
  assert.equal(wrongOf(new Set([btn390]), line(changed)), unchangedIs(btn900, "c1"));
  assert.equal(
    wrongOf(changed, `Pictures-changed: ${btn390}`),
    `1 changed and named by no commit: write Pictures-changed: ${btn900} in the message of the commit that changes them, or of HEAD`,
  );
  assert.equal(
    wrongOf(new Set(), ""),
    "c1, the one commit, names no Pictures-changed: line: write Pictures-changed: none in its message",
  );
});

test("a branch passes where each changed picture is named by one of its commits, whichever, and fails where none names it, told where the line goes", () => {
  const changed = new Set([btn390, btn900]);
  assert.equal(wrongOf(changed, `Pictures-changed: ${btn390}`, `Pictures-changed: ${btn900}`, ""), "");
  assert.equal(wrongOf(changed, line(changed), "Pictures-changed: none"), "");
  assert.equal(
    wrongOf(changed, "", `Pictures-changed: ${btn390}`),
    `1 changed and named by no commit: write Pictures-changed: ${btn900} in the message of the commit that changes them, or of HEAD`,
  );
  assert.equal(
    wrongOf(changed, "", ""),
    `no commit names a Pictures-changed: line: write Pictures-changed: ${btn390}, ${btn900} in the message of the commit that changes them, or of HEAD`,
  );
});

test("a picture one commit names and the branch does not change fails with both mends, and one two name is said and passes", () => {
  assert.equal(wrongOf(new Set([btn900]), `Pictures-changed: ${btn390}, ${btn900}`, ""), unchangedIs(btn390, "c1"));
  const back = judged(new Set(), `Pictures-changed: ${btn390}`, `Pictures-changed: ${btn390}`);
  assert.equal(back.wrong, "");
  assert.match(back.drawnBack, /^btn\/default at 390 is named by c1, c2 and HEAD draws it as the base does: /);
});

test("a name that is no picture at the base or at HEAD is refused, however many commits name it", () => {
  const refused = (ids: string, last: string): string =>
    `a/b at 39 is named by ${ids} and is a picture neither at the base nor at HEAD: write the name of the picture meant in its place in each one's Pictures-changed: line, or take it out, as where the branch added the picture and took it away again; where a commit is pushed and its message stays, mend all else this run says, then run npm run pictures -- ${last}, which reads the commits after ${last} alone`;
  assert.equal(wrongOf(new Set(), "Pictures-changed: a/b at 39"), refused("c1", "c1"));
  assert.deepEqual(judged(new Set(), "Pictures-changed: a/b at 39", "Pictures-changed: a/b at 39", ""), {
    wrong: refused("c1, c2", "c2"),
    drawnBack: "",
  });
  const joined = wrongOf(
    new Set(),
    "Pictures-changed: a/b at 39",
    "Pictures-changed: old/b at 39",
    "Pictures-changed: a/b at 39",
    "Pictures-renamed: old -> a",
  );
  assert.ok(joined.startsWith(refused("c1, c2, c3", "c3")), joined);
});

test("a name without a slash is refused as it was written, where a later commit renames the part that it begins with or is", () => {
  for (const written of ["btnx", "btn"]) {
    const { wrong } = judged(new Set(), `Pictures-changed: ${written}`, "Pictures-renamed: btn -> pill");
    assert.ok(
      wrong.startsWith(`${written} is named by c1 and is a picture neither at the base nor at HEAD: `),
      `Pictures-changed: ${written} is refused with:\n${wrong}\nwant it named ${written}`,
    );
  }
});

test("one commit that names a picture by its part's former and its new name is one commit, and its picture is refused", () => {
  assert.deepEqual(judged(new Set(), `Pictures-changed: ${btn390}, ${pill390}`, "Pictures-renamed: btn -> pill"), {
    wrong: `${unchangedIs(pill390, "c1")}; these are HEAD's names: a commit before a part's Pictures-renamed: line writes its former one`,
    drawnBack: "",
  });
});

test("HEAD against itself names nothing and passes", () => {
  assert.deepEqual(judged(new Set()), { wrong: "", drawnBack: "" });
});

test("a base with commits HEAD does not hold is refused with the merge to make, and one HEAD holds is not", () => {
  assert.equal(aheadOfHead("origin/main", 0), "");
  assert.equal(
    aheadOfHead("origin/main", 2),
    "origin/main holds commits HEAD does not (2), and the pictures they change would be told as this branch's: run git merge origin/main, then run again",
  );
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
      ["pill-button/default at 390", new Set(["c1"])],
      ["pill-button/default at 900", new Set(["c2"])],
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

test("a commit that changes what a picture is drawn from and has no line is refused, with the line for one that changed none", () => {
  const paths = ["components/console/console-button/console-button.css", "dist/console.css"];
  const silent = { ...commit("c2", ""), paths };
  assert.equal(
    lineless(
      [{ ...commit("c1", "Pictures-changed: none"), paths }, silent, { ...commit("c3", ""), paths: [] }],
      "main",
    ),
    `each commit after main that changes a stylesheet, an example or a font names the pictures it changed, and these have no Pictures-changed: line:
  c2 "components/site/pill-button: a lighter border." changes components/console/console-button/console-button.css and 1 more
run npm run pictures, and write in the message of each the pictures it changed, or Pictures-changed: none, by git commit --amend, or by git rebase where it is not the last. A pushed commit keeps its message, and no later one gives it its line: go on in a new branch, git switch --create <branch> main, onto which each commit is picked, git cherry-pick <commit>, and given its line there`,
  );
  assert.equal(lineless([{ ...commit("c1", line(new Set([btn390]))), paths }], "main"), "");
  assert.equal(lineless([], "main"), "");
});

test("a run's tally sums each example's pictures, and judges nothing where a side took other than every picture", () => {
  const one = { compared: [btn390, btn900], changed: [btn900], base: 2, head: 2 };
  const two = { compared: ["a/b at 390", "a/b at 900"], changed: [btn900, "a/b at 390"], base: 2, head: 2 };
  assert.deepEqual(tally([one, two], { base: 2, head: 2 }, 2), {
    compared: ["a/b at 390", "a/b at 900", btn390, btn900],
    changed: ["a/b at 390", btn900],
  });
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
