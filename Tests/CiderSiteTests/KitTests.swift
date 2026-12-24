import Foundation
import Repository
import Testing
import TypedHTML

@testable import CiderSite
@testable import examples

@Test func theTypeLadderIsTypeCSS() throws {
  let css = try repositoryFile("styles/type.css")
  let want = css.split(separator: "\n").compactMap { line -> String? in
    guard line.hasPrefix("@utility cui-") else { return nil }
    return String(line.dropFirst("@utility ".count).prefix { $0 != " " && $0 != "{" })
  }
  let got = TypeStyle.allCases.map { Span(class: [$0.class]).render().html }
  #expect(got == want.map { #"<span class="\#($0)"></span>"# })
}

@Test func eachKitClassIsOneCiderUIsStylesheetsDefine() throws {
  var css = try repositoryFile("styles/base.css") + repositoryFile("styles/site.css")
  for sheet in partStylesheets(among: try files(under: "components/site", suffix: ".css")) {
    css += try repositoryFile(sheet)
  }
  let classes = (Kit.classes + Scheme.allCases.map(\.class)).map { Span(class: [$0]).render().html }
  let missing = classes.map {
    String($0.dropFirst(#"<span class=""#.count).dropLast(#""></span>"#.count))
  }
  .filter { name in
    css.range(of: "\\.\(name)(?![a-z0-9-])", options: .regularExpression) == nil
  }
  #expect(missing == [])
}

/// `components/<set>/<part>/<part>.css`, the one sheet of a part that is built (`browser/harness/built.ts`): a rule in any
/// other reaches no page.
private func partStylesheets(among paths: [String]) -> [String] {
  paths.filter { path in
    let names = path.split(separator: "/")
    return names.count == 4 && names[3] == names[2] + ".css"
  }
}

@Test func aPartsStylesheetIsTheOneNamedAsItsFolder() {
  let folder = "components/site/ribbon"
  let ribbon = "\(folder)/ribbon.css"
  let unbuilt = ["\(folder)/old.css", "\(folder).css", "\(folder)/examples/examples.css"]
  #expect(partStylesheets(among: unbuilt + [ribbon]) == [ribbon])
}

/// Each case of a part's data-* enum is written by an example, which the browser test reads against its rule.
@Test func eachCaseOfAPartsDataEnumIsInAnExample() throws {
  let written = try dataValuesTheExamplesWrite()
  let cases =
    PillButton.Variant.allCases.map { ("PillButton.Variant.\($0)", "data-variant", $0.value) }
    + PillButton.Size.allCases.map { ("PillButton.Size.\($0)", "data-size", $0.value) }
  let unshown = cases.filter { !written.contains("\(Kit.pillButton.name) \($0.1)=\($0.2)") }.map {
    "\($0.0): \(Kit.pillButton.name) \($0.1)=\"\($0.2)\""
  }
  #expect(
    unshown == [],
    "a case no example writes, whose rule no browser test reads: add an example of it in Sources/examples, then swift run examples"
  )
}
