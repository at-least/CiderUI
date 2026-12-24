import TypedHTML

/// Decision 131: what a part returns of its refusals and the page it still writes, for a test to judge.
struct Written {
  let checked: [Refusal]
  let rendered: [Refusal]
  let html: String
}

func written(_ node: some Node) -> Written {
  let rendered = node.render()
  return Written(checked: node.check(), rendered: rendered.refusals, html: rendered.html)
}

/// Each links to the page itself, as a browser takes spaces and control characters off an address's ends.
let blankAddresses: [URLValue] = ["", " ", "\n", "\t", "\u{1}"]

/// Each names nothing: TypedHTML's rule on `Words` takes whitespace and what a browser draws nothing of (decision 94).
let blankWords: [Words] = ["", " ", "\u{200B}"]

extension Refusal {
  /// TypedHTML decision 61: the rule is read in `description`, what a server logs, and the value it refused apart,
  /// nil where it names none.
  func isAt(_ fileID: String, _ line: Int, rule: String, value: String? = nil) -> Bool {
    self.fileID == fileID && Int(self.line) == line && description.contains(rule)
      && self.value == value
  }
}
