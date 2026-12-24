import CiderConsole
import CiderSite
import Testing
import TypedHTML

// TypedHTML decision 67: an address a browser runs as script is refused by the element that takes it, which writes
// about:invalid. Each part below that takes the record's address has a line of its own, 1 and up.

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

/// The lines of the refusals, those of an address alone that hold its text, which each of `check()` and
/// `render().refusals` is to list.
private func linesRefused(in refusals: [Refusal]) -> [Int] {
  refusals.filter {
    $0.isAt(#fileID, Int($0.line), rule: "URLValue: ", value: scriptAddress)
  }.map { Int($0.line) }.sorted()
}

@Test(arguments: [(sitePage, 1...6), (consolePage, 1...7), (requestingPage, 1...11)])
func anAddressThatABrowserRunsIsRefusedAtTheLineOfEachPartThatTakesIt(
  page: @Sendable (String) -> Document, lines: ClosedRange<Int>
) {
  let got = written(page(scriptAddress))
  #expect(linesRefused(in: got.checked) == Array(lines), "\(got.checked)")
  #expect(linesRefused(in: got.rendered) == Array(lines), "\(got.rendered)")
  #expect(got.checked.count == lines.count, "\(got.checked)")
  #expect(got.rendered.count == lines.count, "\(got.rendered)")
  #expect(!got.html.contains("javascript:"), "\(got.html)")
  // no part leaves out more than the address
  #expect(got.html == written(page("about:invalid")).html)
}
