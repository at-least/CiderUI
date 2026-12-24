import CiderConsole
import CiderSite
import Testing
import TypedHTML

// TypedHTML decision 67: an address a browser runs as script is refused by the element that takes it, which writes
// about:invalid. Each part below that takes the record's address has a line of its own, 1 and up, and its refusal the name
// of the parameter that took it, in the lines' order.

private let siteNames = [
  "GlobalNav home", "GlobalNav.Link action's URL", "GlobalNav.Link action's URL",
  "PillButton action's URL", "TextLink href", "GlobalFooter href",
]
private let consoleNames = [
  "ConsoleSidebar home", "ConsoleSidebar.Item href", "ConsoleContent.Back href",
  "ConsoleTabs.Tab href", "ConsoleButton action's URL", "ConsoleLink href",
  "ConsoleTableCell href",
]

@Sendable private func sitePage(url: String) -> Document {
  let address = URLValue(url)
  return Page(
    lang: "en", title: "Store",
    beforeMain: [
      GlobalNav(
        wordmark: "Cider", home: address,
        link: GlobalNav.Link(label: "Store", action: .link(address), line: 2),
        otherLinks: [
          GlobalNav.Link(label: "Sign Out", action: .post(address), line: 3),
          GlobalNav.Link(label: "Support", action: .link("/support")),
        ], ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close",
        line: 1)
    ],
    main: [
      H1(children: ["Store"]),
      PillButton(label: "Buy", action: .link(address), line: 4),
      P(children: [TextLink(href: address, children: ["Compare"], line: 5)]),
    ], afterMain: [GlobalFooter(copyright: "Cider Inc.", href: address, line: 6)]
  ).document
}

@Sendable private func consolePage(url: String) -> Document {
  let address = URLValue(url)
  let sidebar = ConsoleSidebar(
    wordmark: "Cider", home: address,
    section: ConsoleSidebar.Section(
      item: ConsoleSidebar.Item(label: "Apps", href: address, line: 2),
      otherItems: [ConsoleSidebar.Item(label: "Users", href: "/users")]),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close", line: 1
  )
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: "Version") { (url: String) in
      ConsoleTableCell(label: "1.0", href: URLValue(url), detail: "iOS", line: 7)
    }, rows: [url])
  return ConsolePage(
    lang: "en",
    content: ConsoleContent(
      sidebar: sidebar, back: ConsoleContent.Back(label: "Apps", href: address, line: 3),
      title: "Cider",
      children: [
        ConsoleTabs(
          ariaLabel: "App", tab: ConsoleTabs.Tab(label: "Info", href: address, line: 4),
          otherTabs: [ConsoleTabs.Tab(label: "Reviews", href: "/reviews")], current: "/reviews"),
        ConsoleButton(label: "Open", action: .link(address), line: 5),
        P(children: [ConsoleLink(href: address, children: ["Crashes"], line: 6)]),
        table,
      ])
  ).document
}

/// Each part that takes an `hx:`, by the line of its `Hx`, as it is the request that holds the address.
@Sendable private func requestingPage(url: String) -> Document {
  let address = URLValue(url)
  func request(_ line: UInt) -> Hx { Hx(request: .post(address), line: line) }
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: "Version") { (version: String) in version },
    rows: ["1.0"], body: ConsoleTableBody(hx: request(9)))
  return ConsolePage(
    lang: "en",
    content: ConsoleContent(
      title: "Cider",
      children: [
        PillButton(label: "Buy", action: .button(), hx: request(1)),
        TextField(id: "city", label: "City", hx: request(2)),
        OptionGroup(
          name: "size", value: nil, options: [OptionGroup.Option(value: "s", title: "Small")],
          hx: request(3)),
        ConsoleButton(label: "Copy", action: .button(), hx: request(4)),
        ConsoleButton(
          label: "Delete", action: .button(), hx: request(5),
          confirm: ConsoleConfirm(question: "Delete it?", action: "Delete")),
        ConsoleCheckbox(label: "Paid", name: "paid", hx: request(6)),
        ConsoleCheckbox(ariaLabel: "Select", name: "selected", hx: request(7)),
        ConsoleField(label: "Name", id: "name", control: .input(), hx: request(8)),
        table,
        ConsoleDialog(
          id: "rename", title: "Rename", action: ConsoleButton(label: "Save", action: .submit()),
          hx: request(10)),
        ConsoleForm(
          hx: request(11), confirm: ConsoleConfirm(question: "Send it?", action: "Send"),
          children: [ConsoleButton(label: "Send", action: .submit())]),
      ])
  ).document
}

private let scriptAddress = "javascript:alert(1)"

/// Whether each name has its refusal, an address alone's that holds its text, at the line of its place, and no other
/// refusal stands among them: what `check()` and `render().refusals` are each to list. An address of an `hx:` has no name.
private func refusesEach(_ names: [String?], in refusals: [Refusal]) -> Bool {
  refusals.count == names.count
    && names.enumerated().allSatisfy { place, name in
      refusals.contains {
        $0.isAt(
          #fileID, place + 1, rule: (name.map { $0 + ": " } ?? "") + "URLValue: ",
          value: scriptAddress)
      }
    }
}

@Test(arguments: [
  (sitePage, siteNames), (consolePage, consoleNames),
  (requestingPage, [String?](repeating: nil, count: 11)),
])
func anAddressThatABrowserRunsIsRefusedAtTheLineAndByTheNameOfEachParameterThatTakesIt(
  page: @Sendable (String) -> Document, names: [String?]
) {
  let got = written(page(scriptAddress))
  #expect(refusesEach(names, in: got.checked), "\(got.checked)")
  #expect(refusesEach(names, in: got.rendered), "\(got.rendered)")
  #expect(!got.html.contains("javascript:"), "\(got.html)")
  // no part leaves out more than the address
  #expect(got.html == written(page("about:invalid")).html)
}

@Test func twoAddressesRefusedOnOneLineAreToldApartByTheirParameters() {
  let nav = GlobalNav(
    wordmark: "Cider", home: URLValue(scriptAddress),
    link: GlobalNav.Link(label: "Store", action: .link(URLValue(scriptAddress)), line: 1),
    ariaLabel: "Global", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close", line: 1)
  let got = written(nav).rendered
  #expect(got.count == 2, "\(got)")
  for name in ["GlobalNav home", "GlobalNav.Link action's URL"] {
    #expect(
      got.contains { $0.isAt(#fileID, 1, rule: "\(name): URLValue: ", value: scriptAddress) },
      "\(got)")
  }
}
