import CiderConsole
import CiderIcons
import Testing
import TypedHTML

@Test func aButtonOfEmptyWordsIsRefused() {
  let line = #line + 1
  let part = ConsoleButton(label: "", action: .button())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleButton label: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleButton label: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aContentOfNoTitleIsRefused() {
  let line = #line + 1
  let part = ConsoleContent(title: "")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent title: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent title: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarOfNoWordmarkIsRefused() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "", home: "/",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar wordmark: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar wordmark: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonGivenAKitClassIsRefused() {
  let line = #line + 1
  let part = ConsoleButton(label: "Save", action: .submit(), class: ["cui-console-button-icon"])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton class: the class is the kit's, written by its parts: give a class of the page's own, or ConsoleTypeStyle's",
        value: "cui-console-button-icon"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton class: the class is the kit's, written by its parts: give a class of the page's own, or ConsoleTypeStyle's",
        value: "cui-console-button-icon"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheButtonsOwnNameIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "variant", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"variant\": data-variant is the button's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"variant\": data-variant is the button's own, set by variant:; give the page's script a name of its own"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfItsColorIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "color", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"color\": data-color is the button's own, set by destructive:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"color\": data-color is the button's own, set by destructive:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-action", value: "Delete"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-action\": data-confirm-action is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-action\": data-confirm-action is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTablesBodyOutOfBandWithNoIDIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: ConsoleTableBody(hx: Hx(swapOOB: .replace)))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "Tbody's hx gives swapOOB: .replace with no id")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "Tbody's hx gives swapOOB: .replace with no id")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aDialogOfAnEmptyTitleIsRefusedNamingTheScriptsSpelling() {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "d", title: "", action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleDialog title is empty: the confirm dialog, whose title the kit's script writes, is ConsolePage(confirmDialog:)"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleDialog title is empty: the confirm dialog, whose title the kit's script writes, is ConsolePage(confirmDialog:)"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aDialogOfABlankTitleIsRefusedNamingItsParameter() {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "d", title: " ", action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog title: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog title: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmOfEmptyWordsIsRefusedNamingItsParameter() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "Delete job 12?", action: "Delete", detail: " "))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm detail: Words are empty or whitespace", value: " ")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm detail: Words are empty or whitespace", value: " ")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmOfAnEmptyQuestionIsRefusedOnItsLine() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "", action: "Delete"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm question: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm question: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfItsSizeIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "size", value: "x"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"size\": data-size is the button's own, set by size:;")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"size\": data-size is the button's own, set by size:;")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aBackOfNoHrefIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleContent.Back(label: "Jobs", href: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent.Back href is empty: give the URL it links to")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleContent.Back href is empty: give the URL it links to")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aDialogIDWithASpaceIsRefused() {
  let line = #line + 1
  let part = ConsoleDialog(
    id: "con firm", title: "Delete?", action: ConsoleButton(label: "OK", action: .submit()))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog id: ID: an id is one token", value: "con firm")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleDialog id: ID: an id is one token", value: "con firm")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aFieldOfAnEmptyIDIsRefused() {
  let line = #line + 1
  let part = ConsoleField(label: "Name", id: "", control: .input())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField id: ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField id: ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsolePageOfNoLangIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsolePage(lang: "", content: ConsoleContent(title: "Jobs")))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsolePage lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsolePage lang: LanguageTag: a language tag is BCP 47's", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarOfTwoItemsOfOneHrefIsRefused() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "Acme", home: "/",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    otherSections: [
      ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "All Jobs", href: "/jobs"))
    ], ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar items 1 and 2 have one href: give each its own page"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleSidebar items 1 and 2 have one href: give each its own page"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarItemOfNoHrefIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleSidebar.Item(label: "Jobs", href: "", icon: Lucide.bell()))
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar.Item href is empty") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar.Item href is empty") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func tabsOfTwoTabsOfOneHrefIsRefused() {
  let line = #line + 1
  let part = ConsoleTabs(
    ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Overview", href: "/"),
    otherTabs: [
      ConsoleTabs.Tab(label: "Issues", href: "/issues"),
      ConsoleTabs.Tab(label: "Home", href: "/"),
    ])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTabs tabs 1 and 3 have one href")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTabs tabs 1 and 3 have one href")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTabOfNoHrefIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleTabs.Tab(label: "Overview", href: ""))
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleTabs.Tab href is empty") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleTabs.Tab href is empty") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aCustomCommandWithoutDashesIsRefused() {
  let line = #line + 1
  let part = ConsoleButton(label: "Run", action: .command(.custom("run"), for: "job"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ButtonCommand.custom: a custom command begins with", value: "run")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ButtonCommand.custom: a custom command begins with", value: "run")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aFieldOfAnEmptyErrorIsRefused() {
  let line = #line + 1
  let part = ConsoleField(label: "Name", error: "", id: "name", control: .input())
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField error: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleField error: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aCommandForAnEmptyTargetIsRefusedNamingCommandFor() {
  let line = #line + 1
  let part = ConsoleButton(label: "Close", action: .command(.close, for: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleButton .command(for:): ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleButton .command(for:): ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmOfAnEmptyActionIsRefusedNamingAction() {
  let line = #line + 1
  let part = owner(of: ConsoleConfirm(question: "Delete job 12?", action: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm action: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleConfirm action: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsDetailIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-detail", value: "Gone for good."))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-detail\": data-confirm-detail is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-detail\": data-confirm-detail is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aButtonsScriptDataOfTheConfirmDialogsColorIsRefusedNamingConfirm() {
  let line = #line + 1
  let part = owner(of: ConsoleButton.ScriptData(name: "confirm-color", value: "error"))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-color\": data-confirm-color is the button's own, set by confirm:;"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleButton.ScriptData name \"confirm-color\": data-confirm-color is the button's own, set by confirm:;"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmDialogOfABlankCancelIsRefusedNamingItsParameter() {
  let line = #line + 1
  let dialog = ConsoleConfirmDialog(cancel: " ")
  let page = ConsolePage(
    lang: "en", content: ConsoleContent(title: "Jobs"), confirmDialog: dialog
  ).document
  let held = "ConsoleConfirmDialog cancel: Words are empty or whitespace"
  let got = written(page)
  #expect(got.checked.contains { $0.isAt(#fileID, line, rule: held, value: " ") }, "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: held, value: " ") }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTablesBodyOfAnEmptyIDIsRefusedNamingItsID() {
  let line = #line + 1
  let part = owner(of: ConsoleTableBody(id: ""))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTablesBodyGivenAKitClassIsRefused() {
  let line = #line + 1
  let part = owner(of: ConsoleTableBody(class: ["cui-console-table"]))
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleTableBody class: the class is the kit's, written by its parts",
        value: "cui-console-table"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleTableBody class: the class is the kit's, written by its parts",
        value: "cui-console-table"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsoleFormOfAKitClassIsRefused() {
  let line = #line + 1
  let part = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete")),
    confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"),
    class: [ConsoleTypeStyle.body.class, "cui-console-card"], children: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleForm class: the class is the kit's, written by its parts",
        value: "cui-console-card")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "ConsoleForm class: the class is the kit's, written by its parts",
        value: "cui-console-card")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsoleSectionOfAnEmptyTitleIsRefused() {
  let line = #line + 1
  let part = ConsoleSection(title: "", children: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "ConsoleSection title: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "ConsoleSection title: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aChartsEmptyPeakLabelIsRefusedOnTheChartsLine() {
  let line = #line + 1
  let part = ConsoleChart(
    ariaLabel: "Events", peakLabel: { _ in "" }, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
    bars: [ConsoleChart.Bar(title: "Mon: 1", value: 1)])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleChart peakLabel: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleChart peakLabel: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aCheckboxOfAnEmptyLabelIsRefusedNamingAriaLabel() {
  let line = #line + 1
  let part = ConsoleCheckbox(label: "", name: "issue", aria: ARIA(label: "Select SIGABRT"))
  let got = written(part)
  let rule =
    "ConsoleCheckbox label is empty: a box whose words stand elsewhere, as in a table's selecting column, is ConsoleCheckbox(ariaLabel:name:)"
  for refusals in [got.checked, got.rendered] {
    #expect(refusals.count == 1, "\(refusals)")
    #expect(refusals.first?.isAt(#fileID, line, rule: rule) == true, "\(refusals)")
  }
  #expect(got.html.contains(#"aria-label="Select SIGABRT""#), "got: \(got.html)")
}

@Test func aCheckboxOfBlankWordsIsRefusedNamingTheirParameter() {
  let line = #line + 1
  let label = ConsoleCheckbox(label: " ", name: "issue")
  let ariaLabel = ConsoleCheckbox(ariaLabel: "", name: "issue")
  for (part, line, parameter, value) in [
    (label, line, "label", " "), (ariaLabel, line + 1, "ariaLabel", ""),
  ] {
    let got = written(part)
    let rule = "ConsoleCheckbox \(parameter): Words are empty or whitespace"
    for refusals in [got.checked, got.rendered] {
      #expect(
        refusals.contains { $0.isAt(#fileID, line, rule: rule, value: value) }, "\(refusals)")
    }
    #expect(!got.html.isEmpty)
  }
}

struct BlankLineCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  /// The part of the words given, and the line it is written on.
  let part: @Sendable (Words?) -> (node: any Node, line: Int)
}

@Test(arguments: [
  BlankLineCase(testDescription: "ConsoleContent detail") {
    (ConsoleContent(title: "Jobs", detail: $0), #line)
  },
  BlankLineCase(testDescription: "ConsoleSection detail") {
    (ConsoleSection(title: "Jobs", detail: $0, children: []), #line)
  },
  BlankLineCase(testDescription: "ConsoleEmptyState detail") {
    (ConsoleEmptyState(size: .small, title: "No Jobs", detail: $0), #line)
  },
  BlankLineCase(testDescription: "ConsoleStatus detail") {
    (ConsoleStatus(label: "Up", detail: $0, color: .success), #line)
  },
  BlankLineCase(testDescription: "ConsoleTableCell detail") {
    (ConsoleTableCell(label: "Jobs", detail: $0), #line)
  },
  BlankLineCase(testDescription: "ConsoleBanner title") {
    (ConsoleBanner(color: .info, title: $0), #line)
  },
  BlankLineCase(testDescription: "ConsoleList.Row detail") {
    let (row, line) = (ConsoleList.Row(title: "Jobs", detail: $0), #line)
    return (ConsoleList(rows: [row]), line)
  },
  BlankLineCase(testDescription: "ConsoleSidebar.Section title") {
    let item = ConsoleSidebar.Item(label: "Jobs", href: "/jobs")
    let (section, line) = (ConsoleSidebar.Section(title: $0, item: item), #line)
    return (owner(of: section), line)
  },
  BlankLineCase(testDescription: "ConsoleChart empty") {
    (chart(empty: $0, value: 0), #line)
  },
  BlankLineCase(testDescription: "ConsoleChart empty") {
    // drawn by no element, as a bar stands above zero
    (chart(empty: $0, value: 3), #line)
  },
])
func aBlankLiteralOfAnOptionalLineIsRefusedOnceAtTheLineOfWhatTakesItAndDrawsNoLine(
  _ blank: BlankLineCase
) {
  let literals: [Words] = ["", " "]
  for (words, value) in zip(literals, ["", " "]) {
    let (node, line) = blank.part(words)
    let got = written(node)
    let rule = "\(blank.testDescription): Words are empty or whitespace"
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(refusals.first?.isAt(#fileID, line, rule: rule, value: value) == true, "\(refusals)")
    }
    #expect(got.html == written(blank.part(nil).node).html, "the words \(value.debugDescription)")
  }
}

@Test func aTableColumnOfNoLabelIsRefusedOnItsLine() {
  let job = ConsoleTableColumn<String>(label: "Job") { $0 }
  let line = #line + 1
  let empty = ConsoleTableColumn<String>(label: "") { $0 }
  let part = ConsoleTable(column: job, otherColumns: [empty], rows: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleTableColumn label: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line, rule: "ConsoleTableColumn label: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConfirmingButtonWhoseHxAlsoAsksIsRefusedOnTheButtonsLine() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  let line = #line + 1
  let part = ConsoleButton(
    label: "Delete", action: .button(),
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask)
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "Hx confirming: this Hx already asks a question: give the question once, and leave confirm: out of the Hx",
        value: "Delete job 12?"
      )
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(
        #fileID, line,
        rule:
          "Hx confirming: this Hx already asks a question: give the question once, and leave confirm: out of the Hx",
        value: "Delete job 12?"
      )
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aConsoleFormWhoseHxAlsoAsksIsRefusedOnTheFormsLine() {
  let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete")
  let line = #line + 1
  let part = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete"), confirm: "Sure?"), confirm: ask, children: [])
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "this Hx already asks a question", value: "Delete job 12?")
    },
    "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "this Hx already asks a question", value: "Delete job 12?")
    },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aSidebarOfNoHomeIsRefused() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "Acme", home: "",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
    ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let part = owner(of: sidebar)
  let got = written(part)
  #expect(
    got.checked.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar home is empty") },
    "\(got.checked)")
  #expect(
    got.rendered.contains { $0.isAt(#fileID, line, rule: "ConsoleSidebar home is empty") },
    "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

// A value of a part's (a link, a tab, script data, a confirm, a table's body) is refused on its own line, in the part
// that writes it.

private func owner(of data: ConsoleButton.ScriptData) -> ConsoleButton {
  ConsoleButton(label: "Run", action: .button(), scriptData: [data])
}

private func owner(of confirm: ConsoleConfirm) -> ConsoleButton {
  ConsoleButton(
    label: "Delete", action: .button(), hx: Hx(request: .post("/jobs/12/delete")), confirm: confirm)
}

private func owner(of back: ConsoleContent.Back) -> ConsoleContent {
  ConsoleContent(back: back, title: "Job 12")
}

private func owner(of sidebar: ConsoleSidebar) -> ConsoleContent {
  ConsoleContent(sidebar: sidebar, title: "Jobs")
}

private func owner(of item: ConsoleSidebar.Item) -> ConsoleContent {
  owner(
    of: ConsoleSidebar(
      wordmark: "Acme", home: "/", section: ConsoleSidebar.Section(item: item),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"))
}

private func owner(of section: ConsoleSidebar.Section) -> ConsoleContent {
  owner(
    of: ConsoleSidebar(
      wordmark: "Acme", home: "/", section: section, ariaLabel: "Console", skipLabel: "Skip",
      openAriaLabel: "Menu", closeAriaLabel: "Close"))
}

private func chart(empty: Words?, value: Int, line: UInt = #line) -> ConsoleChart {
  ConsoleChart(
    ariaLabel: "Events", empty: empty, axis: ConsoleChart.Axis(start: "Mon", end: "Sun"),
    bars: [ConsoleChart.Bar(title: "Mon", value: value)], line: line)
}

private func owner(of tab: ConsoleTabs.Tab) -> ConsoleTabs {
  ConsoleTabs(ariaLabel: "Job", tab: tab)
}

private func owner(of body: ConsoleTableBody) -> ConsoleTable<String> {
  ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"], body: body)
}

private func owner(of page: ConsolePage) -> Document {
  page.document
}

@Test func eachRefusalOfASidebarReachesItsPageOnce() {
  let line = #line + 1
  let sidebar = ConsoleSidebar(
    wordmark: "", home: "",
    section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "", href: "/jobs")),
    otherSections: [
      ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs"))
    ], ariaLabel: "", skipLabel: "", openAriaLabel: "", closeAriaLabel: "")
  let got = written(owner(of: ConsolePage(lang: "en", content: owner(of: sidebar))))
  let blank = "Words are empty or whitespace"
  let rules = [
    "ConsoleSidebar wordmark: \(blank)", "ConsoleSidebar home is empty",
    "ConsoleSidebar ariaLabel: \(blank)", "ConsoleSidebar skipLabel: \(blank)",
    "ConsoleSidebar openAriaLabel: \(blank)", "ConsoleSidebar closeAriaLabel: \(blank)",
    "ConsoleSidebar items 1 and 2 have one href",
  ]
  for rule in rules {
    for refusals in [got.checked, got.rendered] {
      let found = refusals.filter { $0.description.contains(rule) }
      #expect(found.map { Int($0.line) } == [line], "\(rule): \(refusals)")
    }
  }
}
