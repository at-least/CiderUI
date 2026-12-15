import Repository
import Testing

@testable import generate

@Test(arguments: autocompletes.map(\.module))
func theAutocompleteTokensAreWhatTheGeneratorWritesNow(module: String) throws {
  let autocomplete = try #require(autocompletes.first { $0.module == module })
  let got = try repositoryFile(autocomplete.generatedPath)
  // a Bool, so a failure prints the fix and not both files
  let isFresh = got == autocomplete.source
  #expect(isFresh, "\(autocomplete.generatedPath) is stale: run swift run generate")
}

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
