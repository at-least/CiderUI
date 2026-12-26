# ciderui

Decisions and their reasons are in `DESIGN.md` (numbered and cited across the repository; a new one
takes the next number); `.claude/rules/` loads when its paths are touched. Every file but `README.md`
is written for agents.

## Commands

- `one-gate test` — the gate (decisions 102, 106), which `one-gate.json` describes and OneGate's program runs (its
  README is the gate's manual): OneGate's standard, whose configuration the repository holds none of, then the checks,
  then the test steps whose `reads` hold a change; its last line names the steps it skipped and the ones it left to the
  other system. Run once before a commit. A step that comes to read another path has it added to its `reads`.
  `one-gate format` rewrites the layout and sorts the imports.
- `one-gate test --all`, every step of the system it runs on, runs on the tip of main: Linux's at each push, on GitHub's
  machine (`.github/workflows/gate.yml`), in the container `one-gate.Dockerfile` makes, and macOS's by night, by
  `fleet gates` on a Mac, as OneGate leaves Linux's to GitHub where that workflow stands; by hand only for a version
  (Tagging a version). `one-gate passed` reads the notes those runs leave.
- Whoever writes a change runs what it touched (`one-gate test`, or its format, build, rule checks, its own tests and
  their neighbours) and names in `Gate:` the tests that ran and their count (a `swift test --filter` that matches
  nothing passes too). `npm ci` first in a
  new checkout, which the Swift tests need too (Lucide is npm's). Iterate narrow:
  a part's look table `npm run pw -- --part=<name> --project=chromium` (repeatable; a name of no
  part is refused; a failure prints the command that reruns its case alone) or a sweep's
  `npm run pw -- browser/<sweep> --project=chromium`, seconds, in a container kept for the checkout;
  `CIDERUI_FIREFOX=1` adds Firefox to an `npm run pw` run. Playwright is launched by `npm run pw` alone:
  `npx playwright test` is refused. A run refuses stylesheets `npm run dist` did not build from the tree as it is
  (the `stale` project every engine's depends on; `npm run pw` and `npm run safari` build them first). Each run
  prints its failures and its tally from Playwright's JSON report (`browser/harness/report.ts`), and fails where no
  engine's test passed.
- `npm run pictures [-- <base>]` — every example's picture at the base (`origin/main`) and at
  HEAD, each from its commit, compared pixel for pixel (decision 102): run at integration before a push that
  changes CSS or examples, once they are committed. It names the directory of each changed picture's before, after and
  diff: look at them. A commit that changes a stylesheet, an example or a font names the pictures it changed in a
  `Pictures-changed:` line of its message; both this and `node scripts/pictures-lines.ts`, which is run after such a
  commit, say in their refusals what to write.
- `npm run generate` — every generated file, after changing a part: `scripts/generate.ts` says its steps and why they
  stand in that order. Read the diff of what it wrote.
- `npm run safari -- [--mac | --ios] [<part>...]` — the look tables in real Safari on the mini's
  host, then on an iOS simulator's iPhone that `one-gate simulator` makes for the run and deletes after, at integration on `main`;
  `--mac` or `--ios` runs one alone. The screen must be unlocked and shown; the run waits on the macOS UI tests' lock
  (`~/Library/Caches/macos-ui-tests.lock`), sets the Mac's appearance light and gives it back.
  Each target of each run appends a line to `~/Library/Caches/ciderui/safari.jsonl`: its tally, the Mac's own with how
  the Mac stood just before its session, or the refusal or the error that ended it. The error of a Mac's session that did
  not open says how the Mac stood then and before, and names the file of macOS's log of it, in
  `~/Library/Caches/ciderui/safari-logs/` (`macReaders` and the bounds of time and number, `scripts/safari.ts`).
- The probes, each run by hand and writing the records a check reads (decision 105); a probe's header has its commands,
  what each writes and where it runs: `reference/apple.com/probe.ts` (apple.com's pages, read live),
  `reference/press/probe.ts` and `reference/press/ios.ts` (their buttons under a mouse, and under a finger on an iPhone),
  `reference/asc/probe.ts` (App Store Connect, in the owner's signed-in Chrome) and `reference/tracking/probe.ts` (the
  letter-spacing of the kit's type, `reference/tracking/MEASURED.md`). A reader naming a probe that no record holds fails
  that probe's unit test and `one-gate test`'s tsc: run the page again, or write the value `kit(reason)`.
- The Swift kit (`Sources/`, `Plugins/` and `Tests/`, its `Package.swift` at the root; TypedHTML by its https URL and version): `swift build`, `swift test` (iterate with `--filter`;
  `swift test --filter AcceptanceTests`, the tests through what a site calls, decision 121);
  `scripts/compile-fail.sh [<fixture>]`, the refusals (one alone where named), each
  `Tests/CompileFail/*.swift`'s first error the one its first line names and each a row of
  `docs/compile-errors.md` (decision 107; a new refusal is added before the code that makes
  it); `scripts/linux.sh`, on Linux, the products cross-compiled with
  the Static Linux SDK of the machine's Swift, whose sha256 it pins (decision 91); `scripts/oldest-swift.sh`, where
  Docker is, a site on the last commit built and run with the oldest Swift the kit takes, which GitHub runs at each push
  to main (decision 91); `swift run generate` and
  `swift run examples [<directory>]` are the Swift steps of `npm run generate`, each run alone: `generatedFiles`
  (`Sources/generate/Generate.swift`) and `Sources/examples/Examples.swift` say what they write, and none of it is edited
  by hand.

## Working here

- An intermittent browser test failure is traced to its root cause; never rerun until it passes.
- Parallel agents get a worktree each, in the one directory git, OneGate's standard (a hidden folder), Playwright
  and the pointers test skip (`git worktree add --detach .claude/worktrees/<task> main`, then `npm ci` in it). A
  worktree iterates narrow with the Playwright container named for its checkout. Remove a worktree only after its
  commits are on `main`.
- A measured number names its source (`reference/`); a guess says so.
- A commit is one change. Its subject says what now holds, as a sentence ("ConsoleButton: a nil confirm
  asks nothing", "Decision 135: the kit ships the confirm dialog's script"); its body says why and what
  was weighed, not which files were edited.

## Tagging a version

- A commit on main first writes the version into README.md's package line, which `browser/docs/readme.test.ts` holds to
  the newest tag, so a tag without it fails main's unit step; and into step 1 of its "From the old addresses" where the
  version takes another minor version of TypedHTML.
- GitHub's gate (`gh run list -R at-least/cider-ui --branch main`) notes Linux on that commit, and
  `on-mini one-gate test --all --note` macOS; `one-gate passed <commit>` then names both. Two runs on it are read by
  themselves: `oldest-swift`'s (decision 91), and CodeQL's, whose log (`gh run view <run> -R at-least/cider-ui --log`)
  is searched for `error:`, as its Swift job builds with the runner's default Xcode and may end green though a build
  failed (`expect-error:` is a setting it prints). A red run is read by `gh run view <run>` first, as a job that no
  runner took has no `error:` either; and a green one built the first package that builds alone, as a rule
  `Tests/LintFixture/Cards`, which takes CiderSite and not CiderConsole.
- The tag is annotated, in the form of the last one
  (`git cat-file -p "$(git describe --tags --abbrev=0 --match '[0-9]*')"`, as a checkout may hold tags that are no
  version): what the version is; what a site writes to take it; each call that changes, old and new; what is refused,
  drawn and written otherwise, by the input that changes and not the one that showed the fault; what a Zola site
  changes; then `Gate:` and `Untested:`.
- The tag's message tells a rule that changes for one parameter for each parameter that follows the same rule. For a
  site's test that compares bytes, it names each served path that has another hash (the two stylesheets and each script)
  and each new class with what it sets, one of a shape that the site may style too among them. For which lints a target
  takes, it names README.md's "Use it", whose one sentence has every kind of target, and does not say it again.
- The kit takes one minor version of TypedHTML alone, so a site moves to both in one change, and the tag says so where
  the minor version changed.

## On macOS

CiderUI's checkout is on boss, in `~/projects/cider-ui`, where work is read and given out; boss builds, tests and gates
nothing. Linux's half of the gate, the browsers in Docker and the cross-compile among it, runs on a worker: in a fleet
round's clone, or from the checkout by `on-worker <program> …` (`on-worker one-gate test`). What only the mini can do is
run from the checkout by `on-mini <program> …`. Each of the two runs the program on its machine, on what the checkout
holds, committed or not, and gives back its output and status; a file it writes there stays there. What the mini is for:

- `npm run safari`.
- The probes that read Safari or the Mac's system font: `node reference/press/ios.ts`, and
  `node reference/tracking/probe.ts`'s `safari`, `ios` and `chrome` runs.
- `node reference/asc/probe.ts`, as the signed-in Chrome profile it reads is the mini's.
- The gate's `unit-mac` and `plugin-mac` steps, which a `one-gate test` on a worker leaves to the Mac, and on the Mac's
  Swift the steps that run on both systems, the build and the Swift tests among them: `on-mini one-gate test` runs them
  before the change lands, and `fleet gates` by night once it is on main. `compile-fail` and `plugin` are Linux's alone
  (decision 91).
