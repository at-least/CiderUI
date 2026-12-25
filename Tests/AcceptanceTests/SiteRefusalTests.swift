import CiderSite
import Testing
import TypedHTML

@Test func aPillOfEmptyWordsIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "", action: .button())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "PillButton label: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "PillButton label: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPageOfNoTitleIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "en", title: " ", main: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "Page title: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "Page title: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyIDIsRefused() {
  let line = #line + 1
  let part = TextField(id: "", type: .email, label: "Email")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextField id: ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextField id: ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldIDWithASpaceIsRefused() {
  let line = #line + 1
  let part = TextField(id: "e mail", type: .email, label: "Email", help: "Once a month.")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextField id: ID: an id is one token", value: "e mail")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextField id: ID: an id is one token", value: "e mail")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 114: a field of another type is refused with how a TextField is written so, and what is wrong on every type
/// without; the page keeps what it gave (decision 131).
@Test(
  arguments: [
    (
      .field(.streetAddress),
      "\(fieldOfAnotherType): .field(.streetAddress) on type: .email: HTML has that field, of more than one line",
      nil, "street-address"
    ),
    (
      .field(.tel),
      "\(fieldOfAnotherType): .field(.tel) on type: .email: HTML has that field in an Input of type .text, .search or .tel",
      nil, "tel"
    ),
    (
      .field(.email, section: "a b"), "TextField autocomplete: section: is not one word", "a b",
      "section-a b email"
    ),
  ] as [(Autocomplete, String, String?, String)])
func anAutocompleteThatATextFieldsInputRefusesHasOneRefusalUnderItsParameter(
  autocomplete: Autocomplete, rule: String, value: String?, written attribute: String
) {
  let line = #line + 1
  let part = TextField(id: "email", type: .email, label: "Email", autocomplete: autocomplete)
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(refusals.first?.isAt(#fileID, line, rule: rule, value: value) == true, "\(refusals)")
  }
  #expect(got.html.contains(#"<input autocomplete="\#(attribute)" "#), "got: \(got.html)")
}

private let fieldOfAnotherType =
  "TextField autocomplete (type .text is type: left out here, and .email and .tel are the other two that a TextField has)"

@Test func aTextFieldOfEmptyHelpIsRefused() {
  let line = #line + 1
  let part = TextField(id: "email", type: .email, label: "Email", help: "")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextField help: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextField help: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyPrefixIsRefused() {
  let line = #line + 1
  let part = TextField(id: "amount", label: "Amount", prefix: " ")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextField prefix: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextField prefix: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPagesMainClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "en", title: "Store", main: [], mainClass: ["a b"]))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "Page mainClass: Class: a Class is one class name", value: "a b")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "Page mainClass: Class: a Class is one class name", value: "a b")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aGlobalNavOfNoHomeIsRefused(home: URLValue) {
  let line = #line + 1
  let part = GlobalNav(
    wordmark: "Cider", home: home, link: GlobalNav.Link(label: "Store", action: .link("/store")),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav home is blank: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav home is blank: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses.flatMap { [GlobalNav.Action.link($0), .post($0)] })
func aGlobalNavLinkOfNoURLIsRefused(_ action: GlobalNav.Action) {
  let line = #line + 1
  let part = owner(of: GlobalNav.Link(label: "Sign Out", action: action))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "GlobalNav.Link action's URL is blank: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "GlobalNav.Link action's URL is blank: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 94: a value that every radio takes is one value, so a mistake in it is refused once however many options there
/// are, and by the group itself where there is none (decision 131).
@Test(arguments: [0, 2, 3])
func aMistakeInAValueThatEachRadioTakesIsRefusedOnce(options count: Int) {
  let options = (0..<count).map { OptionGroup.Option(value: "\($0)", title: "\($0) GB") }
  let line: UInt = #line
  let group = { (name: ID, `class`: [Class], hx: Hx?) in
    OptionGroup(name: name, value: nil, options: options, class: `class`, hx: hx, line: line)
  }
  let badHx = Hx(target: .inherit, line: line)
  let noID = "OptionGroup name: ID: an id is one token"
  let twoNames = ("OptionGroup class: Class: a Class is one class name", "a b" as String?)
  let inherits = ("Hx: .inherit names what an ancestor's list names", nil as String?)
  var groups: [(OptionGroup, [(rule: String, value: String?)])] = [
    (group("stor age", [], nil), [(noID, "stor age")]),
    (group("", [], nil), [(noID, "")]),
    (
      group("isindex", [], nil),
      [("OptionGroup name: FormName: a form control's name", "isindex")]
    ),
    (group("size", ["a b"], nil), [twoNames]),
    (group("size", [], badHx), [inherits]),
    (group("stor age", ["a b"], badHx), [(noID, "stor age"), twoNames, inherits]),
  ]
  if count > 0 {
    // an element's rule, which no element is there to have where there is no option
    groups.append(
      (
        group("size", [], Hx(swapOOB: .replace, preserve: true)),
        [("OptionGroup hx: both preserve: true, by which htmx keeps the page's element", nil)]
      ))
  }
  for (part, rules) in groups {
    let got = written(part)
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == rules.count, "\(refusals.map(\.withValue))")
      for (rule, value) in rules {
        #expect(
          refusals.contains { $0.isAt(#fileID, Int(line), rule: rule, value: value) },
          "\(rule): \(refusals.map(\.withValue))")
      }
    }
  }
}

/// Decision 94: the ids are the group's own, made of its `name:`, so what is refused of one begins with that.
@Test func anOptionGroupThatHtmxKeepsByIDsThatAreNoNamesInCSSIsRefusedUnderItsName() {
  let line = #line + 1
  let part = OptionGroup(
    name: "2026", value: nil,
    options: [
      OptionGroup.Option(value: "256", title: "256GB"),
      OptionGroup.Option(value: "512", title: "512GB"),
    ], hx: Hx(preserve: true))
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 2, "\(refusals.map(\.withValue))")
    for (refusal, id) in zip(refusals, ["2026-0", "2026-1"]) {
      #expect(
        refusal.isAt(
          #fileID, line, rule: "OptionGroup name: ID stands beside hx: Hx(preserve: true)",
          value: id
        ), "\(refusal.withValue)")
    }
  }
}

@Test func anOptionOfAnEmptyTitleIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: OptionGroup.Option(value: "256", title: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "OptionGroup.Option title: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "OptionGroup.Option title: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func anOptionOfAnEmptyDetailIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: OptionGroup.Option(value: "256", title: "256GB", detail: " "))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "OptionGroup.Option detail: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "OptionGroup.Option detail: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyErrorIsRefused() {
  let line = #line + 1
  let part = TextField(id: "invoice", label: "Invoice", validity: .error(""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextField validity: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextField validity: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPageOfNoLangIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "", title: "x", main: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "Page lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "Page lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPillsClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "PillButton class: Class: a Class is one class name", value: "a b")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "PillButton class: Class: a Class is one class name", value: "a b")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aDescriptionListsClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = DescriptionList(items: [], class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "DescriptionList class: Class: a Class is one class name", value: "a b"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "DescriptionList class: Class: a Class is one class name", value: "a b"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextLinksClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = TextLink(href: "/x", class: ["a b"], children: ["x"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "TextLink class: Class: a Class is one class name", value: "a b")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "TextLink class: Class: a Class is one class name", value: "a b")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aMessagesClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = Message(content: .line([]), class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "Message class: Class: a Class is one class name", value: "a b")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "Message class: Class: a Class is one class name", value: "a b")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPillsScriptDataOfThePillsOwnNameIsRefused() {
  let line = #line + 1
  let part = owner(of: PillButton.ScriptData(name: "variant", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "PillButton.ScriptData name \"variant\": data-variant is the pill's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "PillButton.ScriptData name \"variant\": data-variant is the pill's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPillsScriptDataOfItsSizeIsRefused() {
  let line = #line + 1
  let part = owner(of: PillButton.ScriptData(name: "size", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule: "PillButton.ScriptData name \"size\": data-size is the pill's own, set by size:;")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule: "PillButton.ScriptData name \"size\": data-size is the pill's own, set by size:;")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func anAccordionItemOfAnEmptyTitleIsRefused() {
  let line = #line + 1
  let part = owner(of: Accordion.Item(title: " ", children: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "Accordion.Item title: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "Accordion.Item title: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: blankAddresses)
func aPillLinkOfABlankURLIsRefused(href: URLValue) {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .link(href))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "PillButton action's URL is blank: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "PillButton action's URL is blank: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

// A value of a part's (a link, an option, script data) is refused on its own line, in the part that writes it.

private func owner(of link: GlobalNav.Link) -> GlobalNav {
  GlobalNav(
    wordmark: "Cider", home: "/", link: link, ariaLabel: "Global", skipLabel: "Skip",
    openAriaLabel: "Menu", closeAriaLabel: "Close")
}

private func owner(of option: OptionGroup.Option) -> OptionGroup {
  OptionGroup(name: "storage", value: nil, options: [option])
}

private func owner(of data: PillButton.ScriptData) -> PillButton {
  PillButton(label: "Buy", action: .button(), scriptData: [data])
}

private func owner(of item: Accordion.Item) -> Accordion {
  Accordion(items: [item])
}

private func owner(of page: Page) -> Document {
  page.document
}

// Decision 131: a refused part is written as given, but for what would do what its rule refuses.

@Test(arguments: blankAddresses)
func aLinkOfABlankURLIsWrittenWithNoHref(href: URLValue) {
  let got = PillButton(label: "Buy", action: .link(href)).render().html
  #expect(got == #"<a class="cui-pill-button">Buy</a>"#, "got: \(got)")
}

@Test(arguments: blankAddresses)
func aPostOfABlankURLIsWrittenWithNoForm(action: URLValue) {
  let got = GlobalNav(
    wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Sign Out", action: .post(action)),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"
  ).render().html
  #expect(
    got.contains(#"<li><button type="button" class="cui-global-nav-link">Sign Out</button></li>"#),
    "got: \(got)")
  #expect(!got.contains("<form"), "got: \(got)")
}

@Test func scriptDataOfThePartsOwnNameIsLeftOut() {
  let got = PillButton(
    label: "Buy", action: .button(), variant: .secondary,
    scriptData: [PillButton.ScriptData(name: "variant", value: "x")]
  ).render().html
  #expect(
    got == #"<button type="button" class="cui-pill-button" data-variant="secondary">Buy</button>"#,
    "got: \(got)")
}

/// TypedHTML decision 61: a value refused under a part's parameter (an id from a row of data, a class) is the refusal's
/// value and not in its description, which a server logs.
@Test func aRefusedValueIsKeptOutOfTheLoggedText() {
  let email = "ana@example.com"
  let id: ID = "\(email) x"
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), id: id, class: ["ana b"])
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains {
        $0.isAt(
          #fileID, line, rule: "PillButton class: Class: a Class is one class name", value: "ana b")
      }, "\(refusals.map(\.withValue))")
    #expect(
      refusals.contains {
        $0.isAt(#fileID, line, rule: "PillButton id: ID: an id is one token", value: "\(email) x")
      }, "\(refusals.map(\.withValue))")
    #expect(
      refusals.allSatisfy {
        !$0.description.contains(email) && !$0.description.contains("ana b")
      },
      "\(refusals)")
    #expect(refusals.count == 2, "\(refusals.map(\.withValue))")
    #expect(
      refusals.allSatisfy { $0.value.map($0.withValue.contains) == true },
      "\(refusals.map(\.withValue))")
  }
}

/// Decision 94: what an element refuses of the `hx:` a page gave a part, for its own id too, names no element.
@Test func whatAnElementRefusesOfAPartsHxNamesTheSitePartsParameter() {
  let line: UInt = #line
  let hx = Hx(swapOOB: .replace, preserve: true)
  let noID = ["swapOOB: .replace with no id", "preserve: true with no id"]
  let loss = ["both preserve: true, by which htmx keeps the page's element of this id"]
  let option = OptionGroup.Option(value: "s", title: "Small")
  let parts: [(name: String, part: any Flow, rules: [String])] = [
    ("PillButton", PillButton(label: "Buy", action: .link("/buy"), hx: hx, line: line), noID),
    ("PillButton", PillButton(label: "Buy", action: .button(), hx: hx, line: line), noID),
    (
      "PillButton", PillButton(label: "Buy", action: .submit(), id: "buy", hx: hx, line: line), loss
    ),
    ("TextField", TextField(id: "email", label: "Email", hx: hx, line: line), loss),
    (
      "OptionGroup", OptionGroup(name: "size", value: nil, options: [option], hx: hx, line: line),
      loss
    ),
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
