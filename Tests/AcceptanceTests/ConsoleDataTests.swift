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
    testDescription: "a badge of a blank label", node: P(children: [ConsoleBadge(label: " ")]),
    want: "<p></p>"),
  ConsoleDataCase(
    testDescription: "a badge of a zero-width-space label",
    node: P(children: [ConsoleBadge(label: "\u{200B}", color: .info)]), want: "<p></p>"),
  ConsoleDataCase(
    testDescription: "a banner of nothing", node: ConsoleBanner(color: .error), want: ""),
  ConsoleDataCase(testDescription: "a card of nothing", node: ConsoleCard(), want: ""),
  ConsoleDataCase(
    testDescription: "a card whose children are made from no records",
    node: ConsoleCard(children: [String]().map { P(children: [$0]) }), want: ""),
  ConsoleDataCase(
    testDescription: "a card of an action alone", node: ConsoleCard(actions: ["Edit"]),
    want:
      #"<div class="cui-console-card"><div class="cui-console-card-header">Edit</div></div>"#),
  ConsoleDataCase(
    testDescription: "a card of a child alone",
    node: ConsoleCard(children: [P(children: ["1 job"])]),
    want: #"<div class="cui-console-card"><p>1 job</p></div>"#),
  ConsoleDataCase(
    testDescription: "a card of a child that writes nothing, its box still drawn",
    node: ConsoleCard(children: [ConsoleList(rows: [])]),
    want: #"<div class="cui-console-card"></div>"#),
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
    testDescription: "a list row of a blank title, its detail alone",
    node: ConsoleList(rows: [ConsoleList.Row(title: " \n", detail: "2 events")]),
    want:
      #"<div class="cui-console-list-row"><span class="cui-console-list-detail">2 events</span></div>"#
  ),
  ConsoleDataCase(
    testDescription: "a status of a blank label",
    node: P(children: [ConsoleStatus(label: " ", color: .info)]),
    want:
      #"<span class="cui-console-status" data-color="info"><span class="cui-console-status-mark"></span></span>"#
  ),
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
    testDescription: "a table cell of a blank label",
    node: P(children: [ConsoleTableCell(label: " ")]),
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

@Test func aChartsBelowZeroBarIsDrawnAsZero() {
  #expect(chart([-5, 10]).contains(#"<title>-5</title><rect x="3" y="140" width="80" height="0""#))
}

@Test func aChartOfTheLargestCountsScalesThemWithoutOverflow() {
  let got = chart([Int.max, Int.max / 2])
  #expect(got.contains(#"y="4" width="80" height="136""#), "got: \(got)")
  #expect(got.contains(#"y="72" width="80" height="68""#), "got: \(got)")
}

@Test(arguments: [
  (1, nil), (2, "1"), (3, nil), (10, "5"), (48_213, "24106"), (Int.max, "4611686018427387903"),
])
func aChartsMiddleLineHasTheWholeNumberThatStandsThereOrIsNotDrawn(peak: Int, half: String?) {
  let got = chart([peak])
  let label = got.firstMatch(of: /data-at="half">([^<]*)</)?.output.1
  #expect(label.map(String.init) == half, "got: \(got)")
  #expect(got.contains(#"<line x1="0" y1="50%""#) == (half != nil), "got: \(got)")
  #expect(got.contains(">peak \(peak)</span>"), "got: \(got)")
}

@Test func aChartOfMoreBarsThanThePlotHasUnitsDrawsEachThinAndInItsPlace() throws {
  let got = chart(Array(repeating: 1, count: 2_000))
  let bars = got.matches(of: /<rect x="([^"]+)" y="[^"]+" width="([^"]+)"/)
  let places = try bars.map { try #require(Double($0.output.1)) }
  let widths = try bars.map { try #require(Double($0.output.2)) }
  #expect(places.count == 2_000)
  #expect(widths.allSatisfy { $0 > 0 }, "got: \(got.prefix(400))")
  #expect(zip(places, places.dropFirst()).allSatisfy { $0 < $1 }, "got: \(got.prefix(400))")
}

@Test func aValueAboveZeroHasABarOneUnitHighAtLeastAndZeroHasNone() {
  let got = chart([10_000, 30, 1, 0])
  #expect(
    got.contains(
      #"<title>30</title><rect x="89" y="139" width="80" height="1" class="cui-console-chart-mark cui-console-chart-mark-thin""#
    ), "\(got)")
  #expect(got.contains(#"<title>1</title><rect x="175" y="139" width="80" height="1""#), "\(got)")
  #expect(got.contains(#"<title>0</title><rect x="261" y="140" width="80" height="0""#), "\(got)")
}

@Test func aChartOfSevenBarsSharesThePlotsWidthAndScalesEachBarToThePeak() {
  let got = chart([1, 2, 3, 4, 5, 6, 7])
  #expect(
    got
      == #"<figure class="cui-console-chart" aria-label="Events"><div class="cui-console-chart-plot">"#
      + #"<svg xmlns="http://www.w3.org/2000/svg" class="cui-console-chart-grid" aria-hidden="true"><line x1="0" y1="0" x2="100%" y2="0"/></svg>"#
      + #"<span class="cui-console-chart-scale" aria-hidden="true">peak 7</span>"#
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
