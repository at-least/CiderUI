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
- `one-gate test --all`, every step of the system it runs on, runs at a push to main: Linux's on GitHub's machine
  (`.github/workflows/gate.yml`), in the container `one-gate.Dockerfile` makes, and macOS's on the mini, by its
  `one-gate test-main`; by hand only for a version (Tagging a version). `one-gate passed` reads the notes those runs leave. A change made
  on the Mac that touches what a step left to Linux reads (the browsers, the cross-compile, the compile-fail fixtures,
  CiderLint's whole fixture) is pushed to a branch `mac/<subject>` first, which GitHub runs too, and main fast-forwards
  to it once Linux passed.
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
  HEAD, each from its commit, compared pixel for pixel: run at integration before a push that
  changes CSS or examples, on a tree whose `dist/`, `fonts/` and `components/` are committed (it
  refuses one that is not, naming the paths) and whose HEAD holds the base's every commit (it refuses one that does not:
  merge the base first); it fails unless the messages of the commits from the base to HEAD
  name between them, in `Pictures-changed:` lines, exactly the pictures changed (it prints the line to write): each
  commit names its own, and one that draws a picture as it was at the base names it too. A commit that changes a
  stylesheet, an example or a font without such a line is refused once a later run of the gate reads it, and a pushed one
  keeps its message, so `node scripts/pictures-lines.ts` is run after the commit; one pushed without it goes on in a new
  branch from `origin/main`, onto which its commits are picked and given the line. A name that is a picture on
  neither side is refused, as that of one the branch added and took away again is. A part a commit renames is
  its `Pictures-renamed: <base part> -> <head part>` line's, and a later commit may rename it again. It names the
  directory of each changed picture's before, after and diff: look at them.
- `npm run generate` — every generated file, after changing a part: `dist/`, the Zola theme's sheet and CiderLint's
  tables of slots and kit names (`npm run dist`, decision 104), as the Swift build refuses a class `dist/` does not have
  (decision 99); then `swift run examples`, `dist/` again from the examples it wrote, and `swift run generate`; read
  the diff of what it wrote.
- `npm run safari -- [--mac | --ios] [<part>...]` — the look tables in real Safari on the mini's
  host, then on an iOS simulator's iPhone that `one-gate simulator` makes for the run and deletes after, at integration on `main`;
  `--mac` or `--ios` runs one alone. The screen must be unlocked and shown; the run waits on the macOS UI tests' lock
  (`~/Library/Caches/macos-ui-tests.lock`), sets the Mac's appearance light and gives it back.
  Each target of each run appends a line to `~/Library/Caches/ciderui/safari.jsonl`: its tally, or the
  refusal or the error that ended it.
- `node reference/apple.com/probe.ts <page>` — apple.com's page read live, run by hand in Playwright's
  image, by the command a run outside it is refused with: writes `reference/apple.com/records/<page>.ts`, the
  probes the look tables and the sweeps (`record(...)` calls of a page imported from there) read.
  A reader naming a probe no record holds fails `reference/apple.com/apple.test.ts` and `one-gate test`'s tsc: run
  the page again, or write the value `kit(reason)`.
- `node reference/press/probe.ts` — the same pages' buttons under a real mouse, read live, run by hand in that image:
  writes `reference/press/records.ts`.
- `node reference/asc/probe.ts --login | --run <spec>` — App Store Connect, read live in the owner's
  signed-in Chrome, run by hand: writes `reference/asc/records/` (the probes of `asc(...)` calls and
  the tokens a reader of `tokens.ts` names) once what the page handed back passes its check.
- `node reference/tracking/probe.ts run|analyze <browser> <mode> | derive | tables` — the tracking probe
  (`reference/tracking/MEASURED.md`): `derive` writes `reference/tracking/table.ts` from its results.
- The Swift kit (`Sources/`, `Plugins/` and `Tests/`, its `Package.swift` at the root; TypedHTML by its https URL and version): `swift build`, `swift test` (iterate with `--filter`;
  `swift test --filter AcceptanceTests`, the tests through what a site calls, decision 121);
  `scripts/compile-fail.sh [<fixture>]`, the refusals (one alone where named), each
  `Tests/CompileFail/*.swift`'s first error the one its first line names and each a row of
  `docs/compile-errors.md` (decision 107; a new refusal is added before the code that makes
  it); `scripts/linux.sh`, on Linux, the products cross-compiled with
  the Static Linux SDK of the machine's Swift, whose sha256 it pins (decision 91); `scripts/oldest-swift.sh`, where
  Docker is, a site on the last commit built and run with the oldest Swift the kit takes, which GitHub runs at each push
  to main (decision 91); `swift run generate` rewrites
  `Sources/CiderIcons/Lucide.generated.swift` from npm's lucide-static (`npm ci`),
  `Sources/*/*Stylesheet.generated.swift` from `dist/`,
  `Sources/CiderConsole/ConsoleConfirmScript.generated.swift` from `dist/console-confirm.js`,
  `Sources/CiderFonts/Font.generated.swift` from `fonts/`, each set's
  `Autocomplete.generated.swift` from `Sources/generate/Autocomplete.swift` and each set's
  `Refusals.generated.swift` from its parts (never edited by hand); `swift run examples` writes every
  `components/*/*/examples/*.html` from `Sources/examples` (decision 78) and `dist/console-confirm.js`
  from `ConsoleConfirmDialog.script` (decision 135), `swift run examples <directory>`
  the same paths under the directory.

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
- The kit takes one minor version of TypedHTML alone, so a site moves to both in one change, and the tag says so where
  the minor version changed.

## On macOS

CiderUI is developed on boss, in `~/projects/cider-ui`. What only the mini can do is run from a checkout there by
`on-mini <program> …`, which runs the program on the mini on what the checkout holds, committed or not, and gives back
its output and status; a file it writes there stays there:

- `npm run safari`.
- The probes that read Safari or the Mac's system font: `node reference/press/ios.ts`, and
  `node reference/tracking/probe.ts`'s `safari`, `ios` and `chrome` runs.
- `node reference/asc/probe.ts`, as the signed-in Chrome profile it reads is the mini's.
- The gate's `unit-mac` and `plugin-mac` steps, which a `one-gate test` on boss leaves to the Mac, and on the Mac's Swift
  the steps that run on both systems, the build and the Swift tests among them: `on-mini one-gate test` runs them before
  the change lands, and the mini's `one-gate test-main` once it is on main. `compile-fail` and `plugin` are Linux's alone
  (decision 91).
