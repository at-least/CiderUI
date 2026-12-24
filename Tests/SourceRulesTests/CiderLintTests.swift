import Foundation
import Repository
import SourceRules
import Testing

@testable import CiderLintRules

@Test(
  arguments: [
    (
      "let c = \"cui-pill-button\"",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"p-4 hover:text-(--cui-c-text)\"",
      "1: \"hover:text-(--cui-c-text)\": reads ciderui's color variable directly: write hover:text-body"
    ),
    (
      "let c = \"border-(--cui-c-console-field-border)/50\"",
      "1: \"border-(--cui-c-console-field-border)/50\": reads ciderui's color variable directly: write border-border/50"
    ),
    (
      "let c = \"hover:text-[var(--cui-c-text)]\"",
      "1: \"hover:text-[var(--cui-c-text)]\": reads ciderui's color variable directly: write hover:text-body"
    ),
    (
      "let c = \"cui-headline\"",
      "1: \"cui-headline\": ciderui's class: write TypeStyle.headline.class"
    ),
    (
      "let c = \"cui-console-h1-plus-emph\"",
      "1: \"cui-console-h1-plus-emph\": ciderui's class: write ConsoleTypeStyle.h1PlusEmph.class"
    ),
    (
      "let c = \"cui-console-link-back\"",
      "1: \"cui-console-link-back\": ciderui's class or id, written by its parts alone: use ConsoleContent"
    ),
    (
      "let c = \"cui-console-header\"",
      "1: \"cui-console-header\": ciderui's class or id, written by its parts alone: use ConsoleContent or ConsoleSection"
    ),
    (
      "let id = \"cui-global-nav-post-\\(n)\"",
      "1: \"cui-global-nav-post-\": ciderui's class or id, written by its parts alone: use GlobalNav"
    ),
    (
      "let s = \"\"\"\n  <p class=\\\"x cui-zzz\\\">\n  \"\"\"",
      "2: \"cui-zzz\": no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or use a ciderui part"
    ),
    (
      "let c = \"\\(on ? \"cui-pill-button\" : \"\")\"",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"x\\tbg-(--cui-c-bg)\"",
      "1: \"bg-(--cui-c-bg)\": reads ciderui's color variable directly: write bg-page"
    ),
    (
      "let c = \"!text-(--cui-c-text)\"",
      "1: \"!text-(--cui-c-text)\": reads ciderui's color variable directly: write !text-body"
    ),
    (
      "let c = \"group-[.cui-pill-button]:underline\"",
      "1: \"group-[.cui-pill-button]:underline\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"x='cui-pill-button'\"",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"cui-linkx\"",
      "1: \"cui-linkx\": no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or use a ciderui part"
    ),
    (
      "let s = \"\"\"\n  \\(f(\n  1)) cui-zzz\n  \"\"\"",
      "3: \"cui-zzz\": no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or use a ciderui part"
    ),
    (
      "let s = \"color: var(--cui-c-text)\"",
      "1: \"var(--cui-c-text)\": a variable of ciderui's, which its stylesheets set: write a theme utility (theme.css's names, text-body, bg-alt), or write the part that draws it"
    ),
    (
      "let c = #\"a \\#(\"cui-pill-button\") b\"#",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = #\"x\\#tbg-(--cui-c-bg)\"#",
      "1: \"bg-(--cui-c-bg)\": reads ciderui's color variable directly: write bg-page"
    ),
    (
      "let c = #\"foo \\cui-pill-button\"#",
      "1: \"\\cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = #\"foo \\(cui-pill-button)\"#",
      "1: \"\\(cui-pill-button)\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"prefix \\(f(\"(\")) cui-pill-button\"",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = \"\\(f(\"))\", \"cui-pill-button\"))\"",
      "1: \"cui-pill-button\": ciderui's class or id, written by its parts alone: use PillButton"
    ),
    (
      "let c = Class(stringLiteral: \"cui-skip\")",
      "1: \"cui-skip\": ciderui's class or id, written by its parts alone: use GlobalNav"
    ),
    (
      "let c = \"cui-dark\"",
      "1: \"cui-dark\": ciderui's class: write Scheme.dark.class"
    ),
  ])
func ciderLintRefusesAPlantedLine(source: String, want: String) {
  #expect(siteFindings(source).map(\.description) == [want])
}

@Test(
  arguments: [
    "// cui-pill-button\nlet c = TypeStyle.headline.class",
    "/// writes `text-(--cui-c-text)`\nlet c = \"text-body\"",
    "let c = \"text-(--brand) bg-alt\"",
    "extension Class { static let card: Class = \"card\" }",
    "extension Name: ExpressibleByStringInterpolation { init(_ c: Class) {} }",
    "func f<T: ExpressibleByStringInterpolation>(_: Class, _: T) {}",
  ])
func ciderLintPassesACleanSource(source: String) {
  #expect(siteFindings(source).map(\.description) == [])
}

@Test(
  arguments: [
    (
      "let c: Class = \"cui-skip\"",
      "1: \"cui-skip\": ciderui's class or id, written by its parts alone: take it out of Shared and use GlobalNav in a target that depends on CiderSite or CiderConsole, as Shared does not (Site depends on Shared, directly or through another target)"
    ),
    (
      "\nlet c = [\"p-4\", \"cui-headline\"]",
      "2: \"cui-headline\": ciderui's class: take it out of Shared and write TypeStyle.headline.class in a target that depends on CiderSite or CiderConsole, as Shared does not (Site depends on Shared, directly or through another target)"
    ),
    (
      "let c = \"hover:text-(--cui-c-text)\"",
      "1: \"hover:text-(--cui-c-text)\": reads ciderui's color variable directly: write hover:text-body"
    ),
    (
      "let s = \"color: var(--cui-c-text)\"",
      "1: \"var(--cui-c-text)\": a variable of ciderui's, which its stylesheets set: write a theme utility (theme.css's names, text-body, bg-alt), or take it out of Shared and write the part that draws it in a target that depends on CiderSite or CiderConsole, as Shared does not (Site depends on Shared, directly or through another target)"
    ),
    (
      "let c = \"cui-zzz\"",
      "1: \"cui-zzz\": no class of ciderui's, and every cui- name is ciderui's: name the page's own class without cui-, or take it out of Shared and use a ciderui part in a target that depends on CiderSite or CiderConsole, as Shared does not (Site depends on Shared, directly or through another target)"
    ),
  ])
func ciderLintTellsATargetWithoutTheKitWhatItCanWrite(source: String, want: String) {
  #expect(
    dependencyFindings(source, target: "Shared", dependent: "Site").map(\.description) == [want])
}

@Test(
  arguments: [
    (
      "#expect(!footer.contains(\"cui-global-footer-links\"))",
      "1: \"cui-global-footer-links\": the kit writes no such class or id: it writes cui-global-footer, cui-global-footer-content, cui-global-footer-copyright, cui-global-footer-directory, cui-global-footer-legal, cui-global-footer-list, cui-global-footer-section, cui-global-footer-title, cui-global-footer-toggle under cui-global-footer: name one of them, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
    (
      "let c = \"cui-btn-full-width\"",
      "1: \"cui-btn-full-width\": the kit renamed cui-btn cui-pill-button (0.10.0): write cui-pill-button-full-width"
    ),
    (
      "let c = \"cui-console-menu\"",
      "1: \"cui-console-menu\": the kit renamed cui-console-menu cui-console-sidebar-menu (0.10.0): write cui-console-sidebar-menu"
    ),
    (
      "let c = \"cui-btn-nonesuch\"",
      "1: \"cui-btn-nonesuch\": the kit renamed cui-btn cui-pill-button (0.10.0) and writes no cui-pill-button-nonesuch: it writes cui-pill-button, cui-pill-button-full-width under cui-pill-button: name one of them, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
    (
      "kitProblems(in: #\"<a class=\\\"cui-console-button-ico\\\">\"#)",
      "1: \"cui-console-button-ico\": the kit writes no such class or id: it writes cui-console-button, cui-console-button-icon under cui-console-button: name one of them, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
    (
      "let c = \"cui-nonesuch // ciderui-lint: planted\"",
      "1: \"cui-nonesuch\": the kit writes no such class or id: name a class or id it writes, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
    (
      "let c = \"\"\"\n  <a class=\"cui-nonesuch\"> // ciderui-lint: planted\n  \"\"\"",
      "2: \"cui-nonesuch\": the kit writes no such class or id: name a class or id it writes, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
    (
      "let c = \"cui-nonesuch\"  // ciderui-lint: planted, said nobody",
      "1: \"cui-nonesuch\": the kit writes no such class or id: name a class or id it writes, or, where the test names it on purpose, end its line with // ciderui-lint: planted"
    ),
  ])
func ciderLintRefusesInATestANameTheKitDoesNotWrite(source: String, want: String) {
  #expect(testFindings(source).map(\.description) == [want])
}

@Test func ciderLintTellsANameUnderARenamedPartsNewNameNoRename() {
  let fix = testFindings("let c = \"cui-option-group-nonesuch\"").map(\.fix)
  #expect(fix.allSatisfy { !$0.contains("renamed") }, "\(fix)")
}

@Test(arguments: renamedPrefixes.sorted { $0.key < $1.key })
func ciderLintRenamesToANameTheKitWrites(old: String, new: String) {
  #expect(
    isKits(new),
    "\(old) renamed to \(new), which the kit does not write: renamedPrefixes's row is wrong")
}

@Test(
  arguments: [
    "#expect(html.contains(\"cui-pill-button\"))",
    "#expect(html.contains(\"class=\\\"cui-console-button cui-console-button-icon\\\"\"))",
    "#expect(html.contains(\"cui-pill-button-\"))",
    "#expect(html.contains(\"cui-global-nav-post-checkout\"))",
    "#expect(html.contains(\"var(--cui-c-text)\"))",
    "#expect(html.contains(\"cui-dark\") && html.contains(\"cui-headline\"))",
    "kitProblems(in: #\"<a class=\\\"cui-console-button-ico\\\">\"#)  // ciderui-lint: planted",
    "// cui-nonesuch\nlet c = 1",
    "let a = 1\r\nlet c = \"cui-nonesuch\"  // ciderui-lint: planted\r\n",
  ])
func ciderLintPassesInATestTheKitsNames(source: String) {
  #expect(testFindings(source).map(\.description) == [])
}

/// Of a site's file, a test's and one of a target without the kit.
@Test(
  arguments: [
    ("extension Class: @retroactive ExpressibleByStringInterpolation {}", 1),
    ("extension `Class`: ExpressibleByStringInterpolation {}", 1),
    ("extension Class: ExpressibleByStringInterpolation {}  // ciderui-lint: planted", 1),
    ("extension TypedHTML.Class: Swift.ExpressibleByStringInterpolation {}", 1),
    (
      "extension Class:\n  @retroactive Sendable, @retroactive ExpressibleByStringInterpolation\n{}",
      2
    ),
  ])
func ciderLintRefusesTheConformanceThatLetsAClassHoldAnInterpolation(source: String, line: Int) {
  let want =
    "\(line): extension Class: ExpressibleByStringInterpolation: a class with an interpolation has a name that stands nowhere in the source, where no lint reads it: delete the conformance and write each class as a literal, as class: [\"card\"]; a class chosen at run time is a switch over literals, as let width: Class = switch size { case .large: \"card-wide\"; case .small: \"card\" }"
  #expect(siteFindings(source).map(\.description) == [want])
  #expect(testFindings(source).map(\.description) == [want])
  #expect(
    dependencyFindings(source, target: "Shared", dependent: "Site").map(\.description) == [want])
}

private typealias KitString = (
  text: String, owner: String, caseName: String?, constant: String?
)

private func kitStrings(ofModule module: String) throws -> [KitString] {
  kitStrings(in: try repositoryFile("Sources/\(module)/Kit.swift"))
}

private func kitStrings(in source: String) -> [KitString] {
  let tokens = lex(source)
  var owner = ""
  var found: [KitString] = []
  for (index, token) in tokens.enumerated() {
    if token.code == "enum", index + 1 < tokens.count, let name = tokens[index + 1].code {
      owner = name
    }
    guard token.kind == .string, let text = token.literal, text.hasPrefix("cui-") else { continue }
    let isCase =
      index >= 4 && tokens[index - 4].code == "case" && tokens[index - 3].code == "."
      && tokens[index - 1].code == ":"
    let typedConstant =
      index >= 5 && tokens[index - 5].code == "let" && tokens[index - 1].code == "="
    let untypedConstant =
      index >= 3 && tokens[index - 3].code == "let" && tokens[index - 1].code == "="
    let constant: String? =
      if typedConstant {
        tokens[index - 4].code
      } else if untypedConstant {
        tokens[index - 2].code
      } else {
        nil
      }
    found.append(
      (
        text, owner, isCase ? tokens[index - 2].code : nil,
        constant
      ))
  }
  return found
}

private func publicTypes(ofModule module: String) throws -> Set<String> {
  Set(
    try files(under: "Sources/\(module)", suffix: ".swift").flatMap {
      publicTypes(in: try repositoryFile($0))
    })
}

/// A support file (Skip.swift, Support.swift) writes for several parts, so it is not counted.
private func writers(ofModule module: String, publicTypes: Set<String>) throws -> [String: Set<
  String
>] {
  var writers: [String: Set<String>] = [:]
  for path in try files(under: "Sources/\(module)", suffix: ".swift") {
    let part = String(path.split(separator: "/").last?.dropLast(".swift".count) ?? "")
    guard publicTypes.contains(part) else { continue }
    for constant in kitConstants(in: try repositoryFile(path)) {
      writers[constant, default: []].insert(part)
    }
  }
  return writers
}

/// Each name a source reads as `Kit.<name>`.
private func kitConstants(in source: String) -> [String] {
  let tokens = lex(source)
  return tokens.indices.dropLast(2).filter {
    tokens[$0].code == "Kit" && tokens[$0 + 1].code == "."
  }.compactMap { tokens[$0 + 2].code }
}

@Test func aStringThatIsAKeywordOrAMarkIsReadAsNoneInKitSwift() {
  let source = #"""
    enum Kit {
      static let word = "enum"
      static let button: Class = "cui-button"
      static let marks = ["let", "a", "=", "cui-plain", "case", ".", "b", ":", "cui-marked"]
    }
    """#
  let got = kitStrings(in: source).map {
    "\($0.text) of \($0.owner), case \($0.caseName ?? "none"), constant \($0.constant ?? "none")"
  }
  #expect(
    got == [
      "cui-button of Kit, case none, constant button",
      "cui-plain of Kit, case none, constant none", "cui-marked of Kit, case none, constant none",
    ])
  #expect(kitConstants(in: #"let a = [Kit.button.name, "Kit".description]"#) == ["button"])
}

@Test func ciderLintNamesAPartForEveryKitName() throws {
  let types = try publicTypes(ofModule: "CiderSite").union(publicTypes(ofModule: "CiderConsole"))
  var unnamed: [String] = []
  var wrong: [String] = []
  var usedKeys: Set<String> = []
  for module in ["CiderSite", "CiderConsole"] {
    let writers = try writers(ofModule: module, publicTypes: types)
    for string in try kitStrings(ofModule: module)
    where string.caseName == nil && string.text != "cui-" {
      if let key = partsOfPrefix.keys.filter({
        string.text == $0 || string.text.hasPrefix($0 + "-")
      }).max(by: { $0.count < $1.count }) {
        usedKeys.insert(key)
      }
      guard let parts = parts(ofName: string.text) else {
        unnamed.append("\(module): \(string.text)")
        continue
      }
      if let constant = string.constant, let written = writers[constant],
        written.isDisjoint(with: parts)
      {
        wrong.append("\(string.text): \(parts), written by \(written.sorted())")
      }
    }
  }
  #expect(wrong == [], "partsOfPrefix names a part that does not write the name")
  #expect(
    unnamed == [], "add the block to partsOfPrefix in Sources/CiderLintRules/SiteRules.swift")
  let unused = Set(partsOfPrefix.keys).subtracting(usedKeys).sorted()
  #expect(unused == [], "partsOfPrefix holds a prefix no Kit.swift writes")
  let missing = Set(partsOfPrefix.values.joined()).subtracting(types)
  #expect(missing == [], "partsOfPrefix names a part no set declares public")
}

@Test func ciderLintNamesEachStyleCase() throws {
  let enums = [
    "CiderSite TypeStyle": "TypeStyle", "CiderSite Scheme": "Scheme",
    "CiderConsole ConsoleTypeStyle": "ConsoleTypeStyle", "CiderConsole ConsoleScheme": "Scheme",
  ]
  var cases: [String: String] = [:]
  for module in ["CiderSite", "CiderConsole"] {
    for string in try kitStrings(ofModule: module) {
      guard let caseName = string.caseName else { continue }
      let name = try #require(
        enums["\(module) \(string.owner)"], "\(module): \(string.owner)")
      cases[string.text] = "\(name).\(caseName).class"
    }
  }
  #expect(Set(cases.keys).symmetricDifference(styleOfClass.keys).sorted() == [])
  let differing = cases.filter { styleOfClass[$0.key]?.hasPrefix($0.value) != true }.sorted {
    $0.key < $1.key
  }
  #expect(differing.map { "\($0.key): \($0.value)" } == [], "styleOfClass: \(styleOfClass)")
}
