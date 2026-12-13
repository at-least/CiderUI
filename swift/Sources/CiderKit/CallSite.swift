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

  /// TypedHTML decision 61: a rule refusing a value a page's data may give (a class), which the refusal holds apart
  /// from its words, as a server logs its description.
  package func refuse(
    _ subject: String, value: String, rule: String, into refused: inout [KitRefusal]
  ) {
    refused.append(KitRefusal(subject, value: value, rule: rule, fileID: fileID, line: line))
  }

  /// Decision 131: nil where the URL is empty, so the part writes no link to the page it is on.
  package func linkTarget(
    _ url: URLValue, named parameter: StaticString, refusing refused: inout [KitRefusal]
  ) -> URLValue? {
    guard url == "" else { return url }
    refuse("\(parameter) is empty: give the URL it links to", into: &refused)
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

  /// Decision 80: the page's classes, each named for TypedHTML's refusal, without the kit's, which are refused.
  package func pageClasses(
    _ classes: [Class], named parameter: StaticString, isKits: (Class) -> Bool,
    vocabulary: StaticString,
    refusing refused: inout [KitRefusal]
  ) -> [Class] {
    classes.compactMap { name in
      guard isKits(name) else { return name.named(parameter, at: self) }
      refuse(
        parameter.description, value: name.name,
        rule:
          "the class is the kit's, written by its parts: give a class of the page's own, or \(vocabulary)'s",
        into: &refused)
      return nil
    }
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

extension Class {
  package func named(_ parameter: StaticString, at site: CallSite) -> Class {
    named(parameter.description, fileID: site.fileID, line: site.line)
  }
}
