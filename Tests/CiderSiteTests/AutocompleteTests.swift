import Repository
import Testing

@testable import generate

@Test(arguments: [
  ("on", "on"), ("current-password", "currentPassword"), ("address-line1", "addressLine1"),
  ("cc-exp-month", "ccExpMonth"),
])
func anAutofillTokensCaseIsItsWordsInCamelCase(token: String, caseName: String) {
  #expect(generate.caseName(token) == caseName)
}

@Test func eachCaseIsWrittenAsTheTokenItNames() {
  let source = AutocompleteEnum(module: "CiderSite", part: "TextField").source
  #expect(source.contains(#"case .currentPassword: "current-password""#))
}
