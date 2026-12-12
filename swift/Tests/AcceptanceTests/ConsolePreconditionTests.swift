import CiderConsole
import CiderIcons
import Testing
import TypedHTML

private func writeSidebar(home: URLValue, fileID: StaticString = #fileID, line: UInt = #line) {
  _ = ConsoleSidebar(
    wordmark: "Acme", home: home,
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close",
    fileID: fileID, line: line)
}

@Test func aButtonOfEmptyWordsTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton(label: "", action: .button())
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleButton label: Words "" are empty or whitespace"#), "stderr: \(stderr)")
}

private let emptyPeakLabelLine = #line + 2
private func writeChartOfAnEmptyPeakLabel() {
  _ = ConsoleChart(
    ariaLabel: "Events", peakLabel: { _ in "" }, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
    bars: [ConsoleChart.Bar(title: "Mon: 1", value: 1)])
}

private let emptyColumnLine = #line + 3
private func writeTableOfAnEmptyColumn() {
  let job = ConsoleTableColumn<String>(label: "Job") { $0 }
  let empty = ConsoleTableColumn<String>(label: "") { $0 }
  _ = ConsoleTable(column: job, otherColumns: [empty], rows: [])
}

@Test func aChartsEmptyPeakLabelTrapsOnTheChartsLine() async {
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    writeChartOfAnEmptyPeakLabel()
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(emptyPeakLabelLine): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleChart peakLabel: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aTableColumnOfNoLabelTrapsOnItsLine() async {
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    writeTableOfAnEmptyColumn()
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(emptyColumnLine): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleTableColumn label: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aContentOfNoTitleTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleContent(title: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleContent title: Words "" are empty or whitespace"#), "stderr: \(stderr)"
  )
}

@Test func aSidebarOfNoWordmarkTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleSidebar(
      wordmark: "", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleSidebar wordmark: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aButtonGivenAKitClassTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton(label: "Save", action: .submit(), class: ["cui-console-btn-icon"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton class \"cui-console-btn-icon\": the class is the kit's, written by its parts: give a class of the page's own, or ConsoleTypeStyle's"
    ), "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfTheButtonsOwnNameTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "variant", value: "x")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"variant\": data-variant is the button's own, set by variant:; give the page's script a name of its own"
    ), "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfItsColorTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "color", value: "x")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"color\": data-color is the button's own, set by destructive:;"
    ), "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfTheConfirmDialogsTrapsNamingConfirm() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "confirm-action", value: "Delete")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"confirm-action\": data-confirm-action is the button's own, set by confirm:;"
    ), "stderr: \(stderr)")
}

extension ConsoleTableBody {
  fileprivate func table(of rows: [String]) -> ConsoleTable<String> {
    ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: rows, body: self)
  }
}

@Test func aTablesBodyOutOfBandWithNoIDTrapsOnItsLine() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleTableBody(hx: Hx(swapOOB: .replace)).table(of: ["backup"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("Tbody's hx gives swapOOB: .replace with no id"), "stderr: \(stderr)")
}

@Test func aDialogOfAnEmptyTitleTrapsNamingTheScriptsSpelling() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleDialog(id: "d", title: "", action: ConsoleButton(label: "OK", action: .submit()))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleDialog title is empty: a dialog whose title the page's script writes is ConsoleDialog(scriptTitledID:)"
    ), "stderr: \(stderr)")
}

@Test func aDialogOfABlankTitleTrapsNamingItsParameter() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleDialog(id: "d", title: " ", action: ConsoleButton(label: "OK", action: .submit()))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleDialog title: Words " " are empty or whitespace"#), "stderr: \(stderr)"
  )
}

@Test func aConfirmOfEmptyWordsTrapsNamingItsParameter() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleConfirm(question: "Delete job 12?", action: "Delete", detail: " ")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleConfirm detail: Words " " are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aConfirmOfAnEmptyQuestionTrapsOnItsLine() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleConfirm(question: "", action: "Delete")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleConfirm question: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

private let askingButtonLine = #line + 3
private func writeButtonWhoseHxAlsoAsks() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  _ = ConsoleButton(
    label: "Delete", action: .button(),
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask)
}

private let askingFormLine = #line + 3
private func writeFormHxThatAlsoAsks() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  _ = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask, children: [])
}

@Test func aConfirmingButtonWhoseHxAlsoAsksTrapsOnTheButtonsLine() async {
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    writeButtonWhoseHxAlsoAsks()
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(askingButtonLine): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      #"Hx confirming("Delete job 12?"): this Hx already asks "Sure?": give the question once, and leave confirm: out of the Hx"#
    ), "stderr: \(stderr)")
}

@Test func aConsoleFormWhoseHxAlsoAsksTrapsOnTheFormsLine() async {
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    writeFormHxThatAlsoAsks()
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(askingFormLine): "), "stderr: \(stderr)")
  #expect(stderr.contains("this Hx already asks \"Sure?\""), "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfItsSizeTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "size", value: "x")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"size\": data-size is the button's own, set by size:;"),
    "stderr: \(stderr)")
}

@Test func aBackOfNoHrefTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleContent.Back(label: "Jobs", href: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("ConsoleContent.Back href is empty: give the URL it links to"),
    "stderr: \(stderr)")
}

@Test func aDialogIDWithASpaceTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleDialog(
      id: "con firm", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("ConsoleDialog id: ID \"con firm\": an id is one token"), "stderr: \(stderr)")
}

@Test func aFieldOfAnEmptyIDTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleField(label: "Name", id: "", control: .input())
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("ConsoleField id: ID \"\": an id is one token"), "stderr: \(stderr)")
}

@Test func aConsolePageOfNoLangTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsolePage(lang: "", content: ConsoleContent(title: "Jobs"))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("ConsolePage lang: LanguageTag \"\": a language tag is BCP 47's"),
    "stderr: \(stderr)")
}

@Test func aSidebarOfNoHomeTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    writeSidebar(home: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("ConsoleSidebar home is empty"), "stderr: \(stderr)")
}

@Test func aSidebarOfTwoItemsOfOneHrefTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      otherSections: [
        ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "All Jobs", href: "/jobs"))
      ], ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("ConsoleSidebar items 1 and 2 have one href: give each its own page"),
    "stderr: \(stderr)")
}

@Test func aSidebarItemOfNoHrefTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleSidebar.Item(label: "Jobs", href: "", icon: Lucide.bell())
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("ConsoleSidebar.Item href is empty"), "stderr: \(stderr)")
}

@Test func tabsOfTwoTabsOfOneHrefTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleTabs(
      ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Overview", href: "/"),
      otherTabs: [
        ConsoleTabs.Tab(label: "Issues", href: "/issues"),
        ConsoleTabs.Tab(label: "Home", href: "/"),
      ])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("ConsoleTabs tabs 1 and 3 have one href"), "stderr: \(stderr)")
}

@Test func aTabOfNoHrefTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleTabs.Tab(label: "Overview", href: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(stderr.contains("ConsoleTabs.Tab href is empty"), "stderr: \(stderr)")
}

@Test func aNumberFieldGivenAPatternTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleField(
      label: "Count", id: "n", control: .input(type: .number, pattern: "[0-9]+"))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains("ConsoleField pattern: a number input ignores pattern (HTML's input element)"),
    "stderr: \(stderr)")
}

@Test func aCustomCommandWithoutDashesTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton(label: "Run", action: .command(.custom("run"), for: "job"))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      #"ConsoleButton .custom("run"): a custom command starts with "--" (HTML's button element): write .custom("--run")"#
    ), "stderr: \(stderr)")
}

@Test func aFieldOfAnEmptyErrorTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleField(label: "Name", error: "", id: "name", control: .input())
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleField error: Words "" are empty or whitespace"#), "stderr: \(stderr)")
}

@Test func aCommandForAnEmptyTargetTrapsNamingCommandFor() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton(label: "Close", action: .command(.close, for: ""))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleButton .command(for:): ID "": an id is one token"#),
    "stderr: \(stderr)")
}

@Test func aConfirmOfAnEmptyActionTrapsNamingAction() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleConfirm(question: "Delete job 12?", action: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleConfirm action: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfTheConfirmDialogsDetailTrapsNamingConfirm() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "confirm-detail", value: "Gone for good.")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"confirm-detail\": data-confirm-detail is the button's own, set by confirm:;"
    ), "stderr: \(stderr)")
}

@Test func aButtonsScriptDataOfTheConfirmDialogsColorTrapsNamingConfirm() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleButton.ScriptData(name: "confirm-color", value: "error")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleButton.ScriptData name \"confirm-color\": data-confirm-color is the button's own, set by confirm:;"
    ), "stderr: \(stderr)")
}

@Test func aScriptTitledDialogOfAnEmptyIDTrapsNamingScriptTitledID() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleDialog(scriptTitledID: "", action: ConsoleButton(label: "OK", action: .submit()))
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleDialog scriptTitledID: ID "": an id is one token"#),
    "stderr: \(stderr)")
}

@Test func aTablesBodyOfAnEmptyIDTrapsNamingItsID() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleTableBody(id: "")
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleTableBody id: ID "": an id is one token"#), "stderr: \(stderr)")
}

@Test func aTablesBodyGivenAKitClassTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleTableBody(class: ["cui-console-table"])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      "ConsoleTableBody class \"cui-console-table\": the class is the kit's, written by its parts"
    ), "stderr: \(stderr)")
}

@Test func aConsoleFormOfAKitClassTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleForm(
      hx: Hx(request: .post("/jobs/12/delete")),
      confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"),
      class: [ConsoleTypeStyle.body.class, "cui-console-card"], children: [])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(
      #"ConsoleForm class "cui-console-card": the class is the kit's, written by its parts"#),
    "stderr: \(stderr)")
}

@Test func aConsoleSectionOfAnEmptyTitleTraps() async {
  let line = #line + 1
  let result = await #expect(processExitsWith: .failure, observing: [\.standardErrorContent]) {
    _ = ConsoleSection(title: "", children: [])
  }
  let stderr = standardError(of: result)
  #expect(stderr.contains("\(#fileID):\(line): "), "stderr: \(stderr)")
  #expect(
    stderr.contains(#"ConsoleSection title: Words "" are empty or whitespace"#),
    "stderr: \(stderr)")
}
