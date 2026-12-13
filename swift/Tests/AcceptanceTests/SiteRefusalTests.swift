import CiderSite
import Testing
import TypedHTML

@Test func aPillOfEmptyWordsIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "", action: .button())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"PillButton label: Words "" are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"PillButton label: Words "" are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPageOfNoTitleIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "en", title: " ", main: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"Page title: Words " " are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"Page title: Words " " are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyIDIsRefused() {
  let line = #line + 1
  let part = TextField(id: "", type: .email, label: "Email")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"TextField id: ID "": an id is one token"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"TextField id: ID "": an id is one token"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldIDWithASpaceIsRefused() {
  let line = #line + 1
  let part = TextField(id: "e mail", type: .email, label: "Email", help: "Once a month.")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: "TextField id: ID \"e mail\": an id is one token")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: "TextField id: ID \"e mail\": an id is one token")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfEmptyHelpIsRefused() {
  let line = #line + 1
  let part = TextField(id: "email", type: .email, label: "Email", help: "")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"TextField help: Words "" are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"TextField help: Words "" are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyPrefixIsRefused() {
  let line = #line + 1
  let part = TextField(id: "amount", label: "Amount", prefix: " ")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"TextField prefix: Words " " are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"TextField prefix: Words " " are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPagesMainClassOfTheKitsIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "en", title: "Store", main: [], mainClass: ["cui-btn"]))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"Page mainClass "cui-btn": the class is the kit's"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"Page mainClass "cui-btn": the class is the kit's"#)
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
      $0.isAt(#fileID, line, holding: "GlobalNav home is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: "GlobalNav home is empty: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aGlobalNavLinkOfNoURLIsRefused() {
  let line = #line + 1
  let part = owner(of: GlobalNav.Link(label: "Sign Out", action: .post("")))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, holding: "GlobalNav.Link action's URL is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, holding: "GlobalNav.Link action's URL is empty: give the URL it links to")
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
      $0.isAt(#fileID, line, holding: "OptionGroup name: ID \"stor age\": an id is one token")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: "OptionGroup name: ID \"stor age\": an id is one token")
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
        #fileID, line, holding: #"OptionGroup.Option title: Words "" are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, holding: #"OptionGroup.Option title: Words "" are empty or whitespace"#)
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
        #fileID, line, holding: #"OptionGroup.Option detail: Words " " are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, holding: #"OptionGroup.Option detail: Words " " are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldOfAnEmptyErrorIsRefused() {
  let line = #line + 1
  let part = TextField(id: "invoice", label: "Invoice", validity: .error(""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"TextField validity: Words "" are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"TextField validity: Words "" are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPageOfNoLangIsRefused() {
  let line = #line + 1
  let part = owner(of: Page(lang: "", title: "x", main: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"Page lang: LanguageTag "": a language tag is BCP 47's"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"Page lang: LanguageTag "": a language tag is BCP 47's"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPartGivenAKitClassIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), class: ["cui-btn-full-width"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        holding:
          #"PillButton class "cui-btn-full-width": the class is the kit's, written by its parts"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        holding:
          #"PillButton class "cui-btn-full-width": the class is the kit's, written by its parts"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPillsClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .button(), class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"PillButton class: Class "a b": a Class is one class name"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"PillButton class: Class "a b": a Class is one class name"#)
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
        #fileID, line, holding: #"DescriptionList class: Class "a b": a Class is one class name"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, holding: #"DescriptionList class: Class "a b": a Class is one class name"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextLinksClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = TextLink(href: "/x", class: ["a b"], children: ["x"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"TextLink class: Class "a b": a Class is one class name"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"TextLink class: Class "a b": a Class is one class name"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aMessagesClassOfTwoNamesIsRefused() {
  let line = #line + 1
  let part = Message(content: .line([]), class: ["a b"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"Message class: Class "a b": a Class is one class name"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"Message class: Class "a b": a Class is one class name"#)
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
        holding:
          "PillButton.ScriptData name \"variant\": data-variant is the pill's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        holding:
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
        holding: "PillButton.ScriptData name \"size\": data-size is the pill's own, set by size:;")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        holding: "PillButton.ScriptData name \"size\": data-size is the pill's own, set by size:;")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func anAccordionItemOfAnEmptyTitleIsRefused() {
  let line = #line + 1
  let part = owner(of: Accordion.Item(title: " ", children: []))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: #"Accordion.Item title: Words " " are empty or whitespace"#)
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: #"Accordion.Item title: Words " " are empty or whitespace"#)
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aPillLinkOfAnEmptyURLIsRefused() {
  let line = #line + 1
  let part = PillButton(label: "Buy", action: .link(""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, holding: "PillButton action's URL is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, holding: "PillButton action's URL is empty: give the URL it links to")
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
  #expect(got == #"<a class="cui-btn">Buy</a>"#, "got: \(got)")
}

@Test func aPostOfAnEmptyURLIsWrittenWithNoForm() {
  let got = GlobalNav(
    wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Sign Out", action: .post("")),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"
  ).render().html
  #expect(
    got.contains(#"<li><button type="button" class="cui-globalnav-link">Sign Out</button></li>"#),
    "got: \(got)")
  #expect(!got.contains("<form"), "got: \(got)")
}

@Test func aClassOfTheKitsIsLeftOutAndThePagesKept() {
  let got = PillButton(label: "Buy", action: .button(), class: ["cui-btn-full-width", "buy"])
    .render().html
  #expect(got == #"<button type="button" class="cui-btn buy">Buy</button>"#, "got: \(got)")
}

@Test func scriptDataOfThePartsOwnNameIsLeftOut() {
  let got = PillButton(
    label: "Buy", action: .button(), variant: .secondary,
    scriptData: [PillButton.ScriptData(name: "variant", value: "x")]
  ).render().html
  #expect(
    got == #"<button type="button" class="cui-btn" data-variant="secondary">Buy</button>"#,
    "got: \(got)")
}

@Test func anOptionGroupOfNoOptionsRefusesABadName() {
  let line = #line + 1
  let part = OptionGroup(name: "", value: nil, options: [])
  let got = written(part)
  let refusal = #"OptionGroup name: ID "": an id is one token"#
  #expect(got.checked.contains { $0.isAt(#fileID, line, holding: refusal) }, "\(got.checked)")
  #expect(got.rendered.contains { $0.isAt(#fileID, line, holding: refusal) }, "\(got.rendered)")
}
