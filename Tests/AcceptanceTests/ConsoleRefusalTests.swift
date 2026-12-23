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

/// Decision 124: at a line of the page's where it gave the table no `body:` too, and in the swap alone.
@Test func aTablesSwapOfABodyWithNoIDIsRefusedNamingTheTablesParameter() {
  let line = #line + 2
  let tables = [
    ConsoleTable(column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"]),
    ConsoleTable(
      column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"],
      body: ConsoleTableBody(class: ["mt-4"], hx: Hx(request: .get("/jobs"))), line: UInt(line)),
  ]
  for table in tables {
    let whole = written(table)
    #expect(whole.checked + whole.rendered == [])
    let got = written(table.bodySwap)
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(
        refusals.contains {
          $0.isAt(
            #fileID, line,
            rule:
              "ConsoleTable bodySwap: the table's body has no id, by which htmx finds the body to swap: give the table body: ConsoleTableBody(id:), of one id in the page and in the reply"
          )
        }, "\(refusals)")
    }
    #expect(got.html == "")
  }
}

/// Decision 124: a value TypedHTML refuses, a class of the kit's and a swap the page gave already.
@Test func whatATablesBodyIsRefusedForItsSwapIsRefusedForToo() {
  let line = #line + 1
  let body = ConsoleTableBody(
    id: "two words", class: ["cui-console-table"], hx: Hx(swapOOB: .replace))
  let got = written(owner(of: body).bodySwap)
  let table = written(owner(of: body))
  let kits = "ConsoleTableBody class: the class is the kit's, written by its parts"
  for refusals in [got.checked, got.rendered] {
    #expect(
      refusals.contains {
        $0.isAt(
          #fileID, line, rule: "ConsoleTableBody id: ID: an id is one token", value: "two words")
      }, "\(refusals)")
    #expect(
      refusals.contains { $0.isAt(#fileID, line, rule: kits, value: "cui-console-table") },
      "\(refusals)")
    #expect(
      refusals.contains {
        $0.isAt(
          #fileID, line, rule: "Hx swappingOOB: this Hx already gives a swap out of band")
      }, "\(refusals)")
    #expect(refusals.count == 3, "\(refusals)")
  }
  #expect(table.rendered.count == 2, "\(table.rendered)")
  #expect(!got.html.isEmpty)
}

/// Decision 124: of no id htmx finds no body to swap; of an empty one it asks for the selector `#`, which throws, and the
/// reply's other words are lost with the body.
@Test(arguments: [nil, ""] as [String?])
func aTablesSwapOfNoIDOrAnEmptyOneWritesNoBodyAndTellsWhatTheBodyIsRefusedForOnce(slug: String?) {
  let bodyLine = #line + 1
  let body = ConsoleTableBody(
    id: slug.map { "\($0)" }, class: ["cui-console-table", "\u{20}"], hx: Hx(swapOOB: .replace))
  let tableLine = #line + 1
  let table = ConsoleTable(
    column: ConsoleTableColumn(label: "Job") { $0 }, rows: ["backup"], body: body)
  let got = written(table.bodySwap)
  let told = [
    slug == nil
      ? (tableLine, "ConsoleTable bodySwap: the table's body has no id")
      : (bodyLine, "ConsoleTableBody id: ID: an id is one token"),
    (bodyLine, "ConsoleTableBody class: the class is the kit's, written by its parts"),
    (bodyLine, "ConsoleTableBody class: Class"),
    (bodyLine, "Hx swappingOOB: this Hx already gives a swap out of band"),
  ]
  for refusals in [got.checked, got.rendered] {
    for (line, rule) in told {
      #expect(
        refusals.filter {
          $0.fileID == #fileID && Int($0.line) == line && $0.description.contains(rule)
        }.count == 1, "\(rule): \(refusals)")
    }
    #expect(refusals.count == told.count, "\(refusals)")
  }
  #expect(got.html == "")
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

/// The refusal that names the fix is read first, and is the one a server logs.
@Test func aCheckboxOfAnEmptyLabelAndNoNameIsRefusedNamingAriaLabelFirst() {
  let line = #line + 1
  let part = ConsoleCheckbox(label: "", name: "issue")
  let got = written(part)
  let rule = "ConsoleCheckbox label is empty: a box whose words stand elsewhere"
  #expect(got.checked.first?.isAt(#fileID, line, rule: rule) == true, "\(got.checked)")
  #expect(
    got.checked.dropFirst().map(\.rule).allSatisfy {
      $0.contains("<input> with no accessible name")
    }, "\(got.checked)")
  #expect(got.rendered.count == 1, "\(got.rendered)")
  #expect(got.rendered.first?.isAt(#fileID, line, rule: rule) == true, "\(got.rendered)")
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

/// Decision 131: the compiler refuses either in a list of flow, but in a target of the Swift 5 language mode an
/// unavailable conformance is a warning alone, so the page is written. A cast stands for such a target's call.
@Test func aSidebarOrAConfirmDialogPlacedInAListOfFlowWritesItsRefusalAlone() throws {
  let (sidebar, sidebarLine): (any Sendable, Int) = (
    ConsoleSidebar(
      wordmark: "Acme", home: "/",
      section: ConsoleSidebar.Section(item: ConsoleSidebar.Item(label: "Jobs", href: "/jobs")),
      ariaLabel: "Console", skipLabel: "Skip", openAriaLabel: "Menu", closeAriaLabel: "Close"),
    #line - 4
  )
  let (dialog, dialogLine): (any Sendable, Int) = (ConsoleConfirmDialog(cancel: "Cancel"), #line)
  for (part, line, rule) in [
    (
      sidebar, sidebarLine,
      "a sidebar is no flow a page places: give it to ConsoleContent(sidebar:), which writes it with the button that opens it below 1024px"
    ),
    (
      dialog, dialogLine,
      "a confirm dialog is no flow a page places: give it to ConsolePage(confirmDialog:), which writes it with the script that opens it"
    ),
  ] {
    let got = written(Div(children: [try #require(part as? any Flow)]))
    for refusals in [got.checked, got.rendered] {
      #expect(refusals.count == 1, "\(refusals)")
      #expect(refusals.first?.isAt(#fileID, line, rule: rule) == true, "\(refusals)")
    }
    #expect(got.html == "<div></div>")
  }
}

struct OptionalLineCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  /// The start tag of the line's element, or nil where no element takes the words this time.
  let tag: String?
  /// The part of the words given, and the line it is written on.
  let part: @Sendable (Words?) -> (node: any Node, line: Int)

  /// What is wrong with the part given `words`: each refusal but the one wanted, and the text its line does not hold.
  func faults(of words: Words, text: String, rule: String) -> [String] {
    let (node, line) = part(words)
    let got = written(node)
    var faults: [String] = []
    for refusals in [got.checked, got.rendered] {
      let isTheOne =
        refusals.count == 1
        && refusals[0].isAt(#fileID, line, rule: "\(testDescription): \(rule)", value: text)
      if !isTheOne {
        faults.append("refused \(refusals), not once on line \(line)")
      }
    }
    let isWritten =
      if let tag { got.html.contains("\(tag)\(text)</") } else {
        got.html == written(part(nil).node).html
      }
    if !isWritten {
      faults.append("wrote \(got.html)")
    }
    return faults
  }
}

private let optionalLines = [
  OptionalLineCase(
    testDescription: "ConsoleContent detail", tag: #"<p class="cui-console-header-detail">"#
  ) {
    (ConsoleContent(title: "Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleSection detail", tag: #"<p class="cui-console-header-detail">"#
  ) {
    (ConsoleSection(title: "Jobs", detail: $0, children: []), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleEmptyState detail",
    tag: #"<p class="cui-console-empty-state-detail">"#
  ) {
    (ConsoleEmptyState(size: .small, title: "No Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleStatus detail", tag: #"<span class="cui-console-status-detail">"#
  ) {
    (ConsoleStatus(label: "Up", detail: $0, color: .success), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleTableCell detail", tag: #"<span class="cui-console-table-detail">"#
  ) {
    (ConsoleTableCell(label: "Jobs", detail: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleBanner title", tag: #"<p class="cui-console-banner-title">"#
  ) {
    (ConsoleBanner(color: .error, title: $0), #line)
  },
  OptionalLineCase(
    testDescription: "ConsoleList.Row detail", tag: #"<span class="cui-console-list-detail">"#
  ) {
    let (row, line) = (ConsoleList.Row(title: "Jobs", detail: $0), #line)
    return (ConsoleList(rows: [row]), line)
  },
  OptionalLineCase(
    testDescription: "ConsoleSidebar.Section title",
    tag: #"<p class="cui-console-sidebar-menu-title">"#
  ) {
    let item = ConsoleSidebar.Item(label: "Jobs", href: "/jobs")
    let (section, line) = (ConsoleSidebar.Section(title: $0, item: item), #line)
    return (owner(of: section), line)
  },
  OptionalLineCase(
    testDescription: "ConsoleChart empty", tag: #"<p class="cui-console-chart-empty">"#
  ) {
    (chart(empty: $0, value: 0), #line)
  },
  OptionalLineCase(testDescription: "ConsoleChart empty", tag: nil) {
    // a bar stands above zero
    (chart(empty: $0, value: 3), #line)
  },
]

@Test(arguments: optionalLines)
func anOptionalLineThatInterpolatesBlankWordsKeepsItsOtherWordsAndIsRefusedOnce(
  _ line: OptionalLineCase
) {
  let reason = " "
  let faults = line.faults(
    of: "Upload failed: \(Words(reason) ?? "")", text: "Upload failed: ",
    rule: "Words hold Words that are empty or whitespace")
  #expect(faults == [])
}

@Test(arguments: optionalLines)
func aBlankLiteralOfAnOptionalLineIsRefusedOnceAtTheLineOfWhatTakesItAndWritesItsEmptyElement(
  _ line: OptionalLineCase
) {
  let rule = "Words are empty or whitespace"
  #expect(line.faults(of: "", text: "", rule: rule) == [])
  #expect(line.faults(of: " ", text: " ", rule: rule) == [])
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
