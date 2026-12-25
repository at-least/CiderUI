import CiderConsole
import CiderSite
import Testing
import TypedHTML

/// A record as a database can hold it: every text blank.
private struct Record: Sendable {
  let name: String
  let slug: String
  let url: String
  let lang: String
}

/// Made at run time, so no literal reaches a part.
private func blankRecord(url: String) -> Record {
  Record(name: " ", slug: "", url: url, lang: "")
}

/// A part written from the record, and the words of each refusal its blank values bring.
private struct BlankPart {
  let part: any Node
  /// What the inits refused, which `check()` and `render().refusals` return: each listed as often as it is told, which is once
  /// for each value, though several of the part's elements take it or another made of it (decision 94).
  let refused: [String]
  /// The page's own rules the blank values break, which `check()` alone returns.
  var pageRules: [String] = []
  /// False for a badge, whose ground would hold no word (decision 74).
  var isWritten = true
}

/// Decision 131: every part of both sets, each of its values from the blank record the way a site writes run-time
/// text (`Words(text) ?? "…"`, `URLValue(text)`, `"\(text)"` for an id, a form name, a language tag). All stand in this one
/// body, which `theBlankDataTestWritesEveryPublicType` reads.
private func everyPart(of record: Record) -> [BlankPart] {
  let words = Words(record.name) ?? "Untitled"
  let href = URLValue(record.url)
  let id: ID = "\(record.slug)"
  let name: FormName = "\(record.slug)"
  let lang: LanguageTag = "\(record.lang)"
  let blankURL = "is blank: give the URL it links to"
  let emptyID = "ID: an id is one token"
  let site: [BlankPart] = [
    BlankPart(part: Accordion(items: [Accordion.Item(title: words, children: [])]), refused: []),
    BlankPart(
      part: DescriptionList(
        items: [DescriptionList.Item(term: record.name, details: [])], id: id),
      refused: ["DescriptionList id: \(emptyID)"]),
    BlankPart(part: GlobalFooter(copyright: words, href: href), refused: []),
    BlankPart(
      part: GlobalNav(
        wordmark: words, home: href, link: GlobalNav.Link(label: words, action: .link(href)),
        otherLinks: [GlobalNav.Link(label: words, action: .post(href))], ariaLabel: words,
        skipLabel: words, openAriaLabel: words, closeAriaLabel: words),
      refused: [
        "GlobalNav home \(blankURL)",
        // of each link's own URL
        "GlobalNav.Link action's URL \(blankURL)", "GlobalNav.Link action's URL \(blankURL)",
      ]),
    BlankPart(
      part: Message(content: .line([record.name]), id: id),
      refused: ["Message id: \(emptyID)"]),
    BlankPart(
      part: OptionGroup(
        name: id, value: record.name,
        options: [
          OptionGroup.Option(value: record.name, title: words, detail: words),
          OptionGroup.Option(value: record.name, title: words),
        ]),
      refused: ["OptionGroup name: \(emptyID)"]),
    BlankPart(
      part: Page(lang: lang, title: words, main: []).document,
      refused: ["Page lang: LanguageTag: a language tag"]),
    BlankPart(
      part: PillButton(
        label: words, action: .link(href), id: id,
        scriptData: [PillButton.ScriptData(name: "job", value: record.name)]),
      refused: ["PillButton action's URL \(blankURL)", "PillButton id: \(emptyID)"]),
    BlankPart(part: Prose(children: [P(children: [record.name])]), refused: []),
    BlankPart(part: Ribbon(children: [record.name]), refused: []),
    BlankPart(
      part: TextField(
        id: id, label: words, value: record.name, validity: .error(words), help: words,
        prefix: words),
      refused: ["TextField id: \(emptyID)"]),
    BlankPart(
      part: TextLink(href: href, id: id, children: [record.name]),
      refused: ["TextLink id: \(emptyID)"], pageRules: ["with no accessible name"]),
  ]
  let confirm = ConsoleConfirm(question: words, action: words, detail: words)
  let sidebar = ConsoleSidebar(
    wordmark: words, home: href,
    section: ConsoleSidebar.Section(
      title: Words(record.name), item: ConsoleSidebar.Item(label: words, href: href)),
    ariaLabel: words, skipLabel: words, openAriaLabel: words, closeAriaLabel: words,
    current: href)
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: words) { (row: Record) in
      ConsoleTableCell(label: row.name, href: URLValue(row.url), detail: Words(row.name))
    }, rows: [record], body: ConsoleTableBody(id: id))
  let console: [BlankPart] = [
    BlankPart(part: ConsoleBadge(label: record.name), refused: [], isWritten: false),
    BlankPart(
      part: ConsoleBanner(color: .info, title: Words(record.name), body: [record.name]),
      refused: []),
    BlankPart(
      part: ConsoleButton(
        label: words, action: .command(.showModal, for: id), id: id,
        scriptData: [ConsoleButton.ScriptData(name: "job", value: record.name)]),
      refused: ["ConsoleButton .command(for:): \(emptyID)", "ConsoleButton id: \(emptyID)"]),
    BlankPart(
      part: ConsoleButton(
        label: words, action: .link(href), hx: Hx(request: .post(href)), confirm: confirm),
      refused: []),
    BlankPart(part: ConsoleCard(title: [record.name], children: []), refused: []),
    BlankPart(
      part: ConsoleChart(
        ariaLabel: words, peakLabel: { _ in words }, empty: Words(record.name),
        axis: ConsoleChart.Axis(start: words, end: words),
        bars: [ConsoleChart.Bar(title: words, value: 1)]),
      refused: []),
    BlankPart(
      part: ConsoleCheckbox(label: words, name: name, value: record.name, id: id),
      refused: [
        "ConsoleCheckbox name: FormName: a form control's name", "ConsoleCheckbox id: \(emptyID)",
      ]),
    BlankPart(
      part: ConsoleCode(
        id: id, scriptData: [ConsoleCode.ScriptData(name: "job", value: record.name)],
        children: [record.name]),
      refused: ["ConsoleCode id: \(emptyID)"]),
    BlankPart(
      part: ConsoleContent(
        sidebar: sidebar, back: ConsoleContent.Back(label: words, href: href), title: words,
        detail: Words(record.name)),
      refused: [
        "ConsoleSidebar home \(blankURL)", "ConsoleSidebar.Item href \(blankURL)",
        "ConsoleContent.Back href \(blankURL)",
      ]),
    BlankPart(
      part: ConsoleDescriptionList(
        items: [ConsoleDescriptionList.Item(term: record.name, details: [])]),
      refused: []),
    BlankPart(
      part: ConsoleDialog(
        id: id, title: words, children: [P(children: [record.name])],
        action: ConsoleButton(label: words, action: .submit())),
      refused: ["ConsoleDialog id: \(emptyID)"]),
    BlankPart(part: ConsoleDisclosure(title: words, children: []), refused: []),
    BlankPart(
      part: ConsoleEmptyState(size: .small, title: words, detail: Words(record.name)), refused: []),
    BlankPart(
      part: ConsoleField(
        label: words, error: words, id: id, control: .input(value: record.name), name: name),
      refused: [
        "ConsoleField id: \(emptyID)", "ConsoleField name: FormName: a form control's name",
      ]),
    BlankPart(
      part: ConsoleForm(hx: Hx(request: .post(href)), confirm: confirm, id: id, children: []),
      refused: ["ConsoleForm id: \(emptyID)"]),
    BlankPart(
      part: ConsoleLink(href: href, id: id, children: [record.name]),
      refused: ["ConsoleLink id: \(emptyID)"], pageRules: ["with no accessible name"]),
    BlankPart(
      part: ConsoleList(rows: [ConsoleList.Row(title: record.name, detail: Words(record.name))]),
      refused: []),
    BlankPart(
      part: ConsoleMessage(content: .line([record.name]), preservedID: id),
      refused: ["ConsoleMessage preservedID: \(emptyID)"]),
    BlankPart(
      part: ConsolePage(
        lang: lang, content: ConsoleContent(title: words),
        confirmDialog: ConsoleConfirmDialog(cancel: words)
      ).document,
      refused: ["ConsolePage lang: LanguageTag: a language tag"]),
    BlankPart(part: ConsoleProse(children: [P(children: [record.name])]), refused: []),
    BlankPart(
      part: ConsoleSection(title: words, detail: Words(record.name), children: []), refused: []),
    BlankPart(part: ConsoleStatus(label: record.name, color: .info), refused: []),
    BlankPart(part: table, refused: ["ConsoleTableBody id: \(emptyID)"]),
    BlankPart(
      part: table.bodySwap, refused: ["ConsoleTableBody id: \(emptyID)"]),
    BlankPart(
      part: ConsoleTabs(
        ariaLabel: words, tab: ConsoleTabs.Tab(label: words, href: href), current: href),
      refused: ["ConsoleTabs.Tab href \(blankURL)"]),
  ]
  return site + console
}

@Test(arguments: ["", " "])
func everyPartWrittenFromBlankDataIsWrittenAndListsEachRefusal(url: String) {
  for blank in everyPart(of: blankRecord(url: url)) {
    let got = written(blank.part)
    let name = type(of: blank.part)
    for words in Set(blank.refused) {
      let times = blank.refused.count { $0 == words }
      for refusals in [got.checked, got.rendered] {
        let told = refusals.count { $0.description.contains(words) }
        #expect(told == times, "\(name), \(words): \(refusals)")
      }
    }
    // no refusal but the blank values' own
    for words in blank.pageRules {
      #expect(got.checked.contains { $0.description.contains(words) }, "\(name): \(got.checked)")
    }
    let unwanted = (got.checked + got.rendered).filter { refusal in
      !(blank.refused + blank.pageRules).contains { refusal.description.contains($0) }
    }
    #expect(unwanted == [], "\(name)")
    // TypedHTML decision 61: a refused value is the record's blank text, held apart from the words
    for refusal in got.checked + got.rendered {
      #expect(
        refusal.value.map { $0.allSatisfy(\.isWhitespace) } ?? true,
        "\(name): \(refusal.withValue)")
    }
    #expect(got.html.isEmpty != blank.isWritten, "\(name) wrote \(got.html)")
  }
}
