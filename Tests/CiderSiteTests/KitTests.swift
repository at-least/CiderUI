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
  for part in try FileManager.default.contentsOfDirectory(
    atPath: repositoryRoot.appendingPathComponent("components/site").path)
  {
    let sheet = repositoryRoot.appendingPathComponent("components/site/\(part)/\(part).css")
    css += (try? String(contentsOf: sheet, encoding: .utf8)) ?? ""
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
