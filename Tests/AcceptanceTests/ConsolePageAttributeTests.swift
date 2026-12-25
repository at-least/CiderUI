import CiderConsole
import Testing
import TypedHTML

struct ConsoleClassCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let node: any Flow
  let want: String
}

private let pageClass: [Class] = ["page-class"]

@Test(arguments: [
  ConsoleClassCase(
    testDescription: "a link button",
    node: ConsoleButton(label: "Open", action: .link("/open"), class: pageClass),
    want: #"class="cui-console-button page-class""#),
  ConsoleClassCase(
    testDescription: "a checkbox",
    node: ConsoleCheckbox(label: "Mute", name: "mute", class: pageClass),
    want: #"class="cui-console-checkbox-input page-class""#),
  ConsoleClassCase(
    testDescription: "a code",
    node: P(children: [ConsoleCode(class: pageClass, children: ["k"])]),
    want: #"class="cui-console-code page-class""#),
  ConsoleClassCase(
    testDescription: "a link",
    node: P(children: [ConsoleLink(href: "/x", class: pageClass, children: ["x"])]),
    want: #"class="cui-console-link page-class""#),
  ConsoleClassCase(
    testDescription: "a dialog",
    node: ConsoleDialog(
      id: "d", title: "T", action: ConsoleButton(label: "OK", action: .submit()), class: pageClass),
    want: #"class="cui-console-dialog page-class""#),
  ConsoleClassCase(
    testDescription: "a field",
    node: ConsoleField(label: "Name", id: "name", control: .input(), class: pageClass),
    want: #"class="cui-console-field-input page-class""#),
  ConsoleClassCase(
    testDescription: "a message", node: ConsoleMessage(content: .blocks([]), class: pageClass),
    want: #"<div class="cui-console-message page-class" role="status"></div>"#),
  ConsoleClassCase(
    testDescription: "a table's body",
    node: ConsoleTable(
      column: ConsoleTableColumn(label: "Job") { $0 }, rows: [String](),
      body: ConsoleTableBody(id: "jobs", class: pageClass)),
    want: #"<tbody id="jobs" class="page-class"></tbody>"#),
])
func thePagesClassFollowsTheConsoleKits(_ part: ConsoleClassCase) {
  let got = part.node.render().html
  #expect(got.contains(part.want), "got: \(got)")
}

@Test func aScriptedConsoleButtonKeepsThePagesIDARIAHtmxAndScriptData() {
  let button = ConsoleButton(
    label: "Save", action: .button(), variant: .filled, id: "confirm", aria: ARIA(expanded: false),
    hx: Hx(request: .post("/save")),
    scriptData: [ConsoleButton.ScriptData(name: "row", value: "12")])
  #expect(
    button.render().html
      == #"<button type="button" id="confirm" class="cui-console-button" aria-expanded="false" hx-post="/save" data-variant="filled" data-row="12">Save</button>"#
  )
}

/// Decision 125.
@Test func aConfirmingButtonAndFormCarryTheQuestionAndTheDialogsData() {
  let ask = ConsoleConfirm(
    question: "Delete job 12?", action: "Delete", detail: "Its runs go too.", destructive: true)
  let button = ConsoleButton(
    label: "Delete", action: .button(), destructive: true,
    hx: Hx(request: .post("/jobs/12/delete")), confirm: ask,
    scriptData: [ConsoleButton.ScriptData(name: "row", value: "12")])
  #expect(
    button.render().html
      == #"<button type="button" class="cui-console-button" hx-post="/jobs/12/delete" hx-confirm="Delete job 12?" data-color="error" data-confirm-action="Delete" data-confirm-detail="Its runs go too." data-confirm-color="error" data-row="12">Delete</button>"#,
    "got: \(button.render().html)")
  let form = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete")), confirm: ask, id: "delete-12",
    children: [ConsoleButton(label: "Delete", action: .submit())])
  #expect(
    form.render().html
      == #"<form id="delete-12" hx-post="/jobs/12/delete" hx-confirm="Delete job 12?" data-confirm-action="Delete" data-confirm-detail="Its runs go too." data-confirm-color="error"><button type="submit" class="cui-console-button">Delete</button></form>"#,
    "got: \(form.render().html)")
}

/// A row's button that asks for one job and not another is one call.
@Test func aButtonGivenNoConfirmAsksNothing() {
  let asks: ConsoleConfirm? = nil
  let button = ConsoleButton(
    label: "Run", action: .button(), hx: Hx(request: .post("/jobs/12/run")), confirm: asks)
  let plain = ConsoleButton(label: "Run", action: .button(), hx: Hx(request: .post("/jobs/12/run")))
  #expect(button.render().html == plain.render().html, "got: \(button.render().html)")
}

@Test func aConsoleFormWritesThePagesClass() {
  let form = ConsoleForm(
    hx: Hx(request: .post("/jobs/12/delete")),
    confirm: ConsoleConfirm(question: "Delete job 12?", action: "Delete"), class: ["danger-zone"],
    children: [])
  #expect(
    form.render().html.hasPrefix(#"<form class="danger-zone" "#), "got: \(form.render().html)")
}

@Test func aConsoleSubmitButtonWritesItsValue() {
  let dialog = ConsoleDialog(
    id: "confirm", title: "Delete job 12?",
    action: ConsoleButton(label: "Cancel", action: .submit(value: "cancel")),
    otherActions: [
      ConsoleButton(
        label: "Delete", action: .submit(value: "ok"), variant: .filled, id: "confirm-ok")
    ])
  #expect(
    dialog.render().html.contains(
      #"<button type="submit" value="cancel" class="cui-console-button">Cancel</button><button type="submit" value="ok" id="confirm-ok" class="cui-console-button" data-variant="filled">Delete</button>"#
    ), "got: \(dialog.render().html)")
}

@Test func aConsoleFieldOfAnErrorWiresItsLine() {
  let field = ConsoleField(
    label: "Invoice", error: "Too short.", id: "invoice", control: .input())
  #expect(
    field.render().html.contains(#"aria-describedby="invoice-error" aria-invalid="true""#),
    "got: \(field.render().html)")
}

@Test func aConsoleFieldWritesTheControlItsChoiceNames() {
  let email = ConsoleField(
    label: "Email", id: "email", control: .input(type: .email, autocomplete: .field(.email)))
  let note = ConsoleField(
    label: "Note", id: "note", control: .textarea(text: "Hi", rows: 2), required: true)
  #expect(
    email.render().html.contains(
      #"<input autocomplete="email" name="email" type="email" id="email" class="cui-console-field-input">"#
    ),
    "got: \(email.render().html)")
  #expect(
    note.render().html.contains(
      #"<textarea name="note" required rows="2" id="note" class="cui-console-field-input">Hi</textarea>"#
    ),
    "got: \(note.render().html)")
}

@Test func aConsoleDialogNamesItsTitleAndBody() {
  let dialog = ConsoleDialog(
    id: "ignore", title: "Ignore 3 issues?", children: [P(children: ["They come back."])],
    action: ConsoleButton(label: "OK", action: .submit()))
  #expect(
    dialog.render().html.contains(
      #"<dialog id="ignore" class="cui-console-dialog" aria-describedby="ignore-body" aria-labelledby="ignore-title">"#
    ),
    "got: \(dialog.render().html)")
}

@Test func aCardOfATitleAloneHeadsIt() {
  let card = ConsoleCard(title: [ConsoleLink(href: "/orders/A1", children: ["A1"])])
  #expect(
    card.render().html
      == #"<div class="cui-console-card"><div class="cui-console-card-header"><p class="cui-console-card-title"><a href="/orders/A1" class="cui-console-link">A1</a></p></div></div>"#
  )
}

@Test func aConsolePartTakesTheTypeLadderAsThePagesClass() {
  let button = ConsoleButton(
    label: "Open", action: .link("/open"), class: [ConsoleTypeStyle.small.class])
  #expect(
    button.render().html.contains(#"class="cui-console-button cui-console-small""#),
    "got: \(button.render().html)")
}

/// Decision 109.
@Test func aConsoleButtonDrawsThePagesOwnSVGBeforeItsLabel() {
  let mark = SVG(
    viewBox: ViewBox(minX: 0, minY: 0, width: 18, height: 18),
    children: [Path(d: "M0 0h18v18H0z", fill: .color("#4285F4"))])
  let button = ConsoleButton(label: "Sign in", action: .button(), icon: mark, size: .large)
  #expect(
    button.render().html
      == ##"<button type="button" class="cui-console-button" data-size="lg"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"><path d="M0 0h18v18H0z" fill="#4285F4"/></svg>Sign in</button>"##
  )
}

@Test func aConsoleCodeWritesThePagesScriptData() {
  let code = ConsoleCode(
    id: "batch_preview",
    scriptData: [
      ConsoleCode.ScriptData(name: "date", value: "20261211"),
      ConsoleCode.ScriptData(name: "pending", value: "Choose a course"),
      // ConsoleCode writes no data-* of its own, so a button's `variant` is the page's here
      ConsoleCode.ScriptData(name: "variant", value: "x"),
    ], children: ["B20261211"])
  #expect(
    P(children: [code]).render().html
      == #"<p><code id="batch_preview" class="cui-console-code" data-date="20261211" data-pending="Choose a course" data-variant="x">B20261211</code></p>"#
  )
}

@Test func aConsoleFieldWritesANumbersBoundsAndAPattern() {
  let count = ConsoleField(
    label: "Count", id: "n", control: .number(1...1000, value: "100"))
  let floor = ConsoleField(label: "Value", id: "v", control: .number(1...))
  let ceiling = ConsoleField(label: "Left", id: "l", control: .number(...9))
  let unbounded = ConsoleField(label: "Any", id: "a", control: .number())
  let suffix = ConsoleField(
    label: "Suffix", id: "suffix", control: .input(pattern: "[A-Za-z0-9]{1,40}"))
  #expect(
    count.render().html.contains(#"<input max="1000" min="1" name="n" type="number" value="100""#))
  #expect(floor.render().html.contains(#"<input min="1" name="v" type="number""#))
  #expect(ceiling.render().html.contains(#"<input max="9" name="l" type="number""#))
  #expect(unbounded.render().html.contains(#"<input name="a" type="number" id="a""#))
  #expect(
    suffix.render().html.contains(#"<input name="suffix" pattern="[A-Za-z0-9]{1,40}" id="suffix""#))
}

/// Each form hands the three on by itself, whatever its bounds.
@Test(
  arguments: [
    (
      .number(
        1...1000, value: "100", placeholder: "Up to 1000", autocomplete: .field(.transactionAmount)
      ), #" max="1000" min="1""#
    ),
    (
      .number(
        1..., value: "100", placeholder: "Up to 1000", autocomplete: .field(.transactionAmount)),
      #" min="1""#
    ),
    (
      .number(
        ...9, value: "100", placeholder: "Up to 1000", autocomplete: .field(.transactionAmount)),
      #" max="9""#
    ),
    (
      .number(value: "100", placeholder: "Up to 1000", autocomplete: .field(.transactionAmount)), ""
    ),
  ] as [(ConsoleField.Control, String)])
func aNumberOfEachFormWritesItsValuePlaceholderAndAutocomplete(
  control: ConsoleField.Control, bounds: String
) {
  let got = ConsoleField(label: "Amount", id: "n", control: control).render().html
  #expect(
    got.contains(
      #"<input autocomplete="transaction-amount"\#(bounds) name="n" placeholder="Up to 1000" type="number" value="100" id="n""#
    ), "got: \(got)")
}

@Test func aConsoleFieldWritesAutofocusOnEachControl() {
  let search = ConsoleField(
    label: "Serial", id: "serial", control: .input(type: .search), autofocus: true)
  let note = ConsoleField(label: "Note", id: "note", control: .textarea(), autofocus: true)
  let pick = ConsoleField(
    label: "Course", id: "course", control: .select(options: []), autofocus: true)
  for field in [search, note, pick] {
    #expect(field.render().html.contains(" autofocus"), "got: \(field.render().html)")
  }
}

@Test func aConsoleLinkWritesItsDownloadName() {
  let link = ConsoleLink(href: "/batches/B1", download: "B1.txt", children: ["Download"])
  #expect(
    P(children: [link]).render().html
      == #"<p><a href="/batches/B1" download="B1.txt" class="cui-console-link">Download</a></p>"#)
}

@Test func aPreservedConsoleMessageWritesHxPreserve() {
  let line = ConsoleMessage(content: .line([]), preservedID: "grant_result")
  let failed = ConsoleMessage(content: .line([]), isError: true, preservedID: "grant_result")
  let blocks = ConsoleMessage(content: .blocks([]), preservedID: "phone_result")
  #expect(
    line.render().html
      == #"<p id="grant_result" class="cui-console-message" role="status" hx-preserve="true"></p>"#)
  #expect(
    blocks.render().html
      == #"<div id="phone_result" class="cui-console-message" role="status" hx-preserve="true"></div>"#
  )
  #expect(
    failed.render().html
      == #"<p id="grant_result" class="cui-console-message" role="alert" hx-preserve="true" data-state="error"></p>"#
  )
  for message in [line, blocks, failed] { #expect(message.check() == []) }
}

/// Decision 86.
@Test func aConsoleFieldOfNoNameIsNamedItsID() {
  let field = ConsoleField(label: "Invoice", id: "invoice", control: .input())
  #expect(
    field.render().html.contains(
      #"<input name="invoice" id="invoice" class="cui-console-field-input">"#),
    "got: \(field.render().html)")
  let named = ConsoleField(
    label: "Plan", id: "plan", control: .select(options: []),
    name: "tier")
  #expect(
    named.render().html.contains(#"<select name="tier" id="plan""#), "got: \(named.render().html)")
}
