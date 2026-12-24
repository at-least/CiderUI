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

/// Decision 116: what the Zola theme alone writes is drawn by the theme's own sheet.
@Test func theSiteSheetsClassesAreTheClassesTheSiteWrites() throws {
  let css = try repositoryFile("dist/site.css")
  let drawn = Set(css.matches(of: /\.(cui-[a-z0-9-]+)/).map { String($0.output.1) })
  let written = Set(
    (Kit.classes + TypeStyle.allCases.map(\.class) + Scheme.allCases.map(\.class)).map(\.name))
  #expect(
    drawn.subtracting(written).sorted() == [],
    "dist/site.css draws classes no site part writes: take each out of the site sheet's sources (base.css, theme.css, type.css, site.css, components/site/), or put what the Zola theme alone writes in zola/css/"
  )
  #expect(
    written.subtracting(drawn).sorted() == [],
    "CiderSite writes classes dist/site.css does not draw: write each one's rule in its part's components/site/<name>/<name>.css, then npm run dist, or stop writing it"
  )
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
