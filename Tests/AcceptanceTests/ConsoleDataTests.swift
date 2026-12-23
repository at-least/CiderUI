import CiderConsole
import Testing
import TypedHTML

struct ConsoleDataCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let node: any Flow
  let want: String
}

@Test(arguments: [
  ConsoleDataCase(
    testDescription: "a badge of no label", node: P(children: [ConsoleBadge(label: "")]),
    want: "<p></p>"),
  ConsoleDataCase(
    testDescription: "a banner of nothing", node: ConsoleBanner(color: .error), want: ""),
  ConsoleDataCase(
    testDescription: "a dl of no items", node: ConsoleDescriptionList(items: []), want: ""),
  ConsoleDataCase(
    testDescription: "a dl item of no term",
    node: ConsoleDescriptionList(items: [ConsoleDescriptionList.Item(term: "", details: [])]),
    want: #"<dl class="cui-console-description-list"><dt></dt><dd></dd></dl>"#),
  ConsoleDataCase(testDescription: "a list of no rows", node: ConsoleList(rows: []), want: ""),
  ConsoleDataCase(
    testDescription: "a list row of no title or detail",
    node: ConsoleList(rows: [ConsoleList.Row(title: "")]),
    want: #"<div class="cui-console-list"><div class="cui-console-list-row"></div></div>"#),
  ConsoleDataCase(
    testDescription: "a status of no label",
    node: P(children: [ConsoleStatus(label: "", color: .info)]),
    want:
      #"<span class="cui-console-status" data-color="info"><span class="cui-console-status-mark"></span></span>"#
  ),
  ConsoleDataCase(
    testDescription: "a table of no rows",
    node: ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: [String]()),
    want: "<tbody></tbody>"),
  ConsoleDataCase(
    testDescription: "a table cell of no label",
    node: P(children: [ConsoleTableCell(label: "")]),
    want: "<p></p>"),
  ConsoleDataCase(
    testDescription: "a table cell link of no label, the table's mark for none its words",
    node: P(children: [ConsoleTableCell(label: "", href: "/jobs/12")]),
    want: #"<p><a href="/jobs/12" class="cui-console-table-link">—</a></p>"#),
  ConsoleDataCase(
    testDescription: "a table cell link of a blank label, the table's mark for none its words",
    node: P(children: [ConsoleTableCell(label: " ", href: "/jobs/12")]),
    want: #"<p><a href="/jobs/12" class="cui-console-table-link">—</a></p>"#),
  ConsoleDataCase(
    testDescription:
      "a table cell link of a zero-width-space label, the table's mark for none its words",
    node: P(children: [ConsoleTableCell(label: "\u{200B}", href: "/jobs/12")]),
    want: #"<p><a href="/jobs/12" class="cui-console-table-link">—</a></p>"#),
  ConsoleDataCase(
    testDescription: "an empty message, for a script to fill",
    node: ConsoleMessage(content: .line([])),
    want: #"<p class="cui-console-message" role="status"></p>"#),
])
func consoleDataRendersWhateverItIs(_ data: ConsoleDataCase) {
  let got = data.node.render().html
  if data.want.isEmpty {
    #expect(got == "")
  } else {
    #expect(got.contains(data.want), "got: \(got)")
  }
}

@Test func aDialogOfNoChildrenWritesNoBody() {
  let got = ConsoleDialog(
    id: "d", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit())
  )
  .render().html
  #expect(
    got
      == #"<dialog id="d" class="cui-console-dialog" aria-labelledby="d-title"><h2 id="d-title" class="cui-console-dialog-title">Delete?</h2><form method="dialog" class="cui-console-dialog-actions"><button type="submit" class="cui-console-button">OK</button></form></dialog>"#,
    "got: \(got)")
}

@Test func tabsAndASidebarMarkNoneCurrentForAURLNoneLinksTo() {
  let tabs = ConsoleTabs(
    ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Issues", href: "/issues"),
    current: "/issues?page=2"
  )
  .render().html
  let sidebar = ConsoleContent(
    sidebar: ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Acme", skipLabel: "Skip to Content", openAriaLabel: "Menu",
      closeAriaLabel: "Close", current: "/jobs/1"), title: "Job 1"
  )
  .render().html
  #expect(!tabs.contains("aria-current"), "got: \(tabs)")
  #expect(!sidebar.contains("aria-current"), "got: \(sidebar)")
}

private func chart(_ values: [Int]) -> String {
  ConsoleChart(
    ariaLabel: "Events", peakLabel: { "peak \($0)" }, axis: ConsoleChart.Axis(start: "a", end: "b"),
    bars: values.map { ConsoleChart.Bar(title: "\($0)", value: $0) }
  )
  .render().html
}

@Test func aChartOfNoBarsOrNoneAboveZeroWritesNoScaleAndFlatBars() {
  for values in [[], [0, 0], [-3, 0], [Int.min]] {
    let got = chart(values)
    #expect(!got.contains("cui-console-chart-scale"), "\(values) got: \(got)")
    let bars = got.split(separator: "<rect").count - 1
    let flat = got.split(separator: #"height="0""#).count - 1
    #expect(bars == values.count, "\(values) got: \(got)")
    #expect(flat == bars, "\(values) got: \(got)")
  }
}

@Test func aChartOfNoBarsOrNoneAboveZeroWritesItsEmptyWords() {
  for values in [[], [0, 0], [-3, 0]] {
    let got = ConsoleChart(
      ariaLabel: "Events: 0", empty: "None yet.", axis: ConsoleChart.Axis(start: "a", end: "b"),
      bars: values.map { ConsoleChart.Bar(title: "\($0)", value: $0) }
    )
    .render().html
    #expect(
      got.contains(#"<p class="cui-console-chart-empty">None yet.</p>"#), "\(values) got: \(got)")
  }
}

struct NoLineCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let node: @Sendable (Words?) -> any Flow
}

/// Decision 74: a record's blank text, given as `Words(text)`, writes what no text does and refuses nothing.
@Test(arguments: [
  NoLineCase(testDescription: "a content's detail") { ConsoleContent(title: "Jobs", detail: $0) },
  NoLineCase(testDescription: "a section's detail") {
    ConsoleSection(title: "Jobs", detail: $0, children: [])
  },
  NoLineCase(testDescription: "an empty state's detail") {
    ConsoleEmptyState(size: .small, title: "No Jobs", detail: $0)
  },
  NoLineCase(testDescription: "a status's detail") {
    ConsoleStatus(label: "Up", detail: $0, color: .success)
  },
  NoLineCase(testDescription: "a list row's detail") {
    ConsoleList(rows: [ConsoleList.Row(title: "Jobs", detail: $0)])
  },
  NoLineCase(testDescription: "a table cell's detail") {
    ConsoleTableCell(label: "Jobs", detail: $0)
  },
  NoLineCase(testDescription: "a banner's title") {
    ConsoleBanner(color: .info, title: $0, body: ["Ran."])
  },
  NoLineCase(testDescription: "a banner's title alone") { ConsoleBanner(color: .info, title: $0) },
  NoLineCase(testDescription: "a sidebar section's title") {
    ConsoleContent(
      sidebar: ConsoleSidebar(
        wordmark: "Acme", home: "/",
        section: ConsoleSidebar.Section(
          title: $0, item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
        ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"),
      title: "Jobs")
  },
  NoLineCase(testDescription: "a chart's empty words") {
    ConsoleChart(
      ariaLabel: "Events", empty: $0, axis: ConsoleChart.Axis(start: "a", end: "b"), bars: [])
  },
])
func aRecordsBlankTextWritesNoLineAndRefusesNothing(_ line: NoLineCase) {
  let none = written(line.node(nil))
  for text in ["", " ", "\u{200B}"] {
    let got = written(line.node(Words(text)))
    #expect(got.html == none.html)
    #expect(got.checked == [])
    #expect(got.rendered == [])
  }
}

@Test func aChartsBelowZeroBarIsDrawnAsZero() {
  #expect(chart([-5, 10]).contains(#"<title>-5</title><rect x="3" y="140" width="80" height="0""#))
}

@Test func aChartOfTheLargestCountsScalesThemWithoutOverflow() {
  let got = chart([Int.max, Int.max / 2])
  #expect(got.contains(#"y="4" width="80" height="136""#), "got: \(got)")
  #expect(got.contains(#"y="72" width="80" height="68""#), "got: \(got)")
}

@Test func aChartOfMoreBarsThanThePlotHasUnitsDrawsThemWithoutTrapping() {
  let got = chart(Array(repeating: 1, count: 2_000))
  #expect(got.contains(#"width="0""#), "got: \(got.prefix(400))")
}

@Test func aChartOfSevenBarsSharesThePlotsWidthAndScalesEachBarToThePeak() {
  let got = chart([1, 2, 3, 4, 5, 6, 7])
  #expect(
    got
      == #"<figure class="cui-console-chart" aria-label="Events"><div class="cui-console-chart-plot">"#
      + #"<svg xmlns="http://www.w3.org/2000/svg" class="cui-console-chart-grid" aria-hidden="true"><line x1="0" y1="0" x2="100%" y2="0"/><line x1="0" y1="50%" x2="100%" y2="50%"/></svg>"#
      + #"<span class="cui-console-chart-scale" aria-hidden="true">peak 7</span><span class="cui-console-chart-scale" aria-hidden="true" data-at="half">3.5</span>"#
      + #"<svg xmlns="http://www.w3.org/2000/svg" height="140" viewBox="0 0 600 140" preserveAspectRatio="none" class="cui-console-chart-svg">"#
      + #"<g class="cui-console-chart-bar"><title>1</title><rect x="3" y="121" width="80" height="19" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>2</title><rect x="89" y="101" width="80" height="39" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>3</title><rect x="174" y="82" width="80" height="58" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>4</title><rect x="260" y="62" width="80" height="78" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>5</title><rect x="346" y="43" width="80" height="97" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>6</title><rect x="432" y="23" width="80" height="117" class="cui-console-chart-mark"/></g>"#
      + #"<g class="cui-console-chart-bar"><title>7</title><rect x="517" y="4" width="80" height="136" class="cui-console-chart-mark"/></g>"#
      + #"</svg></div><div class="cui-console-chart-axis" aria-hidden="true"><span>a</span><span>b</span></div></figure>"#,
    "got: \(got)")
}
