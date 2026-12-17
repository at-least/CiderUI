# ciderui

Decisions and their reasons are in `DESIGN.md` (numbered and cited across the repository; a new one
takes the next number); `.claude/rules/` loads when its paths are touched. Every file but `README.md`
is written for agents.

## Commands

- `gate test` — the gate (decisions 102, 106), OneGate's (`Gate/`, on the version its `Package.swift` pins; its
  README is the gate's manual): OneGate's standard first (swift-format, tsc, oxlint, Stylelint and Biome's layout by
  its own configuration, which the repository holds none of: `gate format` rewrites the layout and sorts the imports),
  then the gate's own tests, then the part `ciderui` (`Gate/Sources/CiderGate/CiderPart.swift`): its checks, which end
  the gate where one fails (the two rules of this repository, `source-rules`: no `newCDPSession` but in apple.com's
  probe, and no browser package imported by the files that load in node with no browser; `dist`, which fails where a
  committed generated file was stale; `go-last-names`, which fails where `docs/go-last-names.txt` was, rewriting it as
  `scripts/go-last-names.sh` does; the Swift build), then every test step to its end (the unit tests of `browser/` and
  `reference/`, the Zola theme's with its pinned Zola; `npm audit`, which needs the network; the examples; each Swift
  test target; the compile-fail fixtures; the CiderLint plugin; on Linux alone, as GitHub's Mac has no Docker, every
  look table and sweep in Playwright's image, Chromium, WebKit and Firefox, and the cross-compile with the Static Linux
  SDK; on macOS alone the Safari harness's unit tests, `browser/safari/safari.test.ts`). `gate test` runs the test
  steps whose `reads` hold a change and names the ones it skipped and the ones it left to the other system.
  `gate test --all --note` runs on GitHub's Linux and Mac for each push to main or to a branch `mac/<subject>`
  (`.github/workflows/gate.yml`), and `gate passed` reads the notes it leaves; a change whose steps left to Linux it
  touches (the browsers, the cross-compile) is pushed to `mac/<subject>` first, and main fast-forwards to it once both
  systems passed. By hand `gate test --all` runs only before a release. Whoever writes a change runs what it
  touched (`gate test`, or its format, build, rule checks, its own tests and their neighbours) and names in `Gate:`
  the tests that ran and their count (a `swift test --filter` that matches nothing passes too). `npm ci` first in a
  new checkout, which the Swift tests need too (Lucide is npm's). Iterate narrow:
  a part's look table `npm run pw -- --part=<name> --project=chromium` (repeatable; a name of no
  part is refused; a failure prints the command that reruns its case alone) or a sweep's
  `npm run pw -- browser/<sweep> --project=chromium`, seconds, in a container kept for the checkout;
  `CIDERUI_FIREFOX=1` adds Firefox to an `npm run pw` run. Playwright is launched by `npm run pw` alone:
  `npx playwright test` is refused. A run refuses stylesheets `npm run dist` did not build from the tree as it is
  (the `stale` project every engine's depends on; `npm run pw` and `npm run safari` build them first). Each run
  prints its failures and its tally from Playwright's JSON report (`browser/harness/report.ts`), which the gate reads.
- `npm run pictures [-- <base>]` — every example's picture at the base (`origin/main`) and at
  HEAD, each from its commit, compared pixel for pixel: run at integration before a push that
  changes CSS or examples, on a tree whose `dist/`, `fonts/` and `components/` are committed (it
  refuses one that is not, naming the paths); it fails unless HEAD's message has `Pictures-changed:` lines naming
  exactly the pictures changed (it prints the line to write), and names the directory of each
  changed picture's before, after and diff: look at them.
- `npm run generate` — every generated file, after changing a part: `dist/`, the Zola theme's sheet and CiderLint's
  tables of slots and kit names (`npm run dist`, decision 104), as the Swift build refuses a class `dist/` does not have
  (decision 99); then `swift run examples`, `dist/` again from the examples it wrote, and `swift run generate`; read
  the diff of what it wrote.
- `npm run safari -- [--mac | --ios] [<part>...]` — the look tables in real Safari on the mini's
  host, then on an iOS simulator's iPhone that `gate simulator` makes for the run and deletes after, at integration on `main`;
  `--mac` or `--ios` runs one alone. The screen must be unlocked and shown; the run waits on the macOS UI tests' lock
  (`~/Library/Caches/macos-ui-tests.lock`), sets the Mac's appearance light and gives it back.
  Each target of each run appends a line to `~/Library/Caches/ciderui/safari.jsonl`: its tally, or the
  refusal or the error that ended it.
- `node reference/apple.com/probe.ts <page>` — apple.com's page read live, run by hand in the image
  `scripts/pw.ts` names (its header's command): writes `reference/apple.com/records/<page>.ts`, the
  probes the look tables and the sweeps (`record(...)` calls of a page imported from there) read.
  A reader naming a probe no record holds fails `reference/apple.com/apple.test.ts` and `gate test`'s tsc: run
  the page again, or write the value `kit(reason)`.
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
  the Static Linux SDK of the machine's Swift, whose sha256 it pins (decision 91); `swift run generate` rewrites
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

## On macOS

CiderUI is developed on lab, in `~/projects/CiderUI`. What only the mini can do runs in the mini's checkout,
`/Volumes/projects/CiderUI`, asked from lab with `ask-mini CiderUI "<message>"`, the message naming the pushed commit
and the command to run:

- `npm run safari`.
- The probes that read Safari: `node reference/press/ios.ts`, and `node reference/tracking/probe.ts`'s `safari` and
  `ios` runs.
- `node reference/asc/probe.ts`, as the signed-in Chrome profile it reads is the mini's.
- The gate's `unit-mac` step, which a `gate test` on lab leaves to the Mac: GitHub's on a push, or the mini's
  `gate test`.
