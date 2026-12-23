---
paths:
  - "components/**"
  - "Sources/CiderSite/**"
  - "Sources/CiderConsole/**"
  - "Sources/examples/**"
---

# A part: its CSS, its Swift type, its examples

Read first: `DESIGN.md`'s "What a component is", rules 1–14, and the decisions the part's files
cite.

One directory per part, `components/<set>/<name>/` (rule 1), `<name>` the kebab-case name of the Swift type
that writes it (`PillButton`: `pill-button`, `cui-pill-button`, `pill-button.look.ts`; `browser/harness/names.test.ts`):

- `<name>.css` — the block `cui-<name>`; what varies is an attribute (rule 2); tokens only
  (rule 7); what is inside sits behind `:where()` (rule 4); hover inside
  `@media (hover: hover)` (rule 5).
- `examples/<id>.html` — the **one copy** of the markup, written by `swift run examples` from the
  fixtures in `Sources/examples` (decision 78); never edited by hand but the file
  `handWritten` names.
  `swift run examples` writes `dist/console-confirm.js` beside them, from
  `ConsoleConfirmDialog.script` (decision 135).
- `<name>.look.ts` — `export const table = look(import.meta.dirname, [...])`: the cases, each check's wants a `record` (apple.com's, `reference/apple.com/records/`, or a
  live TypeScript probe's, `reference/<probe>/records.ts`), an `asc` (App Store Connect's,
  `reference/asc/records/`), a `tb` (its toolkit's tokens, `reference/asc/records/tokens.ts`) or a `kit`
  value with its reason (decision 102).

## Changing a part, in order

1. The part's CSS, with a rule for each new class, and `npm run dist`: the Swift build refuses a class of a set that
   its `dist/<set>.css` does not have (decision 99).
2. The Swift part (`Sources/CiderSite/<Part>.swift` or
   `Sources/CiderConsole/Console<Part>.swift`, named by decision 98), and its fixture in
   `Sources/examples/SiteExamples.swift` or `ConsoleExamples.swift`; a `cui-` class or id
   written only in its module's `Kit.swift` (decision 83). `swift test`.
3. `npm run generate`, and read the diff of what it wrote.
4. The part's browser cases: `npm run pw -- --part=<name> --project=chromium`.
   A failure's table names the stylesheet to mend, or the want's source when the look moved on
   purpose. A change to the confirm contract (`ConsoleConfirm`, `ConsoleConfirmDialog`, the
   dialog's or the button's names the script reads, decision 135) also runs
   `npm run pw -- browser/confirm --project=chromium`, the script under htmx.
5. A new or changed example has no value yet: its look table's is written in it, with its reason
   or its record; its pictures are compared at integration by `npm run pictures` (AGENTS.md).
6. `one-gate test`, then one commit for the step (rule 14).

## Pitfalls

- A changed parameter of a part breaks every site's call at its next bump; note it in the commit
  message (decision 1).
- Prefix an id the kit names by itself with `cui-` (`cui-console-sidebar`); an id derived from the
  page's name or id extends it (`<name>-error`, `<id>-body`).
