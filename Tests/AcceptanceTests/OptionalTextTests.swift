import CiderConsole
import CiderSite
import Testing
import TypedHTML

// Decision 107: the refusal of a `String?` or a `Substring?` given to a part names a fix, and each stands here in a call,
// to the letter, so it is compiled where the refusals of the same call stand beside it.
// `eachFixOfAnOptionalTextIsCompiledInACall` (CiderSiteTests) reads this file for each fix that a refusal names: a fix is
// written behind its parameter's label, on one line.

private func field(error: Words? = nil, name: FormName? = nil) -> ConsoleField {
  ConsoleField(label: "Title", error: error, id: "title", control: .input(), name: name)
}

private func parts(of text: String?) -> [any Flow] {
  [
    ConsoleField(
      label: "Title", error: text.flatMap { Words($0) }, id: "title", control: .input()),
    ConsoleField(label: "Title", id: "title", control: .input(), name: text.map { "\($0)" }),
    ConsoleButton(label: "Save", action: .submit(), id: text.map { "\($0)" }),
    GlobalFooter(copyright: "Copyright", href: text.map { URLValue($0) }),
    TextField(
      id: "email", label: "Email",
      autocomplete: text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }),
  ]
}

private func parts(of text: Substring?) -> [any Flow] {
  [
    ConsoleField(
      label: "Title", error: text.map { String($0) }.flatMap { Words($0) }, id: "title",
      control: .input()),
    ConsoleField(
      label: "Title", id: "title", control: .input(),
      name: text.map { String($0) }.map { "\($0)" }),
    ConsoleButton(
      label: "Save", action: .submit(), id: text.map { String($0) }.map { "\($0)" }),
    GlobalFooter(copyright: "Copyright", href: text.map { String($0) }.map { URLValue($0) }),
  ]
}

private let withTheText: [any Flow] = [
  field(error: "email"), field(name: "email"),
  ConsoleButton(label: "Save", action: .submit(), id: "email"),
  GlobalFooter(copyright: "Copyright", href: "email"),
  TextField(id: "email", label: "Email", autocomplete: .field(.email)),
]

private let withNone: [any Flow] = [
  field(), field(), ConsoleButton(label: "Save", action: .submit()),
  GlobalFooter(copyright: "Copyright", href: nil), TextField(id: "email", label: "Email"),
]

private func html(_ parts: [any Flow]) -> [String] { parts.map { $0.render().html } }

@Test func anOptionalTextGivenAsItsRefusalSaysIsWrittenAsTheLiteralOfItAndNilAsNone() {
  #expect(html(parts(of: "email" as String?)) == html(withTheText))
  #expect(html(parts(of: nil as String?)) == html(withNone))
  #expect(html(parts(of: "email" as Substring?)) == html(Array(withTheText.dropLast())))
  #expect(html(parts(of: nil as Substring?)) == html(Array(withNone.dropLast())))
  #expect(zip(html(withTheText), html(withNone)).allSatisfy { $0 != $1 })
}
