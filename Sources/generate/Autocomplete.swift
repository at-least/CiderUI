/// Decision 114: an input's `autocomplete` is one of HTML's autofill field names, or `on` or `off` (the HTML standard,
/// form-control-infrastructure.html, "Autofill": the field names' table in its order, then the expectation mantle's
/// two keywords; read 2026-12-11). Each set's text field takes its own enum of them (decision 77: a set names no other
/// set's type), each generated from this one list.
let autofillTokens = [
  "on", "off",
  "name", "honorific-prefix", "given-name", "additional-name", "family-name", "honorific-suffix",
  "nickname", "organization-title", "username", "new-password", "current-password",
  "one-time-code", "organization", "street-address", "address-line1", "address-line2",
  "address-line3", "address-level4", "address-level3", "address-level2", "address-level1",
  "country", "country-name", "postal-code", "cc-name", "cc-given-name", "cc-additional-name",
  "cc-family-name", "cc-number", "cc-exp", "cc-exp-month", "cc-exp-year", "cc-csc", "cc-type",
  "transaction-currency", "transaction-amount", "language", "bday", "bday-day", "bday-month",
  "bday-year", "sex", "url", "photo", "tel", "tel-country-code", "tel-national", "tel-area-code",
  "tel-local", "tel-local-prefix", "tel-local-suffix", "tel-extension", "email", "impp",
]

struct AutocompleteEnum: Sendable {
  let module: String
  let part: String

  var generatedPath: String { "Sources/\(module)/Autocomplete.generated.swift" }

  var source: String {
    let cases = autofillTokens.map { "    case \(caseName($0))" }
    let values = autofillTokens.map { token in
      let name = caseName(token)
      return "      case .\(name): "
        + (["on", "off"].contains(token) ? ".\(name)" : ".field(.\(name))")
    }
    return """
      \(generatedHeader(from: "Sources/generate/Autocomplete.swift"))

      import TypedHTML

      extension \(part) {
        public enum Autocomplete: Sendable {
      \(cases.joined(separator: "\n"))

          var value: TypedHTML.Autocomplete {
            switch self {
      \(values.joined(separator: "\n"))
            }
          }
        }
      }

      """
  }
}

func caseName(_ token: String) -> String {
  token.split(separator: "-").enumerated().map { place, word in
    place == 0 ? String(word) : word.prefix(1).uppercased() + word.dropFirst()
  }.joined()
}

let autocompletes = [
  AutocompleteEnum(module: "CiderSite", part: "TextField"),
  AutocompleteEnum(module: "CiderConsole", part: "ConsoleField"),
]
