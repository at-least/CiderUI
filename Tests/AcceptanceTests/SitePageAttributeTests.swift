import CiderSite
import Foundation
import Testing
import TypedHTML

struct ClassCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let node: any Flow
  let want: String
}

private let pageClass: [Class] = ["page-class"]

@Test(arguments: [
  ClassCase(
    testDescription: "a link pill",
    node: PillButton(label: "Buy", action: .link("/buy"), class: pageClass),
    want: #"class="cui-pill-button page-class""#),
  ClassCase(
    testDescription: "a full-width button pill",
    node: PillButton(label: "Buy", action: .button(), fullWidth: true, class: pageClass),
    want: #"class="cui-pill-button cui-pill-button-full-width page-class""#),
  ClassCase(
    testDescription: "a field",
    node: TextField(id: "x", label: "X", class: pageClass),
    want: #"class="cui-text-field-input page-class""#),
  ClassCase(
    testDescription: "an option group",
    node: OptionGroup(
      name: "x", value: nil, options: [OptionGroup.Option(value: "1", title: "One")],
      class: pageClass),
    want: #"class="cui-option-group-input page-class""#),
  ClassCase(
    testDescription: "a link",
    node: P(children: [TextLink(href: "/x", class: pageClass, children: ["x"])]),
    want: #"class="cui-text-link page-class""#),
  ClassCase(
    testDescription: "a message", node: Message(content: .blocks([]), class: pageClass),
    want: #"<div class="cui-message page-class" role="status"></div>"#),
  ClassCase(
    testDescription: "a dl", node: DescriptionList(items: [], class: pageClass),
    want: #"class="cui-description-list page-class""#),
])
func thePagesClassFollowsTheKits(_ part: ClassCase) {
  let got = part.node.render().html
  #expect(got.contains(part.want), "got: \(got)")
}

@Test func aPillKeepsThePagesIDARIAAndHtmx() {
  let pill = PillButton(
    label: "Save", action: .submit(), id: "save", aria: ARIA(expanded: false),
    hx: Hx(request: .post("/save")))
  #expect(
    pill.render().html
      == #"<button type="submit" id="save" class="cui-pill-button" aria-expanded="false" hx-post="/save">Save</button>"#
  )
}

@Test func aFieldKeepsThePagesInputAttributes() {
  let field = TextField(
    id: "zip", label: "ZIP Code", value: "10001", required: true,
    pattern: "[0-9]{5}",
    inputmode: .numeric, hx: Hx(request: .get("/zip")))
  #expect(
    field.render().html.contains(
      #"<input name="zip" pattern="[0-9]{5}" placeholder=" " required value="10001" id="zip" class="cui-text-field-input" inputmode="numeric" hx-get="/zip">"#
    ), "got: \(field.render().html)")
}

@Test func aFieldKeepsThePagesSpellingAttributes() {
  let field = TextField(
    id: "sn", label: "Serial Number", autocomplete: .off, required: true,
    spellcheck: false, autocapitalize: .off, autocorrect: false)
  #expect(
    field.render().html.contains(
      #"<input autocomplete="off" name="sn" placeholder=" " required id="sn" class="cui-text-field-input" autocapitalize="off" autocorrect="off" spellcheck="false">"#
    ), "got: \(field.render().html)")
}

@Test func aTextFieldWiresItsLines() {
  let field = TextField(
    id: "invoice", label: "Invoice", validity: .error("Too short."),
    help: "On the receipt.")
  #expect(
    field.render().html.contains(
      #"aria-describedby="invoice-help invoice-error" aria-invalid="true""#),
    "got: \(field.render().html)")
}

@Test func aPartTakesTheTypeLadderAndASchemeAsThePagesClass() {
  let pill = PillButton(
    label: "Buy", action: .link("/buy"), class: [Scheme.dark.class, TypeStyle.caption.class])
  #expect(
    pill.render().html.contains(#"class="cui-pill-button cui-dark cui-caption""#),
    "got: \(pill.render().html)")
}

/// Decision 109.
@Test func aPillDrawsThePagesOwnSVGBeforeItsLabel() {
  let mark = SVG(
    viewBox: ViewBox(minX: 0, minY: 0, width: 18, height: 18),
    children: [Path(d: "M0 0h18v18H0z", fill: .color("#4285F4"))])
  let pill = PillButton(label: "Sign in", action: .button(), icon: mark)
  #expect(
    pill.render().html
      == ##"<button type="button" class="cui-pill-button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"><path d="M0 0h18v18H0z" fill="#4285F4"/></svg>Sign in</button>"##
  )
}

@Test func aPillWritesThePagesScriptDataAfterItsOwn() {
  let pill = PillButton(
    label: "Copy link", action: .button(), variant: .secondaryNeutral,
    aria: ARIA(live: .polite),
    scriptData: [PillButton.ScriptData(name: "copy", value: "https://example.com/redeem#L1")])
  #expect(
    pill.render().html
      == #"<button type="button" class="cui-pill-button" aria-live="polite" data-variant="secondary-neutral" data-copy="https://example.com/redeem#L1">Copy link</button>"#
  )
}

@Test func anOptionGroupWritesItsHtmxOnEachRadio() {
  let group = OptionGroup(
    name: "invoice_type", value: "personal",
    options: [
      OptionGroup.Option(value: "personal", title: "Personal"),
      OptionGroup.Option(value: "company", title: "Company"),
    ],
    hx: Hx(
      request: .post("/invoice"), target: .id("invoice"), swap: HxSwap(.outerHTML),
      trigger: [HxTrigger(.change)]))
  let got = group.render().html
  let htmx = ##"hx-post="/invoice" hx-target="#invoice" hx-swap="outerHTML" hx-trigger="change""##
  #expect(got.components(separatedBy: htmx).count == 3, "got: \(got)")
}

/// Decision 110: htmx keeps each radio by the id that the group gives it, so `preserve:` is right on a group.
@Test func anOptionGroupThatHtmxKeepsKeepsEachRadioByItsID() {
  let group = OptionGroup(
    name: "account", value: nil,
    options: [
      OptionGroup.Option(value: "personal", title: "Personal"),
      OptionGroup.Option(value: "company", title: "Company"),
    ], hx: Hx(preserve: true))
  let got = written(group)
  #expect(got.checked + got.rendered == [])
  for id in ["account-0", "account-1"] {
    #expect(
      got.html.contains(
        #"id="\#(id)" class="cui-option-group-input" hx-preserve="true">"#), "got: \(got.html)")
  }
}

@Test func aFieldsAutocompleteIsWrittenAsAnInputs() {
  let field = TextField(id: "password", label: "Password", autocomplete: .field(.currentPassword))
  #expect(
    field.render().html.contains(#"autocomplete="current-password""#), "got: \(field.render().html)"
  )
}
