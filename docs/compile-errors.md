# Compile errors: each common mistake writing pages with the kit, and what names its fix

Decision 107, TypedHTML decision 45's method applied to `CiderSite`, `CiderConsole`, `CiderIcons` and `CiderFonts` (a
route's rows, decision 130). Each row is a mistake an agent makes writing pages with the kit or serving its files, and
is the fixture `Tests/CompileFail/<mistake>.swift`: its code is the mistake, its first line what the compiler's first
error says now, under `-warnings-as-errors`. A row holds only what the fixture cannot: the first error before the
mistake's refusal was added (by decision 107, or by the later decision that added it), "same" where none was needed or
none can be, and whether the first error named the fix then and names it now, with the reason where it cannot.
`scripts/compile-fail.sh` holds each fixture's first error to its first line, each fixture to a row and each row to a
fixture, and each unavailable declaration of the kit that is written by hand to a fixture whose first error comes from
it, and prints how many name the fix. A first error names the fix when it says what to write, or when the change is
plain from it alone: wrap a value in a list, drop an argument, take a label it names, call a function, write the type it
names as the given one is written, or give a missing parameter whose value is a literal (a `String`, `Words`, an `ID`, a
URL). `init(…)` stands for the label list the compiler prints before an unavailable init's message.

A new mistake gets a fixture and a row here, its refusal added before the code that makes it (AGENTS.md).

| Mistake | Before | Named |
|---|---|---|
| accordion-item-title-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| aria-state-from-string | same | no → no: TypedHTML's `ARIA`, whose states take no `String` refusal: TypedHTML's to name |
| class-interpolated | cannot convert value of type '[String]' to expected argument type '[Class]': before TypedHTML had `Class`'s conformance to `ExpressibleByStringInterpolation` unavailable (its decision 50) | no → yes |
| class-interpolation-conformance | with `@retroactive`, compiled: a class put together from a text, which no lint read, before TypedHTML had the conformance unavailable (its decision 50) | no → no: the compiler refuses it in its own words, which name TypedHTML as the conformance's owner; TypedHTML's words, that a `Class` is a whole literal, are at the class with an interpolation (`class-interpolated`) and on the extension's line, as its third error, or as its second with `@retroactive`, each time after the compiler's that `Class` does not conform to the protocol |
| console-back-href-first | compiled: the back's order before decision 129 | no → yes |
| console-back-without-label | same | yes → yes |
| console-badge-neutral | type 'ConsoleColor?' has no member 'neutral' | no → yes |
| console-badge-words | same | yes → yes |
| console-banner-actions-from-strings | compiled: actions: took any phrasing, and wrote the word | no → yes |
| console-banner-actions-link | compiled: actions: took any phrasing, and wrote the link | no → yes |
| console-banner-color-of-no-rule | same | no → no: a member no type has: the compiler names no candidate, and no declaration stands for every wrong name; the likely ones have theirs, in each set's `Refusals.swift` |
| console-banner-neutral | 'nil' is not compatible with expected argument type 'ConsoleColor' | no → yes |
| console-banner-title-from-string | compiled: title: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-banner-title-without-color | missing argument for parameter 'color' in call | no → yes |
| console-button-action-from-string | cannot convert value of type 'String' to expected argument type 'ConsoleButton.Action' | no → yes |
| console-button-action-uncalled | same | yes → yes |
| console-button-children | same | yes → yes |
| console-button-command-for-string | cannot convert value of type 'String' to expected argument type 'ID' | no → yes |
| console-button-command-from-string | compiled: a command was a `String` (decision 93), and wrote any word | no → yes |
| console-button-command-from-string-variable | cannot convert value of type 'String' to expected argument type 'ButtonCommand' | no → yes |
| console-button-command-type | compiled: the kit's enum before TypedHTML's `ButtonCommand` (its decision 55) | no → yes |
| console-button-confirm-without-hx | missing argument for parameter 'hx' in call | no → yes |
| console-button-confirm-without-label | compiled: a button of no words for a script of the page's to name | no → yes |
| console-button-dataset | extra argument 'dataset' in call | no → yes |
| console-button-destructive-variant | type 'ConsoleButton.Variant?' has no member 'destructive' | no → yes |
| console-button-disabled-link | same | yes → yes |
| console-button-gray-variant | same | yes → yes |
| console-button-href | extra argument 'href' in call | no → yes |
| console-button-icon-from-span | compiled: icon: took any phrasing (decision 73), and wrote the span | no → yes |
| console-button-icon-from-string | compiled: icon: took any phrasing (decision 73), and wrote the word | no → yes |
| console-button-icon-not-called | same | yes → yes |
| console-button-id-from-optional-string | the refusal of a `String`, whose `"\(text)"` writes `Optional("save")` or is refused as a warning | no → yes |
| console-button-id-from-optional-substring | the refusal of a `String`, whose `"\(text)"` is written of no `String?`, which its `text.map { String($0) }` makes | no → yes |
| console-button-id-without-label | compiled: a button of no words for a script of the page's to name | no → yes |
| console-button-label-children | cannot convert value of type '[Span]' to expected argument type 'Words' | no → yes |
| console-button-label-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| console-button-link-from-string-variable | cannot convert value of type 'String' to expected argument type 'URLValue' | no → yes |
| console-button-link-value | same | yes → yes |
| console-button-medium-size | same | yes → yes |
| console-button-secondary-variant | type 'ConsoleButton.Variant?' has no member 'secondary' | no → yes |
| console-button-without-action | missing argument for parameter 'action' in call | no → yes |
| console-button-without-label | same | yes → yes |
| console-card-children-not-a-list | same | yes → yes |
| console-card-title-from-string | same | yes → yes |
| console-chart-axis-from-strings | no exact matches in call to initializer | no → yes |
| console-chart-bar-fill | same | yes → yes |
| console-chart-bar-geometry | compiled: a bar took its geometry before decision 117 | no → yes |
| console-chart-empty-from-string | compiled: empty: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-chart-peak-label-words | cannot convert value of type 'String' to expected argument type '(Int) -> Words' | no → yes |
| console-chart-plot | compiled: the page gave the plot's geometry before decision 117 | no → yes |
| console-chart-plot-by-itself | compiled: the page gave the plot's geometry before decision 117 | no → yes |
| console-chart-scale | compiled: the page wrote the scale's words before decision 117 | no → yes |
| console-chart-scale-without-plot | missing argument for parameter 'plot' in call | no → yes |
| console-chart-without-aria-label | same | yes → yes |
| console-chart-without-axis | missing argument for parameter 'axis' in call | no → yes |
| console-checkbox-aria-label-and-aria | extra argument 'ariaLabel' in call | no → yes |
| console-checkbox-aria-label-from-string | extra argument 'ariaLabel' in call | no → yes |
| console-checkbox-label-from-string | compiled: label: took a String, an empty one a box of no name | no → yes |
| console-checkbox-name-from-string | cannot convert value of type 'String' to expected argument type 'FormName' | no → yes |
| console-checkbox-type | same | yes → yes |
| console-checkbox-without-label | same | yes → yes |
| console-code-dataset | extra argument 'dataset' in call | no → yes |
| console-color-from-string | cannot convert value of type 'String' to expected argument type 'ConsoleColor' | no → yes |
| console-confirm-action-and-detail-from-strings | no exact matches in call to initializer | no → yes |
| console-confirm-color | extra argument 'color' in call | no → yes |
| console-confirm-dataset-on-a-form | compiled: a form asked so before decision 132, and could be given the question without the data | no → yes |
| console-confirm-detail-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| console-confirm-dialog-in-children | cannot convert value of type 'ConsoleConfirmDialog' to expected element type 'any Flow' | no → yes |
| console-confirm-hx-on-a-form | compiled: a form asked so before decision 132, and could be given the question without the data | no → yes |
| console-confirm-question-in-hx | missing argument for parameter 'question' in call | yes → yes |
| console-confirm-script-text | cannot find 'ConsoleConfirmScript' in scope | no → yes |
| console-confirm-without-question | missing argument for parameter 'question' in call | yes → yes |
| console-content-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-content-detail-interpolates-string | compiled: detail: took a String, whatever it interpolated | no → yes |
| console-content-title-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| console-dialog-action-element | compiled: action: took any phrasing, and wrote a button of no look | no → yes |
| console-dialog-action-from-string | compiled: action: took any phrasing, and wrote the word | no → yes |
| console-dialog-actions-list | incorrect argument label in call (have 'id:title:actions:', expected 'id:title:action:') | no → yes |
| console-dialog-aria | same | yes → yes |
| console-dialog-every-action-from-strings | compiled: an action was any phrasing | no → yes |
| console-dialog-id-from-string | cannot convert value of type 'String' to expected argument type 'ID' | no → yes |
| console-dialog-open | same | yes → yes |
| console-dialog-other-actions-from-strings | compiled: otherActions: took any phrasing, and wrote the word | no → yes |
| console-dialog-script-titled | compiled: the page wrote the confirm dialog and its script before decision 135 | no → yes |
| console-dialog-title-from-string | compiled: the title was a `String`, `""` an empty heading (decision 126) | no → yes |
| console-dialog-without-action | missing argument for parameter 'action' in call | no → yes |
| console-dialog-without-id | same | yes → yes |
| console-empty-state-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-empty-state-medium | type 'ConsoleEmptyState.Size' has no member 'medium' | no → yes |
| console-empty-state-without-size | missing argument for parameter 'size' in call | no → yes |
| console-field-aria | same | yes → yes |
| console-field-autocomplete-from-string | compiled: autocomplete: took any String (decision 114) | no → yes |
| console-field-autocomplete-from-text | cannot convert value of type 'String' to expected argument type 'Autocomplete' | no → yes |
| console-field-autocomplete-of-a-bare-field | compiled: a field's name was a case of an enum of the part's own (decision 114) | no → yes |
| console-field-autocomplete-type | 'Autocomplete' is not a member type of struct 'CiderConsole.ConsoleField': the enum of the part's own went with decision 114 | no → yes |
| console-field-error-from-optional-substring | the refusal of a `String`, whose `Words(text)` takes no `Substring`, then TypedHTML's that a `Substring` is no text | no → yes |
| console-field-error-from-string | compiled: error: took a String, an empty one writing an empty line the input's `aria-describedby` named (decision 128) | no → yes |
| console-field-input-autofocus | extra argument 'autofocus' in call | no → yes |
| console-field-input-max | extra argument 'max' in call | no → yes |
| console-field-input-min | extra arguments at positions #2, #3 in call | no → yes |
| console-field-input-number | compiled: a number was a kind of the input, of no bounds | no → yes |
| console-field-input-number-bounds | compiled: a number was a kind of the input, its bounds the kind's | no → yes |
| console-field-input-number-min-max | enum case 'number' has no associated values | no → yes |
| console-field-input-number-pattern | compiled: a number was a kind of the input, and its pattern refused only as the page was written | no → yes |
| console-field-input-text | type 'ConsoleField.InputKind?' has no member 'text' | no → yes |
| console-field-invalid | same | yes → yes |
| console-field-label-and-error-from-strings | no exact matches in call to initializer | no → yes |
| console-field-name-from-optional-string | the refusal of a `String`, whose `"\(text)"` writes `Optional("title")` or is refused as a warning | no → yes |
| console-field-name-from-string | cannot convert value of type 'String' to expected argument type 'FormName' | no → yes |
| console-field-number-autocomplete-from-string | cannot convert value of type 'String' to expected argument type 'ConsoleField.Autocomplete' | no → yes |
| console-field-number-autocomplete-from-text | cannot convert value of type 'String' to expected argument type 'Autocomplete' | no → yes |
| console-field-number-autocomplete-of-a-bare-field | compiled: a field's name was a case of an enum of the part's own (decision 114) | no → yes |
| console-field-number-half-open | no exact matches in call to static method 'number' | no → yes |
| console-field-number-max | extra argument 'max' in call | no → yes |
| console-field-number-min | no exact matches in call to static method 'number' | no → yes |
| console-field-number-pattern | extra argument 'pattern' in call | yes → yes |
| console-field-number-pattern-without-bounds | extraneous argument label 'pattern:' in call | no → yes |
| console-field-number-range-autocomplete-from-text | cannot convert value of type 'String' to expected argument type 'Autocomplete' | no → yes |
| console-field-pattern | extra argument 'pattern' in call | no → yes |
| console-field-without-control | missing argument for parameter 'control' in call | no → yes |
| console-field-without-label | same | yes → yes |
| console-form-without-confirm | missing argument for parameter 'confirm' in call | no → yes |
| console-form-without-hx | missing argument for parameter 'hx' in call | no → yes |
| console-kit-class | same | no → no: `Kit` is the package's own enum (decision 83): a public unavailable declaration of the name would redeclare it |
| console-link-download-bool | extra argument 'download' in call | no → yes |
| console-link-href-from-id | same | yes → yes |
| console-list-row-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-message-blocks-in-line | cannot convert value of type 'Div' to expected element type 'Array<any Phrasing>.ArrayLiteralElement' (aka 'any Phrasing') | no → yes |
| console-message-class-hx-preserve | argument 'hx' must precede argument 'class' | no → yes |
| console-message-dataset | same | yes → yes |
| console-message-error-label | compiled: the Bool had its former label (decision 76) | no → yes |
| console-message-hx-before-class-preserve | extra argument 'hx' in call | no → yes |
| console-message-hx-preserve | extra argument 'hx' in call | no → yes |
| console-message-preserve | extra argument 'preserve' in call | no → yes |
| console-message-preserve-without-id | extra argument 'preserve' in call | no → yes |
| console-message-preserved-id-hx-preserve | extra argument 'hx' in call | yes → yes |
| console-message-role | same | yes → yes |
| console-message-text | extra argument 'text' in call | no → yes |
| console-message-without-content | missing argument for parameter 'content' in call | no → yes |
| console-page-check | value of type 'ConsolePage' has no member 'check' | no → yes |
| console-page-content-list | cannot convert value of type '[P]' to expected argument type 'ConsoleContent' | no → yes |
| console-page-lang-from-string | cannot convert value of type 'String' to expected argument type 'LanguageTag' | no → yes |
| console-page-render | value of type 'ConsolePage' has no member 'render' | no → yes |
| console-page-stylesheet | same | yes → yes |
| console-page-title-and-children | extra arguments at positions #2, #3 in call | no → yes |
| console-page-without-content | missing argument for parameter 'content' in call | no → yes |
| console-scheme-class | same | no → no: `class` is `ConsoleScheme`'s internal member: a public unavailable one would redeclare it |
| console-scheme-dark | type 'ConsoleScheme?' has no member 'dark' | no → yes |
| console-section-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-section-title-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| console-sidebar-aria-label-first | compiled: the sidebar's order before decision 118 | no → yes |
| console-sidebar-in-children | compiled: a sidebar was flow a page could place, and had no button that opens it on a phone | no → yes |
| console-sidebar-item-href-first | compiled: the item's order before decision 129 | no → yes |
| console-sidebar-item-icon-from-string | cannot convert value of type 'String' to expected argument type 'Lucide.Icon' (aka '@Sendable (Array<Class>, StaticString, UInt) -> SVG') | no → yes |
| console-sidebar-item-icon-not-called | compiled: icon: took a Lucide function uncalled, which the menu called with its own class (decision 93) | no → yes |
| console-sidebar-section-items-list | incorrect argument label in call (have 'title:items:', expected 'title:item:') | no → yes |
| console-sidebar-section-title-from-string | compiled: title: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-sidebar-section-without-item | missing argument for parameter 'item' in call | no → yes |
| console-sidebar-sections-list | incorrect argument label in call (have 'ariaLabel:home:wordmark:skipLabel:openAriaLabel:closeAriaLabel:sections:', expected 'ariaLabel:home:wordmark:skipLabel:openAriaLabel:closeAriaLabel:section:') | no → yes |
| console-sidebar-without-aria-label | same | yes → yes |
| console-sidebar-without-section | missing argument for parameter 'section' in call | no → yes |
| console-status-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-status-neutral | 'nil' is not compatible with expected argument type 'ConsoleColor' | no → yes |
| console-status-without-color | missing argument for parameter 'color' in call | no → yes |
| console-stylesheet-cache-control | compiled: a site's route read it before decision 130 | no → yes |
| console-stylesheet-content-encoding | compiled: a site's route read it before decision 130 | no → yes |
| console-stylesheet-content-type | compiled: a site's route read it before decision 130 | no → yes |
| console-stylesheet-gzipped | compiled: a site's route read it before decision 130 | no → yes |
| console-stylesheet-text | compiled: a site's route read it before decision 130 | no → yes |
| console-stylesheet-vary | compiled: a site's route read it before decision 130 | no → yes |
| console-table-body-children | same | yes → yes |
| console-table-body-property | value of type 'ConsoleTable<String>' has no member 'body' | no → yes |
| console-table-cell-detail-from-string | compiled: detail: took a String, an empty one left out and a blank one an empty line | no → yes |
| console-table-cell-href-and-detail-from-strings | no exact matches in call to initializer | no → yes |
| console-table-cell-href-first | compiled: the cell's order before decision 129 | no → yes |
| console-table-cell-href-from-optional-substring | the refusal of a `String`, whose `URLValue(text)` is written of no `String?`, which its `text.map { String($0) }` makes | no → yes |
| console-table-cell-returns-int | same | yes → yes |
| console-table-column-figure-label | compiled: the Bool had its former label (decision 97) | no → yes |
| console-table-column-of-another-row | same | yes → yes |
| console-table-column-row-not-annotated | same | yes → yes |
| console-table-column-without-cell | missing argument for parameter 'cell' in call | no → yes |
| console-table-columns-list | incorrect argument label in call (have 'columns:rows:', expected 'column:rows:') | no → yes |
| console-table-tbody | compiled: the body alone, which a page wrapped in a table and gave the swap (decision 124) | no → yes |
| console-table-without-column | missing argument for parameter 'column' in call | no → yes |
| console-tabs-current-from-optional-string | the refusal of a `String`, whose `URLValue(text)` takes no `String?` | no → yes |
| console-tabs-current-from-string | cannot convert value of type 'String' to expected argument type 'URLValue' | no → yes |
| console-tabs-tabs-list | incorrect argument label in call (have 'ariaLabel:tabs:', expected 'ariaLabel:tab:') | no → yes |
| console-tabs-without-aria-label | same | yes → yes |
| console-tabs-without-tab | missing argument for parameter 'tab' in call | no → yes |
| description-list-as-dl | extraneous argument label 'items:' in call | no → yes |
| description-list-children | same | yes → yes |
| description-list-details-from-string | same | yes → yes |
| font-all | compiled: a site's route read it before decision 130 | no → yes |
| font-bytes | compiled: a site's route read it before decision 130 | no → yes |
| font-cache-control | compiled: a site's route read it before decision 130 | no → yes |
| font-content-type | compiled: a site's route read it before decision 130 | no → yes |
| font-path | compiled: a site's route read it before decision 130 | no → yes |
| global-footer-as-footer | extraneous argument labels 'copyright:href:' in call | no → yes |
| globalfooter-without-href | missing argument for parameter 'href' in call | no → yes |
| globalnav-link-action-from-string | cannot convert value of type 'String' to expected argument type 'GlobalNav.Action' | no → yes |
| globalnav-link-from-string-variable | cannot convert value of type 'String' to expected argument type 'URLValue' | no → yes |
| globalnav-link-href | extra argument 'href' in call | no → yes |
| globalnav-link-without-action | missing argument for parameter 'action' in call | no → yes |
| globalnav-links-list | incorrect argument label in call (have 'wordmark:home:links:ariaLabel:skipLabel:openAriaLabel:closeAriaLabel:', expected 'wordmark:home:link:ariaLabel:skipLabel:openAriaLabel:closeAriaLabel:') | no → yes |
| globalnav-post-from-string-variable | cannot convert value of type 'String' to expected argument type 'URLValue' | no → yes |
| globalnav-without-links | missing argument for parameter 'link' in call | no → yes |
| globalnav-without-skip-label | same | yes → yes |
| icon-class-from-string | same | yes → yes |
| icon-from-img | compiled: icon: took any phrasing (decision 73), and wrote the image | no → yes |
| icon-from-span | compiled: icon: took any phrasing (decision 73), and wrote the span | no → yes |
| icon-from-string | compiled: icon: took any phrasing (decision 73), and wrote the word | no → yes |
| icon-not-called | same | yes → yes |
| kit-class | same | no → no: `Kit` is the package's own enum (decision 83): a public unavailable declaration of the name would redeclare it |
| message-blocks-in-line | cannot convert value of type 'Div' to expected element type 'Array<any Phrasing>.ArrayLiteralElement' (aka 'any Phrasing') | no → yes |
| message-dataset | same | yes → yes |
| message-error-label | compiled: the Bool had its former label (decision 76) | no → yes |
| message-line-not-a-list | same | yes → yes |
| message-role | same | yes → yes |
| message-text | extra argument 'text' in call | no → yes |
| message-without-content | missing argument for parameter 'content' in call | no → yes |
| misspelled-part | same | no → no: a type no module has: the compiler names no candidate, and no declaration stands for every misspelling (TypedHTML's `misspelled-element`) |
| option-checked | same | yes → yes |
| option-group-name-from-string | cannot convert value of type 'String' to expected argument type 'ID' | no → yes |
| option-group-option-detail-from-string | compiled: detail: took a String, an empty one left out (decision 128) | no → yes |
| option-group-option-hx | extra argument 'hx' in call | no → yes |
| option-group-option-title-from-string | compiled: title: took a String, an empty one an empty label of its radio (decision 128) | no → yes |
| option-group-options-from-strings | cannot convert value of type '[String]' to expected argument type '[OptionGroup.Option]' | no → yes |
| option-group-without-value | missing argument for parameter 'value' in call | no → yes |
| option-id | same | yes → yes |
| option-type | same | yes → yes |
| page-check | value of type 'Page' has no member 'check' | no → yes |
| page-children | compiled: Page took one list for its whole body and wrote no `<main>` of its own (decision 111) | no → yes |
| page-console-content | extra argument 'content' in call | no → yes |
| page-lang-from-string | cannot convert value of type 'String' to expected argument type 'LanguageTag' | no → yes |
| page-main-element | extra argument 'main' in call | no → yes |
| page-render | value of type 'Page' has no member 'render' | no → yes |
| pill-action-from-string | cannot convert value of type 'String' to expected argument type 'PillButton.Action' | no → yes |
| pill-action-uncalled | same | yes → yes |
| pill-button-children | same | yes → yes |
| pill-dataset | extra argument 'dataset' in call | yes → yes |
| pill-destructive | same | yes → yes |
| pill-disabled-link | same | yes → yes |
| pill-filled-variant | type 'PillButton.Variant?' has no member 'filled' | no → yes |
| pill-href | extra argument 'href' in call | no → yes |
| pill-label-children | cannot convert value of type '[Span]' to expected argument type 'Words' | no → yes |
| pill-link-children | same | yes → yes |
| pill-link-from-string-variable | cannot convert value of type 'String' to expected argument type 'URLValue' | no → yes |
| pill-link-labeled-href | same | yes → yes |
| pill-medium-size | same | yes → yes |
| pill-primary-variant | same | yes → yes |
| pill-script-data-from-data-attribute | extra argument 'scriptData' in call | no → yes |
| pill-without-action | missing argument for parameter 'action' in call | no → yes |
| pill-without-label | same | yes → yes |
| prose-children-not-a-list | same | yes → yes |
| scheme-as-class | same | no → no: as `type-style-as-class`: `Section` is TypedHTML's, and a scheme's class is its `class` |
| site-stylesheet-cache-control | compiled: a site's route read it before decision 130 | no → yes |
| site-stylesheet-content-encoding | compiled: a site's route read it before decision 130 | no → yes |
| site-stylesheet-content-type | compiled: a site's route read it before decision 130 | no → yes |
| site-stylesheet-gzipped | compiled: a site's route read it before decision 130 | no → yes |
| site-stylesheet-text | compiled: a site's route read it before decision 130 | no → yes |
| site-stylesheet-vary | compiled: a site's route read it before decision 130 | no → yes |
| stylesheet-path-as-url | same | yes → yes |
| text-field-aria | same | yes → yes |
| text-field-autocomplete-from-string | compiled: autocomplete: took any String (decision 114) | no → yes |
| text-field-autocomplete-from-text | cannot convert value of type 'String' to expected argument type 'Autocomplete' | no → yes |
| text-field-autocomplete-of-a-bare-field | compiled: a field's name was a case of an enum of the part's own (decision 114) | no → yes |
| text-field-autocomplete-type | 'Autocomplete' is not a member type of struct 'CiderSite.TextField': the enum of the part's own went with decision 114 | no → yes |
| text-field-error-and-invalid | same | yes → yes |
| text-field-error-string | extra argument 'error' in call | no → yes |
| text-field-help-from-string | compiled: help: took a String, an empty one writing an empty line (decision 113) | no → yes |
| text-field-id-and-label-from-strings | no exact matches in call to initializer | no → yes |
| text-field-id-and-label-from-substrings | no exact matches in call to initializer | no → yes |
| text-field-id-from-string | cannot convert value of type 'String' to expected argument type 'ID' | no → yes |
| text-field-label-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |
| text-field-label-from-substring | the refusal of a `String`, whose `Words(text)` takes no `Substring`, then TypedHTML's that a `Substring` is no text | no → yes |
| text-field-name | same | yes → yes |
| text-field-password | type 'TextField.Kind' has no member 'password' | no → yes |
| text-field-placeholder | same | yes → yes |
| text-field-prefix-from-string | init(…) is unavailable: TextField requires type: .text, .email or .tel | no → yes |
| text-field-type | cannot convert value of type 'InputType' to expected argument type 'TextField.Kind' | no → yes |
| text-field-type-from-string | cannot convert value of type 'String' to expected argument type 'TextField.Kind' | no → yes |
| text-field-type-text | compiled: a kind of the field's own wrote `type="text"`, a second spelling of the default (decision 112) | no → yes |
| text-field-validity-error-from-string | compiled: .error took a String, an empty one writing an empty line the input's `aria-describedby` named (decision 128) | no → yes |
| text-field-without-label | same | yes → yes |
| text-link-as-link | incorrect argument label in call (have 'href:children:', expected 'href:hidden:') | no → yes |
| type-style-as-class | same | no → no: `H1` is TypedHTML's: naming it takes an unavailable init taking `[TypeStyle]` beside each of its elements' (806); the error names both types, and a style's class is its `class` |
| type-style-as-class-member | same | no → no: `Class` is TypedHTML's: an unavailable member per rung of both ladders would clash in a file importing both sets (`body` is both) |
| type-style-h1 | type 'TypeStyle' has no member 'h1' | no → yes |
| type-style-h3 | type 'TypeStyle' has no member 'h3' | no → yes |
| type-style-h4 | type 'TypeStyle' has no member 'h4' | no → yes |
| type-style-h5 | type 'TypeStyle' has no member 'h5' | no → yes |
| type-style-h6 | type 'TypeStyle' has no member 'h6' | no → yes |
| type-style-heading-level | type 'TypeStyle' has no member 'h2' | no → yes |
| words-from-string | cannot convert value of type 'String' to expected argument type 'Words' | no → yes |

## Mistakes that compile

No fixture holds these, as no compile error can: each is refused later, or by nothing, as its row says.

| Mistake | Code | Refused |
|---|---|---|
| site-part-in-console-page | `ConsoleContent(title: "Jobs", children: [PillButton(label: "Buy", action: .button())])` | nothing: both sets' parts are TypedHTML's `Flow`, and no site made it (decision 101) |
| kit-class-literal | `Div(class: ["cui-pill-button"], children: [])` | CiderLint at the site's build, naming the part that writes the class (decision 104) |
| kit-class-on-a-part | `PillButton(label: "Buy", action: .button(), class: ["cui-pill-button-full-width"])` | CiderLint at the site's build, or TypedHTML's lint where the class is made from text, `Class(stringLiteral: "\(set)-skip")`; the part writes one that passes both (decision 104 lists them) |
| assets-not-routed | a site serving `Page`s and no route for `SiteStylesheet.servedFiles` and `Font.servedFiles` | nothing in the kit: the page links the stylesheet's path, which the site routes (decision 90); its absence is the browser's 404; a console page given `confirmDialog:` loads `ConsoleConfirmScript.servedFiles`' path the same way, and without it the page asks through the browser's own confirm (decision 135). A route that sends a file's response cannot leave out a header, send the gzip without Content-Encoding or misread Accept-Encoding, as the response is all of it (decision 130); a route that drops a header of the response it was given is not refused |
| empty-words | `PillButton(label: "", action: .button())` | TypedHTML's `Words` refusal at the part's line, naming its parameter (decisions 94 and 131) |
| checkbox-of-an-empty-label | `ConsoleCheckbox(label: "", name: "issue", aria: ARIA(label: "Select SIGABRT"))` | the kit's refusal at the checkbox's line, naming `ConsoleCheckbox(ariaLabel:name:)` (decisions 108 and 131) |
| autofill-field-of-another-type | `TextField(id: "email", type: .email, label: "Email", autocomplete: .field(.tel))` | TypedHTML's refusal of the field at the part's line, which begins with the part's parameter and how the part spells the fix; the field is written as given (decisions 114 and 131) |
| preserved-id-that-is-no-name-in-css | `ConsoleMessage(content: .line([]), preservedID: "2026")` | TypedHTML's refusal at the message's line, naming `preservedID`, the message written without `hx-preserve` (decisions 110 and 131) |
| swap-of-a-table-body-that-htmx-keeps | `ConsoleTable(column: job, rows: jobs, body: ConsoleTableBody(id: "jobs", hx: Hx(preserve: true))).bodySwap` | TypedHTML's refusal at the body's line, which begins with `ConsoleTableBody hx`, the reply's body written with the swap and all of its `hx:` but `preserve:` (decisions 94, 124 and 131) |
| empty-href | `ConsoleTabs.Tab(label: "Jobs", href: "")` | the kit's refusal at the tab's line, the tab written with no href (decisions 85 and 131) |
| two-tabs-of-one-href | `ConsoleTabs(ariaLabel: "Project", tab: jobs, otherTabs: [jobs])` | the kit's refusal naming both places (decisions 93 and 131) |
| confirm-question-twice | `ConsoleButton(label: "Delete", action: .button(), hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask)` | TypedHTML's refusal at the button's or the form's line (TypedHTML decision 51): the `Hx` already asks, so the question is given once, the confirm's (decision 125) |
| script-data-of-the-parts-own-name | `PillButton.ScriptData(name: "variant", value: "secondary")` | the kit's refusal at the value's line, the attribute left out (decisions 96, 110 and 131) |
| main-in-a-page | `Page(lang: "en", title: "Store", main: [Main(children: ["Hi"])])` | TypedHTML's page check, `page.document.check()`: a `<main>` inside the page's, or a second visible one in `beforeMain:` or `afterMain:` (decision 111); an unavailable `main: [Main]` beside `[any Flow]` is ranked below it and refuses nothing |
| custom-command-without-dashes | `ConsoleButton(label: "Run", action: .command(.custom("run"), for: "job"))` | TypedHTML's `ButtonCommand` refusal at the button's line (its decision 55): a custom command begins with `--` (HTML's button element) |
