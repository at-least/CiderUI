public import TypedHTML

// Decision 107: the refusals `swift run generate` cannot read from a part's init.

// The Go kit's names (go-last), which an agent may remember.

@available(*, unavailable, renamed: "PillButton")
public typealias Btn = PillButton

@available(*, unavailable, renamed: "TextField")
public typealias Field = TextField

@available(*, unavailable, renamed: "GlobalNav.Link")
public typealias GlobalNavLink = GlobalNav.Link

@available(*, unavailable, renamed: "Accordion.Item")
public typealias AccordionItem = Accordion.Item

@available(*, unavailable, renamed: "DescriptionList.Item")
public typealias DlItem = DescriptionList.Item

// The Go kit's `site.Dl`, `site.Footer` and `site.Link`, whose names are TypedHTML's elements here.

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

extension TextField.Kind {
  @available(*, unavailable, message: "a text input is the default: leave type out")
  public static var text: Self { .email }

  @available(
    *, unavailable,
    message: "TextField draws apple.com's text, email and tel fields, and has no password field"
  )
  public static var password: Self { .email }
}

extension TextField.Validity {
  @available(
    *, unavailable,
    message:
      "error takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? \"what shows when it is blank\""
  )
  public static func error(_ text: String) -> Self {
    fatalError("unavailable")
  }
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
