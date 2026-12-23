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

@Test func aPagesMainClassOfTheKitsIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "en", title: "Store", main: [], mainClass: ["cui-pill-button"]))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "Page mainClass: the class is the kit's", value: "cui-pill-button")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "Page mainClass: the class is the kit's", value: "cui-pill-button")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aGlobalNavOfNoHomeIsRefused() {
  let line = #line + 1
  let part = GlobalNav(
    wordmark: "Cider", home: "", link: GlobalNav.Link(label: "Store", action: .link("/store")),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav home is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav home is empty: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test(arguments: [GlobalNav.Action.link(""), .post("")])
func aGlobalNavLinkOfNoURLIsRefused(_ action: GlobalNav.Action) {
  let line = #line + 1
  let part = owner(of: GlobalNav.Link(label: "Sign Out", action: action))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "GlobalNav.Link action's URL is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "GlobalNav.Link action's URL is empty: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func anOptionGroupNameWithASpaceIsRefused() {
  let line = #line + 1
  let part = OptionGroup(
    name: "stor age", value: nil, options: [OptionGroup.Option(value: "256", title: "256GB")])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "OptionGroup name: ID: an id is one token", value: "stor age")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "OptionGroup name: ID: an id is one token", value: "stor age")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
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

@Test func aPartGivenAKitClassIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), class: ["cui-pill-button-full-width"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "PillButton class: the class is the kit's, written by its parts",
        value: "cui-pill-button-full-width")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "PillButton class: the class is the kit's, written by its parts",
        value: "cui-pill-button-full-width")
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

@Test func aPillLinkOfAnEmptyURLIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .link(""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "PillButton action's URL is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "PillButton action's URL is empty: give the URL it links to")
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

@Test func aLinkOfAnEmptyURLIsWrittenWithNoHref() {
  let got = PillButton(label: "Buy", action: .link("")).render().html
  #expect(got == #"<a class="cui-pill-button">Buy</a>"#, "got: \(got)")
}

@Test func aPostOfAnEmptyURLIsWrittenWithNoForm() {
  let got = GlobalNav(
    wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Sign Out", action: .post("")),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"
  ).render().html
  #expect(
    got.contains(#"<li><button type="button" class="cui-global-nav-link">Sign Out</button></li>"#),
    "got: \(got)")
  #expect(!got.contains("<form"), "got: \(got)")
}

@Test func aClassOfTheKitsIsLeftOutAndThePagesKept() {
  let got = PillButton(
    label: "Buy", action: .button(), class: ["cui-pill-button-full-width", "buy"]
  )
  .render().html
  #expect(got == #"<button type="button" class="cui-pill-button buy">Buy</button>"#, "got: \(got)")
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

@Test func anOptionGroupOfNoOptionsRefusesABadName() {
  let line = #line + 1
  let part = OptionGroup(name: "", value: nil, options: [])
  let got = written(part)
  let refusal = "OptionGroup name: ID: an id is one token"
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: refusal, value: "") }, "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: refusal, value: "") }, "\(got.rendered)")
}

@Test func anOptionGroupOfNoOptionsRefusesAReservedFormNameABadClassAndABadHx() {
  let hxLine = #line + 1
  let hx = Hx(target: .inherit)
  let line = #line + 1
  let part = OptionGroup(name: "isindex", value: nil, options: [], class: ["a b"], hx: hx)
  let got = written(part)
  let formRefusal = "OptionGroup name: FormName: a form control's name"
  let classRefusal = "OptionGroup class: Class: a Class is one class name"
  let hxRefusal = "Hx: .inherit names what an ancestor's list names"
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains { $0.isAt(#fileID, line, rule: formRefusal, value: "isindex") },
      "\(refusals.map(\.withValue))")
    #expect(
      refusals.contains { $0.isAt(#fileID, line, rule: classRefusal, value: "a b") },
      "\(refusals.map(\.withValue))")
    #expect(
      refusals.contains { $0.isAt(#fileID, hxLine, rule: hxRefusal) },
      "\(refusals.map(\.withValue))")
  }
}

/// TypedHTML decision 61: a value refused under a part's parameter, by TypedHTML's rule (an id from a row of data) or
/// by the kit's (a class of the kit's), is the refusal's value and not in its description, which a server logs.
@Test func aRefusedValueIsKeptOutOfTheLoggedText() {
  let email = "ana@example.com"
  let id: ID = "\(email) x"
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), id: id, class: ["cui-ana"])
  let got = written(part)
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains {
        $0.isAt(#fileID, line, rule: "PillButton class: the class is the kit's", value: "cui-ana")
      }, "\(refusals.map(\.withValue))")
    #expect(
      refusals.contains {
        $0.isAt(#fileID, line, rule: "PillButton id: ID: an id is one token", value: "\(email) x")
      }, "\(refusals.map(\.withValue))")
    #expect(
      refusals.allSatisfy {
        !$0.description.contains(email) && !$0.description.contains("cui-ana")
      },
      "\(refusals)")
    #expect(refusals.count == 2, "\(refusals.map(\.withValue))")
    #expect(
      refusals.allSatisfy { $0.value.map($0.withValue.contains) == true },
      "\(refusals.map(\.withValue))")
  }
}
