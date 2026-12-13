import CiderSite
import Testing
import TypedHTML

private func nav(_ link: GlobalNav.Link, otherLinks: [GlobalNav.Link] = []) -> String {
  GlobalNav(
    wordmark: "Cider", home: "/", link: link, otherLinks: otherLinks, ariaLabel: "Global",
    skipLabel: "Skip to Content", openAriaLabel: "Menu", closeAriaLabel: "Close"
  )
  .render().html
}

@Test func aPillWritesItsVariantAndSizeAsTheStylesheetNamesThem() {
  let secondary = PillButton(label: "Buy", action: .button(), variant: .secondary).render().html
  let neutral = PillButton(label: "Buy", action: .button(), variant: .secondaryNeutral).render()
    .html
  let large = PillButton(label: "Buy", action: .link("/buy"), size: .large).render().html
  #expect(secondary.contains(#"data-variant="secondary">"#), "got: \(secondary)")
  #expect(neutral.contains(#"data-variant="secondary-neutral">"#), "got: \(neutral)")
  #expect(large == #"<a href="/buy" class="cui-btn" data-size="lg">Buy</a>"#, "got: \(large)")
}

@Test func aDisabledPillIsADisabledButton() {
  let pill = PillButton(label: "Buy", action: .submit(disabled: true)).render().html
  #expect(pill == #"<button disabled type="submit" class="cui-btn">Buy</button>"#, "got: \(pill)")
}

@Test func aGlobalNavWiresItsMenuPopoverAndSkipLink() {
  let got = nav(GlobalNav.Link(label: "Store", action: .link("/store")))
  #expect(
    got.hasPrefix(##"<a href="#main" class="cui-btn cui-skip">Skip to Content</a>"##),
    "got: \(got)")
  #expect(got.contains(#"<nav class="cui-globalnav" aria-label="Global">"#), "got: \(got)")
  #expect(
    got.contains(#"<ul id="cui-globalnav-menu" class="cui-globalnav-list" popover="auto">"#),
    "got: \(got)")
  #expect(
    got.contains(
      #"<button popovertarget="cui-globalnav-menu" popovertargetaction="hide" class="cui-globalnav-close" autofocus aria-label="Close">"#
    ), "got: \(got)")
  #expect(
    got.contains(
      #"class="cui-globalnav-close" autofocus aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">"#
    ),
    "got: \(got)")
  #expect(
    got.contains(
      #"<button popovertarget="cui-globalnav-menu" class="cui-globalnav-open" aria-label="Menu">"#),
    "got: \(got)")
  #expect(
    got.contains(#"<a href="/store" class="cui-globalnav-link">Store</a>"#), "got: \(got)")
}

@Test func aGlobalNavPostLinkSubmitsAHiddenFormOfItsOwn() {
  let got = nav(
    GlobalNav.Link(label: "Store", action: .link("/store")),
    otherLinks: [GlobalNav.Link(label: "Sign Out", action: .post("/sign-out"))])
  #expect(
    got.contains(
      #"<button form="cui-globalnav-post-2" type="submit" class="cui-globalnav-link">Sign Out</button>"#
    ), "got: \(got)")
  #expect(
    got.contains(
      #"<form action="/sign-out" method="post" id="cui-globalnav-post-2" hidden></form>"#),
    "got: \(got)")
}

@Test func aGlobalNavOfAnEmptySkipLabelIsRefused() {
  let line = #line + 1
  let part = GlobalNav(
    wordmark: "Cider", home: "/", link: GlobalNav.Link(label: "Store", action: .link("/store")),
    ariaLabel: "Global", skipLabel: "", openAriaLabel: "Menu", closeAriaLabel: "Close")
  let got = written(part)
  #expect(
    got.checked.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav skipLabel: Words are empty or whitespace", value: "")
    }, "\(got.checked)")
  #expect(
    got.rendered.contains {
      $0.isAt(#fileID, line, rule: "GlobalNav skipLabel: Words are empty or whitespace", value: "")
    }, "\(got.rendered)")
  #expect(!got.html.isEmpty)
}

@Test func aTextFieldWiresItsPrefixAndHelpByID() {
  let got = TextField(
    id: "amount", type: .tel, label: "Amount", help: "In dollars.", prefix: "$", disabled: true
  )
  .render().html
  #expect(
    got
      == #"<div class="cui-field"><input disabled name="amount" placeholder=" " type="tel" id="amount" class="cui-field-input" aria-describedby="amount-prefix amount-help"><label for="amount" class="cui-field-label">Amount</label><span id="amount-prefix" class="cui-field-prefix">$</span></div><p id="amount-help" class="cui-field-help">In dollars.</p>"#,
    "got: \(got)")
}

@Test func aTextFieldsErrorLineDrawsTheAlertGlyphBeforeItsWords() {
  let got = TextField(id: "email", label: "Email", validity: .error("Wrong.")).render().html
  #expect(
    got.contains(#"<p id="email-error" class="cui-field-error"><svg"#)
      && got.contains(#"aria-hidden="true""#) && got.hasSuffix("</svg>Wrong.</p>"),
    "got: \(got)")
}

@Test func anOptionGroupChecksTheOptionOfItsValueAndLabelsEachRadio() {
  let got = OptionGroup(
    name: "storage", value: "512",
    options: [
      OptionGroup.Option(value: "256", title: "256GB"),
      OptionGroup.Option(value: "512", title: "512GB", detail: "Most chosen"),
    ], disabled: true, required: true
  )
  .render().html
  #expect(
    got
      == #"<div class="cui-option"><input disabled name="storage" required type="radio" value="256" id="storage-0" class="cui-option-input"><label for="storage-0" class="cui-option-label"><span class="cui-option-title">256GB</span></label></div><div class="cui-option"><input checked disabled name="storage" required type="radio" value="512" id="storage-1" class="cui-option-input"><label for="storage-1" class="cui-option-label"><span class="cui-option-title">512GB<span class="cui-option-detail">Most chosen</span></span></label></div>"#,
    "got: \(got)")
}

@Test func anAccordionItemIsADetailsOfItsTitleGlyphAndAnswer() {
  let got = Accordion(items: [Accordion.Item(title: "Q", children: [P(children: ["A"])])]).render()
    .html
  #expect(
    got.hasPrefix(
      #"<details class="cui-accordion-item"><summary class="cui-accordion-title">Q<svg"#),
    "got: \(got)")
  #expect(
    got.hasSuffix(#"</svg></summary><div class="cui-accordion-answer"><p>A</p></div></details>"#),
    "got: \(got)")
}

@Test func aFooterWritesItsCopyrightAsALink() {
  let got = GlobalFooter(copyright: "Example Inc.", href: "/legal").render().html
  #expect(
    got
      == #"<footer class="cui-footer"><div class="cui-footer-content"><div class="cui-footer-legal"><p class="cui-footer-copyright"><a href="/legal">Example Inc.</a></p></div></div></footer>"#,
    "got: \(got)")
}

@Test func anErrorMessageIsAnAlertTheStylesheetDrawsRed() {
  let got = Message(content: .line(["Failed."]), isError: true).render().html
  #expect(
    got == #"<p class="cui-message" role="alert" data-state="error">Failed.</p>"#, "got: \(got)")
}

@Test func aRibbonAndProseWriteTheirClasses() {
  #expect(
    Ribbon(children: ["New"]).render().html
      == #"<div class="cui-ribbon"><div class="cui-ribbon-content"><p>New</p></div></div>"#)
  #expect(Prose(children: []).render().html == #"<div class="cui-prose"></div>"#)
}

@Test func theDarkSchemeIsThePagesClassOnAnyPart() {
  let got = DescriptionList(items: [], class: [Scheme.dark.class, Scheme.light.class]).render().html
  #expect(got == #"<dl class="cui-dl cui-dark cui-light"></dl>"#, "got: \(got)")
}
