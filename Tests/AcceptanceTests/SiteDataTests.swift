import CiderSite
import Testing
import TypedHTML

struct DataCase: Sendable, CustomTestStringConvertible {
  let testDescription: String
  let node: any Flow
  let want: String
}

private func storage(value: String?, options: [OptionGroup.Option]) -> OptionGroup {
  OptionGroup(name: "storage", value: value, options: options)
}

@Test(arguments: [
  DataCase(
    testDescription: "a dl of no items", node: DescriptionList(items: [], id: "facts"),
    want: #"<dl id="facts" class="cui-description-list"></dl>"#),
  DataCase(
    testDescription: "a dl item of no term",
    node: DescriptionList(items: [DescriptionList.Item(term: "", details: ["v"])]),
    want: #"<dl class="cui-description-list"><div><dt></dt><dd>v</dd></div></dl>"#),
  DataCase(testDescription: "an accordion of no items", node: Accordion(items: []), want: ""),
  DataCase(
    testDescription: "an option group of no options", node: storage(value: nil, options: []),
    want: ""),
  DataCase(
    testDescription: "an option of no value",
    node: storage(value: "", options: [OptionGroup.Option(value: "", title: "Any")]),
    want:
      #"<input checked name="storage" type="radio" value="" id="storage-0" class="cui-option-group-input">"#
  ),
  DataCase(
    testDescription: "a value no option has, checking none",
    node: storage(value: "1TB", options: [OptionGroup.Option(value: "256", title: "256GB")]),
    want:
      #"<input name="storage" type="radio" value="256" id="storage-0" class="cui-option-group-input">"#
  ),
  DataCase(
    testDescription: "two options of one value, the first checked",
    node: storage(
      value: "256",
      options: [
        OptionGroup.Option(value: "256", title: "256GB"),
        OptionGroup.Option(value: "256", title: "256 GB"),
      ]),
    want:
      #"<input checked name="storage" type="radio" value="256" id="storage-0" class="cui-option-group-input"><label for="storage-0" class="cui-option-group-label"><span class="cui-option-group-title">256GB</span></label></div><div class="cui-option-group"><input name="storage" type="radio" value="256" id="storage-1" class="cui-option-group-input">"#
  ),
  DataCase(
    testDescription: "an empty message, for a script to fill", node: Message(content: .line([])),
    want: #"<p class="cui-message" role="status"></p>"#),
])
func dataRendersWhateverItIs(_ data: DataCase) {
  let got = data.node.render().html
  if data.want.isEmpty {
    #expect(got == "")
  } else {
    #expect(got.contains(data.want), "got: \(got)")
  }
}

/// é in one scalar and in two are one text to Swift, and two values to a browser, which sends the bytes it was given.
@Test(arguments: [("e\u{301}", 1), ("\u{e9}", 0)])
func anOptionIsCheckedByTheBytesOfItsValue(value: String, checked: Int) {
  let got = storage(
    value: value,
    options: [
      OptionGroup.Option(value: "\u{e9}", title: "One scalar"),
      OptionGroup.Option(value: "e\u{301}", title: "Two scalars"),
    ]
  )
  .render().html
  let inputs = got.split(separator: "<input").dropFirst().map { $0.hasPrefix(" checked") }
  #expect(inputs == [checked == 0, checked == 1], "got: \(got)")
}

@Test func anInvalidTextFieldWritesNoErrorLine() {
  let got = TextField(id: "email", type: .email, label: "Email", validity: .invalid).render().html
  #expect(
    got
      == #"<div class="cui-text-field"><input name="email" placeholder=" " type="email" id="email" class="cui-text-field-input" aria-invalid="true"><label for="email" class="cui-text-field-label">Email</label></div>"#,
    "got: \(got)")
}
