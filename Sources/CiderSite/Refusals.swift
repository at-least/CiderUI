public import TypedHTML

// Decision 107: the refusals `swift run generate` cannot read from a part's init.

/// What a call may give in the place of `Words`, which the twins of a call that gives several texts take (decision 107):
/// a page names it nowhere. `Phrasing` would not do, as TypedHTML has a `Substring`'s conformance to it unavailable, which
/// the compiler matches all the same and then refuses beside the twin.
public protocol TextInPlaceOfWords {}
extension String: TextInPlaceOfWords {}
extension Substring: TextInPlaceOfWords {}
extension Words: TextInPlaceOfWords {}

// A page that writes TypedHTML's `Dl`, `Footer` or `Link` where it means the kit's part is told the part.

extension Dl {
  @available(*, unavailable, message: "the kit's description list is DescriptionList(items:)")
  public init(items: [DescriptionList.Item]) {
    fatalError("unavailable")
  }
}

extension Footer {
  @available(*, unavailable, message: "the kit's footer is GlobalFooter(copyright:href:)")
  public init(copyright: Words, href: URLValue?) {
    fatalError("unavailable")
  }
}

extension Link {
  @available(
    *, unavailable,
    message: "Link is the head's <link>: a link in text is TextLink(href:children:)"
  )
  public init(href: URLValue, children: [any Phrasing]) {
    fatalError("unavailable")
  }
}

@available(*, unavailable, message: "an Action is .link(\"/path\"), .button() or .submit()")
extension PillButton.Action: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension PillButton.Action {
  @available(
    *, unavailable,
    message:
      "link takes a URLValue, not a String: write .link(URLValue(text)) for a URL made at run time"
  )
  public static func link(_ href: String) -> Self {
    fatalError("unavailable")
  }
}

extension PillButton.Variant {
  @available(*, unavailable, message: "the primary pill is the default: leave variant out")
  public static var primary: Self { .secondary }

  @available(
    *, unavailable,
    message:
      "filled is the console's ConsoleButton: a pill is the filled primary pill with variant left out, or .secondary or .secondaryNeutral"
  )
  public static var filled: Self { .secondary }
}

extension PillButton.Size {
  @available(*, unavailable, message: "the medium pill is the default: leave size out")
  public static var medium: Self { .large }
}

@available(
  *, unavailable,
  message: "an Action is .link(\"/path\"), or .post(\"/path\") for a change a GET must not make"
)
extension GlobalNav.Action: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension GlobalNav.Action {
  @available(
    *, unavailable,
    message:
      "link takes a URLValue, not a String: write .link(URLValue(text)) for a URL made at run time"
  )
  public static func link(_ href: String) -> Self {
    fatalError("unavailable")
  }

  @available(
    *, unavailable,
    message:
      "post takes a URLValue, not a String: write .post(URLValue(text)) for a URL made at run time"
  )
  public static func post(_ href: String) -> Self {
    fatalError("unavailable")
  }
}

@available(
  *, unavailable, message: "a TextField.Kind is .email or .tel; a text field leaves type out"
)
extension TextField.Kind: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension TextField {
  /// Decision 107: the field names stood in an enum of the part's own before decision 114. The name hides the library's in
  /// TextField itself, whose parameters are written `TypedHTML.Autocomplete`.
  @available(
    *, unavailable,
    message:
      "TextField.Autocomplete is TypedHTML's Autocomplete: write Autocomplete in its place, and each of its field names in .field, as .field(.email) for .email; .on and .off stay"
  )
  public typealias Autocomplete = TypedHTML.Autocomplete
}

extension TextField.Kind {
  @available(*, unavailable, message: "a text input is the default: leave type out")
  public static var text: Self { .email }

  @available(
    *, unavailable,
    message: "TextField draws apple.com's text, email and tel fields, and has no password field"
  )
  public static var password: Self { .email }
}

@available(*, unavailable, message: "an option is OptionGroup.Option(value:title:)")
extension OptionGroup.Option: ExpressibleByStringLiteral {
  public init(stringLiteral value: String) {
    fatalError("unavailable")
  }
}

extension OptionGroup.Option {
  @available(
    *, unavailable,
    message: "htmx is the group's: OptionGroup(hx:), which writes it on each radio"
  )
  public init(value: String, title: Words, detail: Words? = nil, hx: Hx) {
    fatalError("unavailable")
  }
}

extension Page {
  @available(*, unavailable, message: "a Page's markup is page.document.render().html")
  public func render() -> Rendered {
    fatalError("unavailable")
  }

  @available(*, unavailable, message: "a Page is checked as page.document.check()")
  public func check() -> [Refusal] {
    fatalError("unavailable")
  }
}

extension TypeStyle {
  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h1: Self { .headline }

  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h2: Self { .headline }

  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h3: Self { .headline }

  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h4: Self { .headline }

  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h5: Self { .headline }

  @available(
    *, unavailable,
    message:
      "TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle"
  )
  public static var h6: Self { .headline }
}

extension Message.Content {
  @available(
    *, unavailable,
    message: "a line takes phrasing content: flow content is .blocks([...]), written in a <div>"
  )
  public static func line(_ children: [any Flow]) -> Self {
    fatalError("unavailable")
  }
}
