# ciderui's Go checks and where the Swift design catches them

The Go kit is gone (decision 106); this is the record of its port, its Go names those of the tag go-last and the
commits before it (`swift/docs/go-last-names.txt`, which `swift/scripts/go-last-names.sh` writes). ciderui's Go parts (`go/site`, `go/console`) checked at run time what Go's types cannot hold: each `need.*`,
`attr.Dataset` and `panic` of a part, the document's, the `CheckMarkup` run and `ciderui check`'s `cui-` rule. This file
maps each to where the Swift design catches it, then compares what each language's API can say.

Where a check went:

- **compile**: the compiler refuses the wrong call; a `swift/Tests/CompileFail` snippet holds the refusal (named in the row).
- **by construction**: the wrong state has no spelling, so there is nothing to refuse (no parameter, no list to
  miscount).
- **runtime**: the part's init traps on the site's line (decision 85); an exit test in
  `swift/Tests/AcceptanceTests/{Site,Console}PreconditionTests.swift` holds each rule. "Words", "ID" and "lang" are TypedHTML's
  rules (`Words`; `ID` and `FormName`; `LanguageTag`), checked by the element a part builds, with the part's line
  (decisions 86 and 94); "URL", "kit class", "two hrefs" and "script data" are the kit's.
- **check()**: TypedHTML's page check, in a site's test.
- **gone**: no longer a check, with why.

## Counts

| | compile | by construction | runtime | check() | gone | total |
|---|---|---|---|---|---|---|
| site | 16 | 2 | 15 | 1 | 1 | 35 |
| console | 22 | 13 | 29 | 1 | 1 | 66 |
| both | 38 | 15 | 44 | 2 | 2 | 101 |

The runtime rows by rule (a test derives this table and the one above from the rows below, decision 100):

| rule | rows |
|---|---|
| Words | 26 |
| URL | 6 |
| ID | 4 |
| kit class | 2 |
| two hrefs | 2 |
| script data | 2 |
| lang | 2 |

Trap sites, the parts' calls of each rule of the kit's (outside the support that defines it, `extension CallSite`,
and the sets' Kit.swift), and of TypedHTML's `ID.extended(by:)`; TypedHTML's `Words`, `FormName` and `LanguageTag`
trap in each element a part builds of them, not counted:

| call | rule | sites |
|---|---|---|
| `requireURL` | an empty URL | 6 |
| `requirePageClasses` | a page's class of the kit's (`Page`'s `mainClass:` since decision 111; the chart's plot and bars none since decision 117) | 15 |
| `requireDistinct` | two items of one href | 2 |
| `scriptData` | a page's `data-*` of the part's own, in `ConsoleButton.ScriptData`'s and `PillButton.ScriptData`'s inits | 2 |
| `require` | a pattern on a number input, in `ConsoleField`'s (decision 110); a custom command without `--`, in `ConsoleButton`'s (decision 122); an empty title, in `ConsoleDialog`'s (decision 126) | 3 |
| `extended` | TypedHTML's id rule, on an id a part derives | 7 |

## The site set's checks

| # | Go | Swift | Where |
|---|---|---|---|
| 1 | `need.Field("site.Btn", "a Label")` | `PillButton(label: Words)`; `""` traps; a `String` variable does not compile (`words-from-string`) | runtime (Words) |
| 2 | `need.Unset` `Btn[thtml.A]` `Element.Children` | no `children:`: the pill builds its `<a>` (`pill-link-children`) | compile |
| 3 | `need.Unset` `Btn[thtml.Button]` `Element.Children` | the same for its `<button>` (`pill-button-children`) | compile |
| 4 | `attr.Dataset("site.Btn", …)` on the page's `data-variant`, `data-size` | no `dataset:`; `PillButton.Variant?`, `.Size?` (`pill-dataset`, `pill-primary-variant`, `pill-medium-size`) | compile |
| 5 | `need.Unset("site.Dl", "Element", "Children")` | `DescriptionList(items:)` builds its rows (`description-list-children`) | compile |
| 6 | `need.Field("site.Field.Input", "a Name")` | `TextField(id: ID)` required, the input's id and, as `FormName(id)`, its name; `""` traps in TypedHTML's `FormName` rule, whitespace in its `ID` rule, where the input takes it | runtime (ID) |
| 7 | `need.Field("site.Field", "a Label")` | `label: Words` | runtime (Words) |
| 8 | `need.Unset` Field `Input.Type` | `type: TextField.Kind?`, nil a text input (`text-field-type`, `text-field-type-text`) | compile |
| 9 | `need.Unset` Field `Input.ID` | the field's `id:` is the input's id and name, so no `name:` apart (`text-field-name`) | compile |
| 10 | `need.Unset` Field `Input.Placeholder` | no `placeholder:` (`text-field-placeholder`) | compile |
| 11 | `need.Unset` Field `Input.ARIA.Describedby` | no `aria:` (decision 95; `text-field-aria`) | compile |
| 12 | `need.Unset` Field `Input.ARIA.Invalid` | the same; `validity: TextField.Validity?` writes it (`text-field-error-and-invalid`) | compile |
| 13 | `need.Field("site.Footer", "a Copyright")` | `GlobalFooter(copyright: Words)` | runtime (Words) |
| 14 | `need.Field("site.GlobalNav", "a Home")` | `home: URLValue`; `""` traps | runtime (URL) |
| 15 | `need.Field("site.GlobalNav", "a Wordmark")` | `wordmark: Words` | runtime (Words) |
| 16 | `need.Some("site.GlobalNav", "Links")` | `link:` required, `otherLinks:` the rest (`globalnav-without-links`) | compile |
| 17 | `need.Field("site.GlobalNav", "an AriaLabel")` | `ariaLabel: Words` | runtime (Words) |
| 18 | `need.Field("site.GlobalNav", "a SkipLabel")` | `skipLabel: Words` | runtime (Words) |
| 19 | `need.Field("site.GlobalNav", "an OpenAriaLabel")` | `openAriaLabel: Words` | runtime (Words) |
| 20 | `need.Field("site.GlobalNav", "a CloseAriaLabel")` | `closeAriaLabel: Words` | runtime (Words) |
| 21 | `need.Field("site.GlobalNav.Links[i]", "a Label")` | `GlobalNav.Link(label: Words)`, trapping on the link's own line | runtime (Words) |
| 22 | `need.Field("site.GlobalNav.Links[i]", "an Href")` | `action: .link(_:)` or `.post(_:)`; `""` traps on the link's line | runtime (URL) |
| 23 | `need.Unset("site.Message", "Element", "Role")`, a line | no `role:`: `error:` decides it (`message-role`) | compile |
| 24 | the same, blocks | the same init, `.blocks(_:)` | compile |
| 25 | `attr.Dataset("site.Message", …)` on the page's `data-state` | no `dataset:` (`message-dataset`) | compile |
| 26 | `need.Field("site.OptionGroup.Input", "a Name")` | `OptionGroup(name: ID)`; the radios' name is `FormName(name)` and their ids extend it by `ID.extended(by:)`, trapping on the group's line | runtime (ID) |
| 27 | `need.Unset` OptionGroup `Input.Type` | no `type:` (`option-type`) | compile |
| 28 | `need.Unset` OptionGroup `Input.ID` | no `id:` (`option-id`) | compile |
| 29 | `need.Unset` OptionGroup `Input.Value` | a radio's value is its `OptionGroup.Option(value:)`; no parameter for the input's | by construction |
| 30 | `need.Unset` OptionGroup `Input.Checked` | no `checked:`: `value:` decides it (`option-checked`) | compile |
| 31 | `need.Field(document.Page Owner, "a Lang")` | `Page(lang: LanguageTag)`: a `String` does not compile (`page-lang-from-string`); `""` traps where `Document` takes it | runtime (lang) |
| 32 | `need.Field(…, "a Stylesheet")` | no `stylesheet:`: the page links `SiteStylesheet.path` (decision 90) | by construction |
| 33 | `site.Page` and `example.Render` panic under `go test` on `thtml.CheckPage`'s refusals | a site's test calls `page.document.check()`; every example is checked as a fragment | check() |
| 34 | the same on `CheckMarkup`'s kit rules | gone for a site's own markup: no part sees an element the site builds; the parts' own cannot break them (`Kit` not public, `kit-class`; its classes held to ciderui's stylesheets); rule by rule under "The markup checks' rules" | gone |
| 35 | `ciderui check` refuses a `cui-` literal outside ciderui | a part's `class:` holding the kit's class (but `TypeStyle`'s, `Scheme`'s) traps; CiderLint refuses the literal itself in a site's sources at build (decision 104) | runtime (kit class) |

## The console set's checks

| # | Go | Swift | Where |
|---|---|---|---|
| 1 | `ConsoleBanner` panics on no color | `color: ConsoleColor`, not optional (`console-banner-neutral`) | compile |
| 2 | `ConsoleStatus` panics on no color | the same (`console-status-neutral`) | compile |
| 3 | `need.Unset` Checkbox `Input.Type` | no `type:` (`console-checkbox-type`) | compile |
| 4 | `ConsoleBtn` panics on no Label and no Element ID | `ConsoleButton(label: Words, …)`, or, for a script's words, the init with no `label:` and a required `id: ID` (`console-button-without-label-or-id`); `""` traps by the Words rule | compile |
| 5 | `need.Unset` Btn `thtml.A` `Element.Children` | no `children:` (`console-button-children`) | compile |
| 6 | `need.Unset` Btn `thtml.Button` `Element.Children` | the same | compile |
| 7 | `attr.Dataset` on the page's `data-variant`, `data-color`, `data-size`, a link | no `dataset:` (`console-button-dataset`); a script's data is `ConsoleButton.ScriptData`, whose init traps on its own line on `variant`, `color` or `size` (decision 96) | runtime (script data) |
| 8 | the same, a button | the same | runtime (script data) |
| 9 | `need.Field` Content.Back "an Href" | `ConsoleContent.Back(href:)`; `""` traps on the back's line | runtime (URL) |
| 10 | `need.Field` Content.Back "a Label" | `label: Words` (`console-back-without-label`) | runtime (Words) |
| 11 | `need.Field` Dialog `Element` "an ID" | `ConsoleDialog(id: ID)` required (`console-dialog-without-id`, `console-dialog-id-from-string`); `""` or whitespace traps in `ID.extended(by:)` | runtime (ID) |
| 12 | `need.Some` Dialog `Actions` | `action:` required (`console-dialog-without-action`) | compile |
| 13 | `need.Unset` Dialog `ARIA.Labelledby` | no `aria:` (decision 95; `console-dialog-aria`) | compile |
| 14 | `need.Unset` Dialog `ARIA.Describedby` | the same | compile |
| 15 | `need.Unset` Dialog `Element.Children` | no element: `children:` is the body the part writes | by construction |
| 16 | `need.Field` Chart "an AriaLabel" | `ariaLabel: Words` | runtime (Words) |
| 17 | `need.Field` Chart.Axis "a Start" | `ConsoleChart.Axis(start: Words, end: Words)` (`console-chart-without-axis`) | runtime (Words) |
| 18 | `need.Field` Chart.Axis "an End" | the same | runtime (Words) |
| 19 | `need.Unset` Chart `Plot.Children` | no plot: the chart draws its own from its bars (decision 117; `console-chart-plot`) | by construction |
| 20 | `need.Field` Chart.Scale "a Peak" | `peakLabel: (Int) -> Words`, the page's words from the peak the chart reads off its bars (decision 117) | runtime (Words) |
| 21 | `need.Field` Chart.Scale "a Half" | the chart writes it, half the peak (decision 117; `console-chart-scale`) | by construction |
| 22 | `need.Unset` Chart.Bars[i] `Mark.Children` | `ConsoleChart.Bar` has no children | by construction |
| 23 | `need.Unset` Chart.Bars[i] `Mark.Fill` | no `fill:` (`console-chart-bar-fill`) | compile |
| 24–30 | `need.Unset` Chart.Bars[i] `Mark.FillOpacity`, `Stroke`, `StrokeWidth`, `StrokeOpacity`, `Opacity`, `VectorEffect`, `Style` | no such parameter: the paint is console-chart.css's | by construction (7) |
| 31 | `need.Field` Disclosure "a Title" | `title: Words` | runtime (Words) |
| 32 | `need.Field` Field "a Label" | `label: Words` | runtime (Words) |
| 33 | `need.Field` Field.Control "an ID" | `ConsoleField(id: ID)` required; `""` traps in TypedHTML's `ID` rule; `control: ConsoleField.Control` (`console-field-without-control`) | runtime (ID) |
| 34 | `need.Unset` Field `Control.ARIA.Describedby` | no `aria:` (`console-field-aria`) | compile |
| 35 | `need.Unset` Field `Control.ARIA.Invalid` | the same; `error:` implies it (`console-field-invalid`) | compile |
| 36 | `need.Field` Empty "a Size" | `size: ConsoleEmptyState.Size` (`console-empty-state-without-size`) | compile |
| 37 | `need.Field` Empty "a Title" | `title: Words` | runtime (Words) |
| 38 | `need.Unset` Message `Element.Role`, blocks | no `role:` (`console-message-role`) | compile |
| 39 | the same, a line | the same | compile |
| 40 | `attr.Dataset` Message on the page's `data-state`, blocks | no `dataset:` (`console-message-dataset`) | compile |
| 41 | the same, a line | the same | compile |
| 42 | `need.Field` Sidebar "an AriaLabel" | `ariaLabel: Words` | runtime (Words) |
| 43 | `need.Field` Sidebar "a Home" | `home: URLValue`; `""` traps | runtime (URL) |
| 44 | `need.Field` Sidebar "a Wordmark" | `wordmark: Words` | runtime (Words) |
| 45 | `need.Field` Sidebar "a SkipLabel" | `skipLabel: Words` | runtime (Words) |
| 46 | `need.Field` Sidebar "an OpenAriaLabel" | `openAriaLabel: Words` | runtime (Words) |
| 47 | `need.Field` Sidebar "a CloseAriaLabel" | `closeAriaLabel: Words` | runtime (Words) |
| 48 | `need.Some` Sidebar `Sections` | `section:` required (`console-sidebar-without-section`) | compile |
| 49 | `need.Some` Sidebar.Sections[i] `Items` | `ConsoleSidebar.Section(item:)` required (`console-sidebar-section-without-item`) | compile |
| 50 | `need.Field` Sidebar item "an Href" | `ConsoleSidebar.Item(href:)`; `""` traps on the item's line | runtime (URL) |
| 51 | `need.Field` Sidebar item "a Label" | `label: Words` | runtime (Words) |
| 52 | `ConsoleSidebar` panics on two items of one href | traps naming both places (a keyed shape weighed, decision 93) | runtime (two hrefs) |
| 53 | `need.Some` Table `Columns` | `column:` required (`console-table-without-column`) | compile |
| 54 | `need.Unset` Table `Body.Children` | `ConsoleTableBody` has no rows (`console-table-body-children`) | compile |
| 55 | `need.Field` Table.Columns[i] "a Label" | `ConsoleTableColumn(label: Words)`, trapping on the column's line | runtime (Words) |
| 56 | `ConsoleTable` panics on a row of another number of cells | each column writes its cell of a record (decision 97): no row holds cells to miscount; a column of another record does not compile (`console-table-column-of-another-row`) | by construction |
| 57 | `need.Field` Tabs "an AriaLabel" | `ariaLabel: Words` | runtime (Words) |
| 58 | `need.Some` Tabs `Tabs` | `tab:` required (`console-tabs-without-tab`) | compile |
| 59 | `need.Field` Tabs[i] "a Label" | `ConsoleTabs.Tab(label: Words)` | runtime (Words) |
| 60 | `need.Field` Tabs[i] "an Href" | `href: URLValue`; `""` traps on the tab's line | runtime (URL) |
| 61 | `ConsoleTabs` panics on two tabs of one href | traps naming both places | runtime (two hrefs) |
| 62 | `need.Field(document.Page Owner, "a Lang")` | `ConsolePage(lang: LanguageTag)` (`console-page-lang-from-string`); `""` traps | runtime (lang) |
| 63 | `need.Field(…, "a Stylesheet")` | no `stylesheet:`: the page links `ConsoleStylesheet.path` (decision 90) | by construction |
| 64 | `ConsolePage` and `example.Render` panic under `go test` on `thtml.CheckPage`'s refusals | `page.document.check()`; every example checked as a fragment | check() |
| 65 | the same on `CheckMarkup`'s kit rules | gone, as the site set's row 34 (`console-kit-class`, `console-scheme-class`); rule by rule under "The markup checks' rules" | gone |
| 66 | `ciderui check` refuses a `cui-` literal outside ciderui | a part's `class:` (a plot's, a bar's, a table body's) holding the kit's class (but `ConsoleTypeStyle`'s) traps; CiderLint refuses the literal itself in a site's sources at build (decision 104) | runtime (kit class) |

## The markup checks' rules

ciderui's Go `CheckMarkup` (markup.go, with what it knows of each class read off the built stylesheets by sheet.go),
which `site.Page`, `ConsolePage` and `example.Render` ran under `go test`, and `ciderui check` (exhaustruct and thtml's
analyzer) refused markup by these rules. Each is sorted by where the Swift kit stands on it (decision 101):

- **impossible**: no call compiles that breaks it; the row names the type or the missing parameter, and the
  `swift/Tests/CompileFail` snippet (this repository's, or TypedHTML's where the row says so) that holds the refusal.
- **ported**: a Swift test, a TypedHTML trap where the value is made, TypedHTML's `check()`, a TypeScript test of
  this repository over the built stylesheets (decision 102), or CiderLint over a site's own sources at build (decision
  104) refuses it; the tests this kit adds were each seen failing on a planted break.
- **dropped**: nothing refuses it, and the row says why. Go's `CheckMarkup` read the whole page, including the elements a
  site built; no test in this repository sees a site's page, and TypedHTML's `check()` takes no kit rules (TypedHTML
  decision 44), so a site's half of a rule is CiderLint's where its sources show it and dropped where they do not.

| | impossible | ported | dropped | total |
|---|---|---|---|---|
| rules | 11 | 16 | 7 | 34 |

| # | Go | Swift | Where |
|---|---|---|---|
| 1 | a `cui-` class the page's set lacks, with the nearest named (`TestCheckMarkupRefusesAClassTheKitLacks`), written by a part | a part writes only its set's `Kit` constants, each held to the stylesheets (`eachKitClassIsOneCiderUIsStylesheetsDefine`, `eachConsoleKitClassIsOneCiderUIsStylesheetsDefine`), and each class an example writes is one of its set's (`eachKitClassAnExampleWritesIsOneOfItsSets`) | ported |
| 2 | the same, on a site's own element (`Div(class: ["cui-btn"])`) | CiderLint refuses the `cui-` string in a site's sources at build, naming the part or the style to use (`siteFindings`; swift/scripts/plugin.sh's fixture); a kit class given to a part traps (the site set's row 35, the console set's row 66) | ported |
| 3 | a class of the other set, written by a part | `eachKitClassAnExampleWritesIsOneOfItsSets` reads each set's classes from its parts' stylesheets | ported |
| 4 | the same, by a site: a site part in a console page | `ConsoleContent(children:)` takes any `Flow`, a `PillButton` too, and no site made the mistake: crashcart's history and ciderui's from 2026-12-04 (searched 2026-12-11) put no site part in a console page | dropped |
| 5 | a class named by both sets' parts (`TestTheSetsOfClassesAreThoseOfThePartsFolders`) | `noClassIsNamedByBothSetsParts` | ported |
| 6 | a theme slot's utility (`text-(--cui-c-red)`) for the set's name of the color (`TestCheckMarkupNamesASlotsUtility`), in the kit's markup | `noExampleWritesAThemeSlotsUtility` | ported |
| 7 | the same, on a site's own element | CiderLint refuses it in a site's sources at build, naming the set's utility (`text-body` for `text-(--cui-c-text)`, from the table `npm run dist` writes off the built sheets, `test/stylesheets/` holding it equal) | ported |
| 8 | a class of no default without its attribute (`TestCheckMarkupRefusesAClassWithNoDefaultWithoutItsAttribute`) | `ConsoleBanner(color:)`, `ConsoleEmptyState(size:)` take no `nil` and no default (`console-banner-neutral`, `console-empty-state-without-size`) | impossible |
| 9 | a `data-*` value no rule of the element's classes selects: beyond its values, an attribute its classes do not take, either side of a child rule (`TestCheckMarkupRefusesADataValueNoRuleSelects`, `TestCheckMarkupRefusesADataValueNoRuleSelectsForItsClasses`), naming what the class takes in order (`TestCheckMarkupNamesTheAttributesAClassTakesInOrder`) | the values are the parts' enums (`console-banner-color-of-no-rule`), and `eachDataValueOnAKitClassIsOneThatClassSelects` holds each the examples write to a rule of that class, its failure naming the example, the element and the value, not what the class takes | ported |
| 10 | the same, set by a site on a part | no part takes a dataset (`pill-dataset`, `console-button-dataset`, `message-dataset`) | impossible |
| 11 | the same, a site's data on a console button | `ConsoleButton.ScriptData` traps on the button's own names, as `PillButton.ScriptData` on the pill's (the `scriptData` calls above) | ported |
| 12 | an `aria-*` state value outside its list (`TestCheckMarkupRefusesAnAriaStateValueARIALacks`) | TypedHTML's `ARIA` takes each state's own type (`aria-state-from-string`) | impossible |
| 13 | a console page's second `h1` (`TestCheckMarkupHoldsOnlyAConsolePageToOneH1`), by a part | `onlyConsoleContentWritesAnH1` | ported |
| 14 | the same, by a site | `ConsoleContent(children:)` takes an `H1`, and no site made the mistake: crashcart's pages write no `h1` of their own since they took `ConsoleContent`, and ciderui's from 2026-12-04 none in a console page (searched 2026-12-11) | dropped |
| 15 | the set read off the stylesheet the page links (`TestCheckMarkupReadsThePagesStylesheet`) | `Page` and `ConsolePage` link their own and take no stylesheet (`console-page-stylesheet`) | impossible |
| 16 | markup read as a browser does: comments, scripts, quotes, an attribute name in capitals (`TestCheckMarkupReadsHTMLAsABrowserDoes`, `TestCheckMarkupReadsAnAttributeNameInAnyCase`) | the markup read is TypedHTML's own, names in lowercase and values in double quotes (`startTagsReadAQuotedGreaterThanAndABareAttribute`); no page's text is read | dropped |
| 17 | thtml's page refusals carried after the kit's (`TestCheckMarkupCarriesThtmlsRefusalsAfterTheKitsOwn`) | TypedHTML's `check()`, on each example (`eachExampleIsCheckedAsAFragment`, `eachConsoleExampleIsCheckedAsAFragment`) and by a site on its page | ported |
| 18 | `deriveFacts`'s refusals of the stylesheets: a form it does not read, a theme color a set does not bind, two utilities for one prefix and slot, a class of no default whose values no rule selects, a set's variable bound to two slots (`TestDeriveFactsRefusesACSSFormItDoesNotRead` and the others) | the three a stylesheet can break (a theme color a set does not bind, two utilities for one prefix and slot, a set's variable bound to two slots) are held over the built sheets, each set and both together, by test/stylesheets/stylesheets.test.ts, each seen failing (the row is sorted by these three); a form it does not read was its own parser's, and a class of no default is a part's type's (row 8) | ported |
| 19 | each `data-*` selector of a set is a value some class of it takes (`TestEveryDataSelectorOfASetsStylesheetsIsAValueSomeClassOfItTakes`) | `eachDataValueOnAKitClassIsOneThatClassSelects` fails on a `[data-*]` selector of a form it does not read, so none passes its values in silence | ported |
| 20 | exhaustruct: a kit literal that leaves a field out | a parameter with no default is required (`pill-without-label`, `console-empty-state-without-size`) | impossible |
| 21 | `ciderui check`'s `cui-` literal outside ciderui | CiderLint, on a site's target, refuses any string holding `cui-` in its sources (row 2); the kit's own sources keep their rule, a `cui-` string in a module's Kit.swift alone (decision 83); the kit's constants are not public (`kit-class`, `console-kit-class`) | ported |
| 22 | thtml's `owns`: a site sets a field the part writes (`need.Unset`'s analysis twin) | a part takes no element (decision 80; `pill-link-children`, `console-button-children`) | impossible |
| 23 | thtml's `owns`: a tag naming a field the element lacks | Go's struct tags; no Swift counterpart | dropped |
| 24 | thtml: an element's required field left out | TypedHTML's required parameters (TypedHTML's `img-without-alt`, `head-without-title`) | impossible |
| 25 | thtml: a `var` of an element with its required fields unset | Go's zero value; Swift has none | dropped |
| 26 | thtml: a child of the wrong kind | TypedHTML's content protocols (TypedHTML's `div-in-p`, `li-in-div`) | impossible |
| 27 | thtml: a string, a conversion or a constant of another type where a closed value belongs | TypedHTML's enums (TypedHTML's `role-from-string`, `string-literal-for-input-type`) | impossible |
| 28 | thtml: a class or a value of a closed type the code computes from any string | `class:` takes `[Class]`, not `[String]` (TypedHTML's `class-from-string-variable`), but `Class(stringLiteral:)` called with a variable compiles | dropped |
| 29 | thtml: `thtml.Raw` written without its listing and a reason | `Raw` needs `@_spi(Raw) import TypedHTML` (TypedHTML's `raw-without-spi`); no reason is asked | impossible |
| 30 | thtml: an `Attr` whose name is no constant, or that has no name | TypedHTML's `Attribute(name: StaticString)` (TypedHTML's `attribute-with-computed-name`) | impossible |
| 31 | thtml: one class of several words | TypedHTML's `Class` traps where it is made | ported |
| 32 | thtml: an `Attr` the element has a field or a group for: `role`, `aria-*`, `hx-*`, `data-*`, `charset`, one written twice | TypedHTML's `attributes:` traps where the element is made (TypedHTML decision 28); `aria:` on an element of none does not compile (TypedHTML's `aria-on-meta`) | ported |
| 33 | thtml: a `role` or `aria-*` on an element ARIA in HTML gives none | TypedHTML's `check()` | ported |
| 34 | thtml: Go's shapes: a literal without field names, `new`, a pointer, a part declared by embedding, a pointer receiver, an `HTML` method missing, a `Render` never called, a `FlowPart` used as a value, a `Group` that only adds a level | Go's; a Swift part is a struct of TypedHTML's part protocols, which the compiler holds | dropped |

The Go parts' own refusals (`go/internal/need`, `attr.Dataset`, `document.Page`'s) are the two sets' tables above, a
row each; `go/internal/glyph` refuses nothing; `go/internal/example`'s `Check` (an example equal to what its Go part writes) is the Swift gate's `swift run examples` step (decision 78). `ciderui check`'s other Go tests (`TestExitCodeIsThreeForADiagnosticAndOneForAFailure`
and the rest) are the tool's, not rules.

## Each part's API

| Go | Swift |
|---|---|
| `site.Accordion{Items}`, `AccordionItem` | `Accordion(items:)`, `Accordion.Item(title:children:)` |
| `site.Btn[E]{Element, Label, Icon, Variant, Size, FullWidth}` | `PillButton(label:action:icon:variant:size:fullWidth:id:class:aria:hx:scriptData:)`, `.Action`, `.Variant?`, `.Size?`, `.ScriptData` |
| `site.Dl{Element, Items}`, `DlItem` | `DescriptionList(items:id:class:)`, `DescriptionList.Item(term:details:)` |
| `site.Field{Type, Input, Label, Error, Invalid, Help, Prefix}` | `TextField(id:type:label:value:autocomplete:validity:help:prefix:disabled:required:pattern:inputmode:spellcheck:autocapitalize:autocorrect:class:hx:)`, `.Kind`, `.Validity` |
| `site.Footer{Copyright, Href}` | `GlobalFooter(copyright:href:)` |
| `site.GlobalNav{…}`, `GlobalNavLink` | `GlobalNav(wordmark:home:link:otherLinks:ariaLabel:skipLabel:openAriaLabel:closeAriaLabel:)`, `GlobalNav.Link(label:action:)`, `GlobalNav.Action` |
| `site.Link{Element}` | `TextLink(href:id:class:children:)` |
| `site.Message[E]{Element, Error}` | `Message(content:isError:id:class:)`, `Message.Content` |
| `site.OptionGroup{Input, Value, Options}`, `Option` | `OptionGroup(name:value:options:disabled:required:class:hx:)`, `OptionGroup.Option(value:title:detail:)` |
| `site.Prose`, `site.Ribbon` | `Prose(children:)`, `Ribbon(children:)` |
| `site.Page{Lang, Title, Head, Children}` | `Page(lang:title:head:beforeMain:main:mainClass:afterMain:)`, which writes the `<main>` (decision 111) |
| `site.Type…` | `TypeStyle`; none in Go: `Scheme` |
| `ConsoleBadge`, `ConsoleBanner`, `ConsoleStatus` | `ConsoleBadge(label:color:)`, `ConsoleBanner(color:title:body:actions:)`, `ConsoleStatus(label:detail:color:)` |
| `ConsoleColorNeutral`, a badge's color | `ConsoleBadge(label:)`, `color:` left out: neutral is no `ConsoleColor` (`.neutral` refused, `console-badge-neutral`) |
| `ConsoleBtn[E]{Element, Label, Icon, Variant, Size, Destructive}` | `ConsoleButton(label:action:icon:variant:size:destructive:id:class:aria:hx:scriptData:)`, with `hx:` required beside `confirm:` for a button that asks, and `ConsoleButton(action:…id:…)` for a script's words; `.Action`, `.Command`, `.Variant?`, `.Size?`, `.ScriptData`; `ConsoleConfirm(question:action:detail:destructive:)`, its `hx(_:)` and `dataset` a form's |
| `ConsoleCard`, `ConsoleCode`, `ConsoleLink`, `ConsoleProse` | `ConsoleCard(title:actions:children:)`, `ConsoleCode(id:class:scriptData:children:)` and `.ScriptData`, `ConsoleLink(href:download:id:class:children:)`, `ConsoleProse(children:)` |
| `ConsoleChart{AriaLabel, Scale, Empty, Axis, Plot, Bars}` | `ConsoleChart(ariaLabel:peakLabel:empty:axis:bars:)`, `.Axis(start:end:)`, `.Bar(title:value:)`: the chart lays out its bars and writes its scale (decision 117) |
| `ConsoleCheckbox{Input, Label}` | `ConsoleCheckbox(label:name:value:checked:disabled:required:id:class:aria:hx:)` |
| `ConsoleContent{Sidebar, Back, Title, Detail, Children}` | `ConsoleContent(sidebar:back:title:detail:children:)`, `ConsoleContent.Back(href:label:)` |
| `ConsoleDialog{Element, Title, Children, Actions}` | `ConsoleDialog(id:title:children:action:otherActions:class:hx:)` and `ConsoleDialog(scriptTitledID:…)` for a title the page's script writes |
| `ConsoleDisclosure`, `ConsoleDl`, `ConsoleEmpty` | `ConsoleDisclosure(title:children:)`, `ConsoleDescriptionList(items:)` and `.Item`, `ConsoleEmptyState(size:title:detail:)` and `.Size` |
| `ConsoleField[C]{Label, Error, Control}` | `ConsoleField(label:error:id:control:name:disabled:required:autofocus:class:hx:)`, `.Control`, `.InputKind` |
| `ConsoleList{Rows}`, `ConsoleListRow` | `ConsoleList(rows:)`, `ConsoleList.Row(title:detail:children:)` |
| `ConsoleMessage[E]{Element, Error}` | `ConsoleMessage(content:isError:id:class:)` and `ConsoleMessage(content:isError:preservedID:class:)` for `hx-preserve`, `.Content` |
| `ConsolePage{Lang, Head, Scheme, Content, Overlays}` | `ConsolePage(lang:head:scheme:content:overlays:)` |
| `ConsoleSection`, `ConsoleSidebar{…}`, `ConsoleMenuSection`, `ConsoleMenuItem` | `ConsoleSection(title:detail:children:)`, `ConsoleSidebar(wordmark:home:section:otherSections:ariaLabel:skipLabel:openAriaLabel:closeAriaLabel:footer:current:)`, `.Section(title:item:otherItems:)`, `.Item(href:label:icon:)` |
| `ConsoleTable{Columns, Rows, Body}`, `ConsoleTableCell` | `ConsoleTable<Row>(column:otherColumns:rows:body:)`, `.row(_:)`, `.tbody`, `ConsoleTableColumn<Row>(label:isFigure:cell:)`, `ConsoleTableBody(id:class:hx:)`, `ConsoleTableCell(href:label:detail:)` |
| `ConsoleTabs{AriaLabel, Tabs, Current}`, `ConsoleTab` | `ConsoleTabs(ariaLabel:tab:otherTabs:current:)`, `ConsoleTabs.Tab(label:href:)` |
| `ConsoleType…` | `ConsoleTypeStyle` |

## What the Swift API says that the Go one cannot

- **Which text must not be empty, in the signature.** TypedHTML's `Words` against `String` marks a label apart from data; Go's
  `string` is both, so each required field needs its own `need.Field` and its own test.
- **A choice as a sum type with payloads.** `PillButton.Action.link(_:)` / `.submit(disabled:)`, `Message.Content`,
  `ConsoleField.Control`, `TextField.Validity.error(_:)`: the element and what it needs are one value; Go spells
  them as a generic element (`Btn[E thtml.A | thtml.Button]`) plus fields that may contradict it, checked by
  `need.Unset`.
- **A required value with no zero value.** A missing `color:`, `size:`, `id:`, `action:` is a missing argument; in Go
  every field has a zero value, so "absent" is only detectable at run time.
- **"One at least" as a first and the rest** (`link:otherLinks:`), where Go needs `need.Some`.
- **Rows typed by the page's own record.** `ConsoleTable<Row>` with closures per column: the compiler ties each cell
  to its column; Go has no generic closures over a field list without losing the literal form.
- **No parameter for what the kit owns.** A Swift init lists exactly the page's attributes; Go takes the page's whole
  element and must refuse the fields it owns (`thtml:"owns=…"`, `need.Unset`, `attr.Dataset`).
- **Unavailable members that name the fix** (`.primary`, `.medium`, `Words(_:)`), where Go's analyzer or a panic
  would.
- **Literal-only values.** `ID`, `FormName`, `LanguageTag`, `Words` cannot be made from a `String` variable without saying so
  (`"\(x)"`).
- **The caller's line in every element** by default arguments, where Go reads it only from a panic's stack.

## What the Go API says that the Swift one cannot

- **A refusal of a literal at analysis time, in every site.** ciderui's analyzer refused a `cui-` class literal or an
  owned field in any site's own code; in Swift a `cui-` literal on the site's own element (`Div(class: ["cui-btn"])`)
  is refused by CiderLint at the site's build only where its target takes the plugin (DESIGN.md decision 104), and an
  owned field has no spelling (decision 80).
- **The page's whole element.** A Go part keeps any attribute the page sets on its element, without the kit adding a
  parameter; a Swift part takes only the attributes it lists, so a new need is a new parameter (decision 80): ARIA on
  a field or a dialog, a message's data (decisions 95 and 96).
- **Any key in a dataset.** Go's `thtml.Dataset` is a map a page fills; the Swift kit takes data only where a site
  needed it, through `ConsoleButton.ScriptData`.
- **Checks over the whole markup.** Go's `CheckMarkup` reads the rendered page's classes and `data-*`/`aria-*` values
  against the stylesheets, a site's own elements among them; the Swift kit holds its own markup to those rules and,
  of a site's, only what CiderLint reads in its sources, a `cui-` name and a theme slot's utility (rows 2, 7 and 21 of
  "The markup checks' rules"; its dropped rows are the rest).
- **An empty string refused before run time where it is a literal**: neither does it, but Go's analyzer could; Swift
  would need a macro, which this package does not take (decision 94).
