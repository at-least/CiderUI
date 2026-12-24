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

  /// Decision 114: TypedHTML refuses an `Autocomplete` under the name of its `Input`, which the page did not write, and what
  /// that says to write is an `Input`'s. The part's input keeps it, written as given (decision 131), and its refusal; this
  /// one, beside it, names the part's parameter and says how the part spells the fix. An input of that type alone is asked,
  /// as the part's own may be refused for more.
  package func refuse(
    _ autocomplete: Autocomplete?, on type: InputType?, named parameter: StaticString,
    spelling: StaticString, into refused: inout [KitRefusal]
  ) {
    guard !Input(autocomplete: autocomplete, type: type).render().refusals.isEmpty else { return }
    refuse(
      "\(parameter) is refused, as the refusal of its Input's at this line says why: \(spelling)",
      into: &refused)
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
