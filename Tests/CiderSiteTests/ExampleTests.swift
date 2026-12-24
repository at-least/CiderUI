import Foundation
import Repository
import Testing
import TypedHTML

@testable import examples

@Test(arguments: siteExamples)
func eachExampleIsCheckedAsAFragment(_ example: Example) throws {
  let got = Fragment(try example.nodes()).check().map { "\($0.path): \($0.rule)" }
  #expect(got == [])
}

@Test func everyExampleFileIsWrittenByAFixtureOrByHand() throws {
  let written = everyExample.map(\.path)
  #expect(Set(written).count == written.count, "an example is written twice")
  #expect(
    try files(under: "components", suffix: ".html") == (written + handWritten).sorted(),
    "an example file no fixture writes: add its fixture to Sources/examples, or the file to handWritten with why"
  )
}

@Test func anExamplesMarkupIsEachNodeOnALineOfItsOwn() throws {
  let example = Example(site: "part", id: "two") { [P(children: ["a"]), P(children: ["b"])] }
  #expect(try example.markup() == "<p>a</p>\n<p>b</p>\n")
}
