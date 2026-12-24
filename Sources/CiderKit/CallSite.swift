package import TypedHTML

package struct CallSite: Sendable {
  package let fileID: StaticString
  package let line: UInt

  package init(fileID: StaticString, line: UInt) {
    self.fileID = fileID
    self.line = line
  }

  /// Decision 131: a kit's rule refused (decision 108) is a `KitRefusal` the part writes in its content, at the site's
  /// line: it writes nothing, and `check()` and `render().refusals` return it.
  package func refuse(_ message: String, into refused: inout [KitRefusal]) {
    refused.append(KitRefusal(message, fileID: fileID, line: line))
  }

  /// Decision 131: nil where the URL is blank, so the part writes no link to the page it is on, which a browser makes
  /// of `" "` as of `""`; another is named for its parameter (decision 94).
  package func linkTarget(
    _ url: URLValue, named parameter: StaticString, refusing refused: inout [KitRefusal]
  ) -> URLValue? {
    guard url.isBlank else { return url.named(parameter, at: self) }
    refuse("\(parameter) is blank: give the URL it links to", into: &refused)
    return nil
  }

  /// Decision 96: a name the part writes is refused even where it does not write it this time, as its stylesheet would
  /// draw it; the refusal names its setter (decision 115). Nil where refused, so the part's own attribute stands alone.
  package func scriptData(
    name: StaticString, value: String, typeName: String, owner: String, setters: [String: String],
    refusing refused: inout [KitRefusal]
  ) -> DataAttribute? {
    let text = name.description
    if let setter = setters[text] {
      refuse(
        "\(typeName) name \"\(text)\": data-\(text) is \(owner)'s own, set by \(setter); give the page's script a name of its own",
        into: &refused)
      return nil
    }
    return DataAttribute(name: name, value: value, fileID: fileID, line: line)
  }
}

// Decision 94: a value a page gives a part carries the part's parameter and the site's line to the element taking it,
// where TypedHTML refuses it.

extension Words {
  /// Whether TypedHTML refuses the text as empty or whitespace, asked by the failable init, which is nil for such a
  /// text: `Words.isBlank` is not public in TypedHTML 0.18.0, and `KitRefusal(refusing:)`, which is, refuses words that
  /// hold blank ones too. TypedHTML's next version makes `Words.isBlank` public, which then takes this one's place
  /// (decision 92). A blank text holds no character that rendering escapes.
  package var isBlank: Bool { Words(render().html) == nil }

  package func named(_ parameter: StaticString, at site: CallSite) -> Words {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}

extension ID {
  package func named(_ parameter: StaticString, at site: CallSite) -> ID {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}

extension FormName {
  package func named(_ parameter: StaticString, at site: CallSite) -> FormName {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}

extension LanguageTag {
  package func named(_ parameter: StaticString, at site: CallSite) -> LanguageTag {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}

extension URLValue {
  package func named(_ parameter: StaticString, at site: CallSite) -> URLValue {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}

extension Class {
  package func named(_ parameter: StaticString, at site: CallSite) -> Class {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}
