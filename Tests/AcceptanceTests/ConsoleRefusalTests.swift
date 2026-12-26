import CiderConsole
import CiderIcons
import Testing
import TypedHTML

@Test func aButtonOfEmptyWordsIsRefused() {
  let line = #line + 1
  let part = ConsoleButton(label: "", action: .button())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleButton label: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleButton label: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aContentOfNoTitleIsRefused() {
  let line = #line + 1
  let part = ConsoleContent(title: "")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent title: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent title: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarOfNoWordmarkIsRefused() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "", home: "/",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar wordmark: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar wordmark: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheButtonsOwnNameIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "variant", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"variant\": data-variant is the button's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"variant\": data-variant is the button's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfItsColorIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "color", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"color\": data-color is the button's own, set by destructive:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"color\": data-color is the button's own, set by destructive:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-action", value: "Delete"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-action\": data-confirm-action is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-action\": data-confirm-action is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTablesBodyOutOfBandWithNoIDIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: ConsoleTableBody(hx: Hx(swapOOB: .replace)))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody hx: swapOOB: .replace with no id")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody hx: swapOOB: .replace with no id")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 124: at a line of the page's where it gave the table no `body:` too, and in the swap alone.
@Test func aTablesSwapOfABodyWithNoIDIsRefusedNamingTheTablesParameter() {
  let line = #line + 2
  let tables = [
    ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"]),
    ConsoleTable(
      column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"],
      body: ConsoleTableBody(class: ["mt-4"], hx: Hx(request: .get("/jobs"))), line: UInt(line)),
  ]
  for table in tables {
    let whole = written(table)
    #expect(whole.checked + whole.rendered == [])
    let got = written(table.bodySwap)
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(
        refusals.contains {
          $0.isAt(
            #fileID, line,
            rule:
              "ConsoleTable bodySwap: the table's body has no id, by which htmx finds the body to swap: give the table body: ConsoleTableBody(id:), of one id in the page and in the reply"
          )
        }, "\(refusals)")
    }
    #expect(got.html == "")
  }
}

/// Decision 124: a value TypedHTML refuses and a swap the page gave already.
@Test func whatATablesBodyIsRefusedForItsSwapIsRefusedForToo() {
  let line = #line + 1
  let body = ConsoleTableBody(id: "two words", hx: Hx(swapOOB: .replace))
  let got = written(owner(of: body).bodySwap)
  let table = written(owner(of: body))
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains {
        $0.isAt(
          #fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "two words")
      }, "\(refusals)")
    #expect(
      refusals.contains {
        $0.isAt(
          #fileID, line, rule: "Hx swappingOOB: this Hx already gives a swap out of band")
      }, "\(refusals)")
    #expect(refusals.count == 2, "\(refusals)")
  }
  #expect(table.rendered.count == 1, "\(table.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 124: of no id nothing is written, and of an empty one the body, with a swap that finds no element.
@Test(arguments: [(nil, ""), ("", #" hx-swap-oob="none::not(*)""#)] as [(String?, String)])
func aTablesSwapOfNoIDOrAnEmptyOneTellsWhatTheBodyIsRefusedForOnce(slug: String?, swap: String) {
  let bodyLine = #line + 1
  let body = ConsoleTableBody(
    id: slug.map { "\($0)" }, class: ["\u{20}"], hx: Hx(swapOOB: .replace))
  let tableLine = #line + 1
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"], body: body)
  let got = written(table.bodySwap)
  let told = [
    slug == nil
      ? (tableLine, "ConsoleTable bodySwap: the table's body has no id")
      : (bodyLine, "ConsoleTableBody id: ID: an id is one token"),
    (bodyLine, "ConsoleTableBody class: Class"),
    (bodyLine, "Hx swappingOOB: this Hx already gives a swap out of band"),
  ]
  for refusals in [got.checked, got.rendered] {
    for (line, rule) in told {
      #expect(
        refusals.filter {
          $0.fileID == #fileID && Int($0.line) == line && $0.description.contains(rule)
        }.count == 1, "\(rule): \(refusals)")
    }
    #expect(refusals.count == told.count, "\(refusals)")
  }
  #expect(got.html.isEmpty == (slug == nil), "\(got.html)")
  #expect(got.html.contains(swap), "\(got.html)")
}

/// Decision 124: at the body's line, which the page wrote, whatever its id, and the table that is not swapped keeps its
/// body, where that has an id htmx keeps it by.
@Test(
  arguments: [
    ("jobs", nil), ("2026", "ConsoleTableBody id: ID stands beside hx: Hx(preserve: true)"),
    ("", "ConsoleTableBody id: ID: an id is one token"),
    (nil, "ConsoleTableBody hx: preserve: true with no id"),
  ] as [(String?, String?)])
func aTablesSwapOfABodyThatHtmxKeepsHasOneRefusalAndTheRestOfTheBodysHx(
  slug: String?, ofTheTable: String?
) {
  let request = HxRequest.get("/jobs")
  let line = #line + 1
  let kept = ConsoleTableBody(id: slug.map { "\($0)" }, hx: Hx(request: request, preserve: true))
  let sent = ConsoleTableBody(id: slug.map { "\($0)" }, hx: Hx(request: request))
  let table = written(owner(of: kept))
  #expect(table.rendered.count == (ofTheTable == nil ? 0 : 1), "\(table.rendered)")
  #expect(
    table.rendered.first?.description.contains(ofTheTable ?? "") ?? true, "\(table.rendered)")
  let got = written(owner(of: kept).bodySwap)
  let ofTheID = written(owner(of: sent).bodySwap)
  for (refusals, others) in [
    (got.checked, ofTheID.checked.count), (got.rendered, ofTheID.rendered.count),
  ] {
    let ofPreserve = refusals.filter { $0.description.contains("preserve") }
    #expect(ofPreserve.count == 1, "\(refusals)")
    #expect(
      ofPreserve.first?.isAt(
        #fileID, line,
        rule:
          "ConsoleTableBody hx: preserve: true in the Hx given has htmx keep the page's element, and the part that takes this Hx is swapped out of band into that element's place, by which htmx loses both: leave preserve: true out of the Hx given for the reply, and the part replaces the page's element, or leave the swapped part out of the reply, and the page's element stays"
      ) == true, "\(refusals)")
    #expect(refusals.count == 1 + others, "\(refusals)")
  }
  // the hx: with the swap and without preserve:, so a body that polls goes on, and nothing at all of a body with no id
  #expect(got.html == ofTheID.html, "\(got.html)")
  #expect(got.html.contains(#"hx-get="/jobs""#) == (slug != nil), "\(got.html)")
}

/// Decision 124: what the `hx:` is refused for by itself is told beside it, once.
@Test func aTablesSwapOfABodyThatHtmxKeepsTellsWhatElseItsHxIsRefusedFor() {
  let line = #line + 1
  let body = ConsoleTableBody(id: "jobs", hx: Hx(swapOOB: .replace, preserve: true))
  let got = written(owner(of: body).bodySwap)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 2, "\(refusals)")
    #expect(
      refusals.first?.isAt(
        #fileID, line, rule: "Hx swappingOOB: this Hx already gives a swap out of band") == true,
      "\(refusals)")
    #expect(
      refusals.last?.isAt(
        #fileID, line, rule: "ConsoleTableBody hx: preserve: true in the Hx given has htmx keep")
        == true,
      "\(refusals)")
  }
}

private struct Reply: FlowPart {
  let content: [any Flow]
}

/// Decision 124: the second table's rows would take the first's place, and the second table keep its old ones.
@Test func twoTablesSwapsOfOneIDInOneReplyAreRefusedAtTheSecondsBody() {
  let line = #line + 2
  let first = owner(of: ConsoleTableBody(id: "jobs"))
  let second = owner(of: ConsoleTableBody(id: "jobs"))
  let refusals = written(Reply(content: [first.bodySwap, second.bodySwap])).checked
  #expect(refusals.count == 1, "\(refusals)")
  #expect(
    refusals.first?.isAt(#fileID, line, rule: "is swapped again in one reply", value: "jobs")
      == true, "\(refusals)")
  let ofAnIDEach = owner(of: ConsoleTableBody(id: "runs"))
  #expect(written(Reply(content: [first.bodySwap, ofAnIDEach.bodySwap])).checked == [])
}

/// Decision 124: an id that a table's swap has and another element of the reply too, by what that element does.
@Test(
  arguments: [
    (Hx(swapOOB: .replace), "is swapped again in one reply"),
    (Hx(swapOOB: .byID(.beforeend)), "is swapped again in one reply"),
    (Hx(swapOOB: .byID(.delete)), "deleted the element"),
    (nil, nil),
  ] as [(Hx?, String?)])
func anIDOfATablesSwapElsewhereInTheReplyIsRefusedWhereASwapGoesByItToo(hx: Hx?, rule: String?) {
  let line = #line + 1
  let table = owner(of: ConsoleTableBody(id: "jobs"))
  let refusals = written(
    Reply(content: [table.bodySwap, Div(id: "jobs", hx: hx, children: ["None."])])
  ).checked
  #expect(refusals.count == (rule == nil ? 0 : 1), "\(refusals)")
  #expect(rule.map { refusals.first?.description.contains($0) == true } ?? true, "\(refusals)")
  #expect(refusals.allSatisfy { Int($0.line) == line }, "at the bodySwap: \(refusals)")
}

@Test(arguments: blankWords)
func aDialogOfABlankTitleIsRefusedNamingTheScriptsSpelling(title: Words) {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "d", title: title, action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleDialog title is blank: the confirm dialog, whose title the kit's script writes, is ConsolePage(confirmDialog:)"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleDialog title is blank: the confirm dialog, whose title the kit's script writes, is ConsolePage(confirmDialog:)"
      )
    }, "\(got.rendered)")
  #expect(got.rendered.count == 1, "TypedHTML's refusal of blank Words beside it: \(got.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 108: a title that joins blank words to others is not blank, so it is no confirm dialog's, and TypedHTML's own
/// refusal stands alone, with its own fix.
@Test(arguments: blankWords)
func aDialogTitleThatJoinsBlankWordsHasTypedHTMLsRefusalAlone(blank: Words) {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "d", title: "\(blank) - Acme", action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(
      refusals.first?.description.contains("ConsoleDialog title: Words") == true, "\(refusals)")
    #expect(refusals.first?.line == UInt(line), "\(refusals)")
  }
  #expect(got.html.contains(" - Acme</h2>"), "got: \(got.html)")
}

@Test func aConfirmOfEmptyWordsIsRefusedNamingItsParameter() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "Delete job 12?", action: "Delete", detail: " "))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm detail: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm detail: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmOfAnEmptyQuestionIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "", action: "Delete"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm question: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm question: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfItsSizeIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "size", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"size\": data-size is the button's own, set by size:;")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"size\": data-size is the button's own, set by size:;")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aBackOfNoHrefIsRefused(href: URLValue) {
  let line = #line + 1
  let part = owner(of: ConsoleContent.Back(label: "Jobs", href: href))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent.Back href is blank: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent.Back href is blank: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aDialogIDWithASpaceIsRefused() {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "con firm", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog id: ID: an id is one token", value: "con firm")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog id: ID: an id is one token", value: "con firm")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 110: htmx finds the place of what it keeps by "#" and the id. An id of two words is no ID, and refused as one alone.
@Test(
  arguments: [
    ("2026", cssTakesItForNoName),
    ("-1", cssTakesItForNoName),
    ("a.b", cssTakesItForNoName),
    ("a b", "ID: an id is one token"),
    ("", "ID: an id is one token"),
  ])
func aPreservedMessagesIDThatIsNoNameInCSSHasOneRefusalUnderItsParameter(id: String, rule: String) {
  let line = #line + 1
  let part = ConsoleMessage(content: .line(["Saved"]), preservedID: "\(id)")
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(
      refusals.first?.isAt(
        #fileID, line, rule: "ConsoleMessage preservedID: \(rule)", value: id) == true,
      "\(refusals)")
  }
  #expect(
    got.html == #"<p id="\#(id)" class="cui-console-message" role="status">Saved</p>"#,
    "got: \(got.html)")
}

private let cssTakesItForNoName =
  "ID stands beside hx: Hx(preserve: true), and CSS takes it for no name: htmx looks by \"#\" and the id"

/// Decision 114: each control judges by the type that it writes, and what is wrong on every type is refused without how a
/// ConsoleField is written; the page keeps what it gave (decision 131).
@Test(
  arguments: [
    (
      .input(type: .password, autocomplete: .field(.email)),
      "\(fieldOfAnotherType): .field(.email) on type: .password: ", "email"
    ),
    (
      .input(autocomplete: .field(.streetAddress)),
      "\(fieldOfAnotherType): .field(.streetAddress) with no type:, which is .text: ",
      "street-address"
    ),
    (
      .number(autocomplete: .field(.oneTimeCode)),
      "\(fieldOfAnotherType): .field(.oneTimeCode) on type: .number: ", "one-time-code"
    ),
    (
      .number(1...9, autocomplete: .field(.oneTimeCode)),
      "\(fieldOfAnotherType): .field(.oneTimeCode) on type: .number: ", "one-time-code"
    ),
    (
      .input(autocomplete: .field(.name, contact: .home)),
      "ConsoleField autocomplete: .field(.name, contact: .home): contact: stands with .tel",
      "home name"
    ),
  ] as [(ConsoleField.Control, String, String)])
func anAutocompleteThatAControlsInputRefusesHasOneRefusalUnderItsParameter(
  control: ConsoleField.Control, rule: String, written attribute: String
) {
  let line = #line + 1
  let part = ConsoleField(label: "Code", id: "code", control: control)
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(refusals.first?.isAt(#fileID, line, rule: rule) == true, "\(refusals)")
  }
  #expect(got.html.contains(#"<input autocomplete="\#(attribute)" "#), "got: \(got.html)")
}

/// Decision 114: TypedHTML's words name the types of an `Input`, so the brackets before them say of each how a
/// ConsoleField writes it, which is given the field here with no refusal, or that a ConsoleField has none.
@Test(
  arguments: [
    .name, .username, .currentPassword, .oneTimeCode, .ccExp, .transactionAmount, .bday, .url, .tel,
  ] as [AutofillField])
func eachTypeThatARefusedAutocompleteNamesIsWrittenAsAConsoleFieldHasIt(field: AutofillField) throws
{
  let controls: [String: (spelling: String, control: ConsoleField.Control)] = [
    ".text": (".text is .input()", .input(autocomplete: .field(field))),
    ".number": (".number is .number()", .number(autocomplete: .field(field))),
    ".search": (inputTypes, .input(type: .search, autocomplete: .field(field))),
    ".email": (inputTypes, .input(type: .email, autocomplete: .field(field))),
    ".password": (inputTypes, .input(type: .password, autocomplete: .field(field))),
    ".url": (inputTypes, .input(type: .url, autocomplete: .field(field))),
    ".tel": (inputTypes, .input(type: .tel, autocomplete: .field(field))),
  ]
  let isTel = field == .tel
  let refused = ConsoleField(
    label: "Code", id: "code",
    control: .input(type: isTel ? .email : .tel, autocomplete: .field(field)))
  let rule = try #require(written(refused).rendered.first).description
  let list = try #require(rule.firstMatch(of: /in an Input of type ([^,]+(?:, \.\w+)* or \.\w+)/))
  let types = list.output.1.matches(of: /\.\w+/).map { String($0.output) } + [".hidden"]
  #expect(types.count > 2, "\(rule)")
  for type in types {
    guard let (spelling, control) = controls[type] else {
      let absent = try #require(rule.firstMatch(of: /a ConsoleField has no ([^,]+, [^,]+),/))
      #expect(absent.output.1.contains(type), "\(type) is not said in \(rule)")
      continue
    }
    #expect(spelling.contains(type))
    #expect(rule.contains(spelling), "\(type) is not said in \(rule)")
    let got = written(ConsoleField(label: "Code", id: "code", control: control))
    #expect(got.rendered.isEmpty, "\(type): \(got.rendered)")
  }
}

private let inputTypes = ".search, .email, .password, .url and .tel are .input(type:)'s"

private let fieldOfAnotherType =
  "ConsoleField autocomplete (type .text is .input() with type: left out here, which a code of digits takes too, .number is .number(), .search, .email, .password, .url and .tel are .input(type:)'s, a ConsoleField has no .month, .date or .hidden, no control takes inputmode:, and .textarea() and .select(options:) take no autocomplete:)"

@Test func aFieldOfAnEmptyIDIsRefused() {
  let line = #line + 1
  let part = ConsoleField(label: "Name", id: "", control: .input())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField id: ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField id: ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsolePageOfNoLangIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsolePage(lang: "", content: ConsoleContent(title: "Jobs")))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsolePage lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsolePage lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarOfTwoItemsOfOneHrefIsRefused() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "Acme", home: "/",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    otherSections: [
      ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "All Jobs", href: "/jobs"))
    ], ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar items 1 and 2 have one href: give each its own page"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar items 1 and 2 have one href: give each its own page"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aSidebarItemOfNoHrefIsRefused(href: URLValue) {
  let line = #line + 1
  let part = owner(of: ConsoleSidebar.Item(label: "Jobs", href: href, icon: Lucide.bell()))
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar.Item href is blank") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar.Item href is blank") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func tabsOfTwoTabsOfOneHrefIsRefused() {
  let line = #line + 1
  let part = ConsoleTabs(
    ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Overview", href: "/"),
    otherTabs: [
      ConsoleTabs.Tab(label: "Issues", href: "/issues"),
      ConsoleTabs.Tab(label: "Home", href: "/"),
    ])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTabs tabs 1 and 3 have one href")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTabs tabs 1 and 3 have one href")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aTabOfNoHrefIsRefused(href: URLValue) {
  let line = #line + 1
  let part = owner(of: ConsoleTabs.Tab(label: "Overview", href: href))
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleTabs.Tab href is blank") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleTabs.Tab href is blank") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aCustomCommandWithoutDashesIsRefused() {
  let line = #line + 1
  let part = ConsoleButton(label: "Run", action: .command(.custom("run"), for: "job"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ButtonCommand.custom: a custom command begins with", value: "run")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ButtonCommand.custom: a custom command begins with", value: "run")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aFieldOfAnEmptyErrorIsRefused() {
  let line = #line + 1
  let part = ConsoleField(label: "Name", error: "", id: "name", control: .input())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField error: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField error: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aCommandForAnEmptyTargetIsRefusedNamingCommandFor() {
  let line = #line + 1
  let part = ConsoleButton(label: "Close", action: .command(.close, for: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleButton .command(for:): ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleButton .command(for:): ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmOfAnEmptyActionIsRefusedNamingAction() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "Delete job 12?", action: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm action: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm action: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsDetailIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-detail", value: "Gone for good."))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-detail\": data-confirm-detail is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-detail\": data-confirm-detail is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsColorIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-color", value: "error"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-color\": data-confirm-color is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-color\": data-confirm-color is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmDialogOfABlankCancelIsRefusedNamingItsParameter() {
  let line = #line + 1
  let dialog = ConsoleConfirmDialog(cancel: " ")
  let page = ConsolePage(
    lang: "en", content: ConsoleContent(title: "Jobs"), confirmDialog: dialog
  ).document
  let held = "ConsoleConfirmDialog cancel: Words are empty or whitespace"
  let got = written(page)
  #expect(got.checked.contains { $0.isAt(#fileID, line, rule: held, value: " ") }, "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: held, value: " ") }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTablesBodyOfAnEmptyIDIsRefusedNamingItsID() {
  let line = #line + 1
  let part = owner(of: ConsoleTableBody(id: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsoleSectionOfAnEmptyTitleIsRefused() {
  let line = #line + 1
  let part = ConsoleSection(title: "", children: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleSection title: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleSection title: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aChartsEmptyPeakLabelIsRefusedOnTheChartsLine() {
  let line = #line + 1
  let part = ConsoleChart(
    ariaLabel: "Events", peakLabel: { _ in "" }, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
    bars: [ConsoleChart.Bar(title: "Mon: 1", value: 1)])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleChart peakLabel: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleChart peakLabel: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankWords)
func aCheckboxOfABlankLabelIsRefusedNamingAriaLabel(label: Words) {
  let line = #line + 1
  let part = ConsoleCheckbox(label: label, name: "issue", aria: ARIA(label: "Select SIGABRT"))
  let got = written(part)
  let rule =
    "ConsoleCheckbox label is blank: a box whose words stand elsewhere, as in a table's selecting column, is ConsoleCheckbox(ariaLabel:name:)"
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(refusals.first?.isAt(#fileID, line, rule: rule) == true, "\(refusals)")
  }
  // nothing written stands for the label
  #expect(
    got.html.hasPrefix(
      #"<label class="cui-console-checkbox"><input name="issue" type="checkbox" class="cui-console-checkbox-input" aria-label="Select SIGABRT"><span"#
    ), "got: \(got.html)")
  #expect(got.html.hasSuffix("</svg></span></label>"), "got: \(got.html)")
}

/// Decision 108: words stand beside the box all the same, so ConsoleCheckbox(ariaLabel:name:) is not what was meant.
@Test(arguments: blankWords)
func aCheckboxLabelThatJoinsBlankWordsHasTypedHTMLsRefusalAlone(blank: Words) {
  let line = #line + 1
  let part = ConsoleCheckbox(label: "\(blank) - Acme", name: "issue")
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(
      refusals.first?.description.contains("ConsoleCheckbox label: Words") == true, "\(refusals)")
    #expect(refusals.first?.line == UInt(line), "\(refusals)")
  }
  #expect(got.html.contains(" - Acme</label>"), "got: \(got.html)")
}

/// TypedHTML's page check refuses a box of no name, and takes the kit's refusal in the label's place for one.
@Test(arguments: [nil, ARIA(describedby: ["note"])])
func aCheckboxOfABlankLabelThatNothingNamesIsRefusedOnce(aria: ARIA?) {
  let line = #line + 1
  let part = ConsoleCheckbox(label: " ", name: "issue", aria: aria)
  let page = ConsolePage(
    lang: "en",
    content: ConsoleContent(title: "Issues", children: [P(id: "note", children: [part])]))
  for got in [written(P(children: [part])), written(page.document)] {
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(
        refusals.first?.isAt(#fileID, line, rule: "ConsoleCheckbox label is blank: ") == true,
        "\(refusals)")
    }
  }
}

@Test(arguments: ["", " "] as [Words])
func aCheckboxOfABlankAriaLabelIsRefusedNamingItsParameter(ariaLabel: Words) {
  let line = #line + 1
  let part = ConsoleCheckbox(ariaLabel: ariaLabel, name: "issue")
  let got = written(part)
  let rule = "ConsoleCheckbox ariaLabel: Words are empty or whitespace"
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains { $0.isAt(#fileID, line, rule: rule, value: ariaLabel.render().html) },
      "\(refusals)")
  }
  #expect(!got.html.isEmpty)
}

/// Decision 131: the compiler refuses either in a list of flow, but in a target of the Swift 5 language mode an
/// unavailable conformance is a warning alone, so the page is written. A cast stands for such a target's call.
@Test func aSidebarOrAConfirmDialogPlacedInAListOfFlowWritesItsRefusalAlone() throws {
  let (sidebar, sidebarLine): (any Sendable, Int) = (
    ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"),
    #line - 4
  )
  let (dialog, dialogLine): (any Sendable, Int) = (ConsoleConfirmDialog(cancel: "Cancel"), #line)
  for (part, line, rule) in [
    (
      sidebar, sidebarLine,
      "a sidebar is no flow a page places: give it to ConsoleContent(sidebar:), which writes it with the button that opens it below 1024px"
    ),
    (
      dialog, dialogLine,
      "a confirm dialog is no flow a page places: give it to ConsolePage(confirmDialog:), which writes it with the script that opens it"
    ),
  ] {
    let got = written(Div(children: [try #require(part as? any Flow)]))
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(refusals.first?.isAt(#fileID, line, rule: rule) == true, "\(refusals)")
    }
    #expect(got.html == "<div></div>")
  }
}

struct OptionalLineCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  /// The start tag of the line's element, or nil where no element takes the words this time.
  let tag: String?
  /// The part of the words given, and the line it is written on.
  let part: @Sendable (Words?) -> (node: any Node, line: Int)

  /// What is wrong with the part given `words`: each refusal but the one wanted, and the text its line does not hold.
  func faults(of words: Words, text: String, rule: String) -> [String] {
    let (node, line) = part(words)
    let got = written(node)
    var faults: [String] = []
    for refusals in [got.checked, got.rendered] {
      let isTheOne =
        refusals.count == 1
        && refusals[0].isAt(#fileID, line, rule: "\(testDescription): \(rule)", value: text)
      if !isTheOne {
        faults.append("refused \(refusals), not once on line \(line)")
      }
    }
    let isWritten =
      if let tag { got.html.contains("\(tag)\(text)</") } else {
        got.html == written(part(nil).node).html
      }
    if !isWritten {
      faults.append("wrote \(got.html)")
    }
    return faults
  }
}

private let optionalLines = [
  OptionalLineCase(
    testDescription: "ConsoleContent detail", tag: #"<p class="cui-console-header-detail">"#
  ) {
    (ConsoleContent(title: "Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleSection detail", tag: #"<p class="cui-console-header-detail">"#
  ) {
    (ConsoleSection(title: "Jobs", detail: $0, children: []), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleEmptyState detail",
    tag: #"<p class="cui-console-empty-state-detail">"#
  ) {
    (ConsoleEmptyState(size: .small, title: "No Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleStatus detail", tag: #"<span class="cui-console-status-detail">"#
  ) {
    (ConsoleStatus(label: "Up", detail: $0, color: .success), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleTableCell detail", tag: #"<span class="cui-console-table-detail">"#
  ) {
    (ConsoleTableCell(label: "Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleBanner title", tag: #"<p class="cui-console-banner-title">"#
  ) {
    (ConsoleBanner(color: .error, title: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleList.Row detail", tag: #"<span class="cui-console-list-detail">"#
  ) {
    let (row, line) = (ConsoleList.Row(title: "Jobs", detail: $0), #line)
    return (ConsoleList(rows: [row]), line)
  },
  OptionalLineCase(
    testDescription: "ConsoleSidebar.Section title",
    tag: #"<p class="cui-console-sidebar-menu-title">"#
  ) {
    let item = ConsoleSidebar.Item(label: "Jobs", href: "/jobs")
    let (section, line) = (ConsoleSidebar.Section(title: $0, item: item), #line)
    return (owner(of: section), line)
  },
  OptionalLineCase(
    testDescription: "ConsoleChart empty", tag: #"<p class="cui-console-chart-empty">"#
  ) {
    (chart(empty: $0, value: 0), #line)
  },
  OptionalLineCase(testDescription: "ConsoleChart empty", tag: nil) {
    // a bar stands above zero
    (chart(empty: $0, value: 3), #line)
  },
]

@Test(arguments: optionalLines)
func anOptionalLineThatInterpolatesBlankWordsKeepsItsOtherWordsAndIsRefusedOnce(
  _ line: OptionalLineCase
) {
  let reason = " "
  let faults = line.faults(
    of: "Upload failed: \(Words(reason) ?? "")", text: "Upload failed: ",
    rule: "Words hold Words that are empty or whitespace")
  #expect(faults == [])
}

@Test(arguments: optionalLines)
func aBlankLiteralOfAnOptionalLineIsRefusedOnceAtTheLineOfWhatTakesItAndWritesItsEmptyElement(
  _ line: OptionalLineCase
) {
  let rule = "Words are empty or whitespace"
  #expect(line.faults(of: "", text: "", rule: rule) == [])
  #expect(line.faults(of: " ", text: " ", rule: rule) == [])
}

@Test func aTableColumnOfNoLabelIsRefusedOnItsLine() {
  let job = ConsoleTableColumn<String>(label: "Job") { $0 }
  let line = #line + 1
  let empty = ConsoleTableColumn<String>(label: "") { $0 }
  let part = ConsoleTable(column: job, otherColumns: [empty], rows: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleTableColumn label: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleTableColumn label: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmingButtonWhoseHxAlsoAsksIsRefusedOnTheButtonsLine() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  let line = #line + 1
  let part = ConsoleButton(
    label: "Delete", action: .button(),
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "Hx confirming: this Hx already asks a question: give the question once, and leave confirm: out of the Hx",
        value: "Delete job 12?"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "Hx confirming: this Hx already asks a question: give the question once, and leave confirm: out of the Hx",
        value: "Delete job 12?"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsoleFormWhoseHxAlsoAsksIsRefusedOnTheFormsLine() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  let line = #line + 1
  let part = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask, children: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "this Hx already asks a question", value: "Delete job 12?")
    },
    "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "this Hx already asks a question", value: "Delete job 12?")
    },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aSidebarOfNoHomeIsRefused(home: URLValue) {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "Acme", home: home,
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar home is blank") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar home is blank") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

// A value of a part's (a link, a tab, script data, a confirm, a table's body) is refused on its own line, in the part
// that writes it.

private func owner(of data: ConsoleButton.ScriptData) -> ConsoleButton {
  ConsoleButton(label: "Run", action: .button(), scriptData: [data])
}

private func owner(of confirm: ConsoleConfirm) -> ConsoleButton {
  ConsoleButton(
    label: "Delete", action: .button(), hx: Hx(request: .post("/jobs/12/delete")), confirm: confirm)
}

private func owner(of back: ConsoleContent.Back) -> ConsoleContent {
  ConsoleContent(back: back, title: "Job 12")
}

private func owner(of sidebar: ConsoleSidebar) -> ConsoleContent {
  ConsoleContent(sidebar: sidebar, title: "Jobs")
}

private func owner(of item: ConsoleSidebar.Item) -> ConsoleContent {
  owner(
    of: ConsoleSidebar(
      wordmark: "Acme", home: "/", section: ConsoleSidebar.Section(item: item),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"))
}

private func owner(of section: ConsoleSidebar.Section) -> ConsoleContent {
  owner(
    of: ConsoleSidebar(
      wordmark: "Acme", home: "/", section: section, ariaLabel: "Console", skipLabel: "Skip",
      openAriaLabel: "Menu", closeAriaLabel: "Close"))
}

private func chart(empty: Words?, value: Int, line: UInt = #line) -> ConsoleChart {
  ConsoleChart(
    ariaLabel: "Events", empty: empty, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
    bars: [ConsoleChart.Bar(title: "Mon", value: value)], line: line)
}

private func owner(of tab: ConsoleTabs.Tab) -> ConsoleTabs {
  ConsoleTabs(ariaLabel: "Job", tab: tab)
}

private func owner(of body: ConsoleTableBody) -> ConsoleTable<String> {
  ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"], body: body)
}

private func owner(of page: ConsolePage) -> Document {
  page.document
}

@Test func eachRefusalOfASidebarReachesItsPageOnce() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "", home: "",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "", href: "/jobs")),
    otherSections: [
      ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs"))
    ], ariaLabel: "", skipLabel: "", openAriaLabel: "", closeAriaLabel: "")
  let got = written(owner(of: ConsolePage(lang: "en", content: owner(of: sidebar))))
  let blank = "Words are empty or whitespace"
  let rules = [
    "ConsoleSidebar wordmark: \(blank)", "ConsoleSidebar home is blank",
    "ConsoleSidebar ariaLabel: \(blank)", "ConsoleSidebar skipLabel: \(blank)",
    "ConsoleSidebar openAriaLabel: \(blank)", "ConsoleSidebar closeAriaLabel: \(blank)",
    "ConsoleSidebar items 1 and 2 have one href",
  ]
  for rule in rules {
    for refusals in [got.checked, got.rendered] {
      let found = refusals.filter { $0.description.contains(rule) }
      #expect(found.map { Int($0.line) } == [line], "\(rule): \(refusals)")
    }
  }
}

/// Decision 94: words that a part writes in more than one place, a page's `<title>` and a stacked row's labels among them,
/// are one value, so a mistake in them is refused once, under their parameter and in no words of the whole they stand in.
@Test func wordsThatSeveralElementsTakeAreRefusedOnce() {
  let line: UInt = #line
  let blank = "Words are empty or whitespace"
  let sidebar = { (wordmark: Words) in
    ConsoleSidebar(
      wordmark: wordmark, home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close",
      line: line)
  }
  let page = { (title: Words, sidebar: ConsoleSidebar?) in
    ConsolePage(lang: "en", content: ConsoleContent(sidebar: sidebar, title: title, line: line))
      .document
  }
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: "Job") { $0 },
    otherColumns: [ConsoleTableColumn(label: "", line: line) { $0 }], rows: ["backup", "report"])
  let title = "ConsoleContent title: \(blank)"
  let wordmark = "ConsoleSidebar wordmark: \(blank)"
  let parts: [(part: any Node, rules: [String])] = [
    (table, ["ConsoleTableColumn label: \(blank)"]),
    (page(" ", nil), [title]),
    (page(" ", sidebar("Acme")), [title]),
    (page("Jobs", sidebar(" ")), [wordmark]),
    (page(" ", sidebar("")), [title, wordmark]),
  ]
  for (part, rules) in parts {
    let got = written(part)
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == rules.count, "\(refusals)")
      for rule in rules {
        #expect(
          refusals.contains { Int($0.line) == Int(line) && $0.description.contains(rule) },
          "\(rule): \(refusals)")
      }
    }
  }
}

/// Decision 94: what an element refuses of the `hx:` a page gave a part, for its own id too, names no element.
@Test func whatAnElementRefusesOfAPartsHxNamesTheConsolePartsParameter() {
  let line: UInt = #line
  let hx = Hx(swapOOB: .replace, preserve: true)
  let noID = ["swapOOB: .replace with no id", "preserve: true with no id"]
  let loss = ["both preserve: true, by which htmx keeps the page's element of this id"]
  let ask = ConsoleConfirm(question: "Run it?", action: "Run")
  let close = ConsoleButton(label: "Close", action: .submit())
  let parts: [(name: String, part: any Flow, rules: [String])] = [
    ("ConsoleButton", ConsoleButton(label: "Run", action: .link("/run"), hx: hx, line: line), noID),
    (
      "ConsoleButton",
      ConsoleButton(label: "Run", action: .button(), hx: hx, confirm: ask, line: line), noID
    ),
    (
      "ConsoleButton",
      ConsoleButton(label: "Run", action: .button(), id: "run", hx: hx, confirm: nil, line: line),
      loss
    ),
    ("ConsoleCheckbox", ConsoleCheckbox(label: "All", name: "all", hx: hx, line: line), noID),
    (
      "ConsoleCheckbox",
      ConsoleCheckbox(ariaLabel: "All", name: "all", id: "all", hx: hx, line: line), loss
    ),
    (
      "ConsoleDialog", ConsoleDialog(id: "ask", title: "Ask", action: close, hx: hx, line: line),
      loss
    ),
    (
      "ConsoleField",
      ConsoleField(label: "Name", id: "name", control: .input(), hx: hx, line: line), loss
    ),
    (
      "ConsoleField",
      ConsoleField(label: "Text", id: "text", control: .textarea(), hx: hx, line: line), loss
    ),
    (
      "ConsoleField",
      ConsoleField(label: "Kind", id: "kind", control: .select(options: []), hx: hx, line: line),
      loss
    ),
    ("ConsoleForm", ConsoleForm(hx: hx, confirm: ask, children: [], line: line), noID),
    ("ConsoleForm", ConsoleForm(hx: hx, confirm: ask, id: "form", children: [], line: line), loss),
    ("ConsoleTableBody", owner(of: ConsoleTableBody(hx: hx, line: line)), noID),
    ("ConsoleTableBody", owner(of: ConsoleTableBody(id: "jobs", hx: hx, line: line)), loss),
  ]
  for (name, part, rules) in parts {
    let got = written(part)
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == rules.count, "\(name): \(refusals)")
      for rule in rules {
        #expect(
          refusals.contains { $0.isAt(#fileID, Int(line), rule: "\(name) hx: \(rule)") },
          "\(name): \(refusals)")
      }
    }
  }
}
