import CiderSite
import Testing
import TypedHTML

@Test func aPillOfEmptyWordsTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton(label: "", action: .button())
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"PillButton label: Words "" are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aPageOfNoTitleTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Page(lang: "en", title: " ", main: [])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains(#"Page title: Words " " are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aTextFieldOfAnEmptyIDTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextField(id: "", type: .email, label: "Email")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains(#"TextField id: ID "": an id is one token"#), "stderr: \(stderr)")
}

@Test func aTextFieldIDWithASpaceTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextField(id: "e mail", type: .email, label: "Email", help: "Once a month.")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("TextField id: ID \"e mail\": an id is one token"), "stderr: \(stderr)")
}

@Test func aTextFieldOfEmptyHelpTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextField(id: "email", type: .email, label: "Email", help: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"TextField help: Words "" are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aTextFieldOfAnEmptyPrefixTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextField(id: "amount", label: "Amount", prefix: " ")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"TextField prefix: Words " " are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aPagesMainClassOfTheKitsTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Page(lang: "en", title: "Store", main: [], mainClass: ["cui-btn"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"Page mainClass "cui-btn": the class is the kit's"#), "stderr: \(stderr)")
}

@Test func aGlobalNavOfNoHomeTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = GlobalNav(
      wordmark: "Cider", home: "", link: GlobalNav.Link(label: "Store", action: .link("/store")),
      ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("GlobalNav home is empty: give the URL it links to"), "stderr: \(stderr)")
}

@Test func aGlobalNavLinkOfNoURLTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = GlobalNav.Link(label: "Sign Out", action: .post(""))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("GlobalNav.Link action's URL is empty: give the URL it links to"),
    "stderr: \(stderr)")
}

@Test func anOptionGroupNameWithASpaceTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = OptionGroup(
      name: "stor age", value: nil, options: [OptionGroup.Option(value: "256", title: "256GB")])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("OptionGroup name: ID \"stor age\": an id is one token"), "stderr: \(stderr)")
}

@Test func anOptionOfAnEmptyTitleTrapsOnItsLine() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = OptionGroup.Option(value: "256", title: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"OptionGroup.Option title: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func anOptionOfAnEmptyDetailTrapsOnItsLine() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = OptionGroup.Option(value: "256", title: "256GB", detail: " ")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"OptionGroup.Option detail: Words " " are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aTextFieldOfAnEmptyErrorTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextField(id: "invoice", label: "Invoice", validity: .error(""))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"TextField validity: Words "" are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aPageOfNoLangTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Page(lang: "", title: "x", main: [])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"Page lang: LanguageTag "": a language tag is BCP 47's"#), "stderr: \(stderr)")
}

@Test func aPartGivenAKitClassTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton(label: "Buy", action: .button(), class: ["cui-btn-full-width"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      #"PillButton class "cui-btn-full-width": the class is the kit's, written by its parts"#),
    "stderr: \(stderr)")
}

@Test func aPillsClassOfTwoNamesTrapsUnrendered() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton(label: "Buy", action: .button(), class: ["a b"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"PillButton class: Class "a b": a Class is one class name"#),
    "stderr: \(stderr)")
}

@Test func aDescriptionListsClassOfTwoNamesTrapsUnrendered() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = DescriptionList(items: [], class: ["a b"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"DescriptionList class: Class "a b": a Class is one class name"#),
    "stderr: \(stderr)")
}

@Test func aTextLinksClassOfTwoNamesTrapsUnrendered() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = TextLink(href: "/x", class: ["a b"], children: ["x"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"TextLink class: Class "a b": a Class is one class name"#), "stderr: \(stderr)"
  )
}

@Test func aMessagesClassOfTwoNamesTrapsUnrendered() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Message(content: .line([]), class: ["a b"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"Message class: Class "a b": a Class is one class name"#), "stderr: \(stderr)")
}

@Test func aPillsScriptDataOfThePillsOwnNameTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton.ScriptData(name: "variant", value: "x")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "PillButton.ScriptData name \"variant\": data-variant is the pill's own, set by variant:; give the page's script a name of its own"
    ), "stderr: \(stderr)")
}

@Test func aPillsScriptDataOfItsSizeTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton.ScriptData(name: "size", value: "x")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "PillButton.ScriptData name \"size\": data-size is the pill's own, set by size:;"),
    "stderr: \(stderr)")
}

@Test func anAccordionItemOfAnEmptyTitleTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = Accordion.Item(title: " ", children: [])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"Accordion.Item title: Words " " are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aPillLinkOfAnEmptyURLTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = PillButton(label: "Buy", action: .link(""))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("PillButton action's URL is empty: give the URL it links to"),
    "stderr: \(stderr)")
}
