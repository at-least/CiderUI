import TypedHTML

package struct CallSite: Sendable {
  package let fileID: StaticString
  package let line: UInt

  package init(fileID: StaticString, line: UInt) {
    self.fileID = fileID
    self.line = line
  }

  /// Decision 131: `fatalError`, as an optimized build's `precondition` prints no message.
  package func require(_ condition: Bool, _ message: @autoclosure () -> String) {
    if !condition {
      fatalError(message(), file: fileID, line: line)
    }
  }

  package func requireURL(_ url: URLValue, named parameter: String) {
    require(url != "", "\(parameter) is empty: give the URL it links to")
  }

  /// Decision 94: checked before the part builds its element, so the trap names the label a caller writes.
  package func check(_ words: Words?, named parameter: String) {
    words?.check(named: parameter, fileID: fileID, line: line)
  }

  package func check(_ id: ID?, named parameter: String) {
    id?.check(named: parameter, fileID: fileID, line: line)
  }

  package func check(_ name: FormName?, named parameter: String) {
    name?.check(named: parameter, fileID: fileID, line: line)
  }

  package func check(_ tag: LanguageTag, named parameter: String) {
    tag.check(named: parameter, fileID: fileID, line: line)
  }

  /// Decision 96: a name the part writes is refused even where it does not write it this time, as its stylesheet would
  /// draw it; the refusal names its setter (decision 115).
  package func scriptData(
    name: StaticString, value: String, typeName: String, owner: String, setters: [String: String]
  ) -> DataAttribute {
    let text = name.description
    let setter = setters[text]
    require(
      setter == nil,
      "\(typeName) name \"\(text)\": data-\(text) is \(owner)'s own, set by \(setter ?? ""); give the page's script a name of its own"
    )
    return DataAttribute(name: name, value: value, fileID: fileID, line: line)
  }

  /// Decision 80.
  package func requirePageClasses(
    _ classes: [Class], named parameter: String, isKits: (Class) -> Bool, vocabulary: String
  ) {
    for name in classes {
      name.check(named: parameter, fileID: fileID, line: line)
      require(
        !isKits(name),
        "\(parameter) \"\(name.name)\": the class is the kit's, written by its parts: give a class of the page's own, or \(vocabulary)'s"
      )
    }
  }
}
