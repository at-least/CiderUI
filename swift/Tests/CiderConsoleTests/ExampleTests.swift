import Testing
import TypedHTML

@testable import examples

@Test(arguments: consoleExamples)
func eachConsoleExampleIsCheckedAsAFragment(_ example: Example) throws {
  let got = Fragment(try example.nodes()).check().map { "\($0.path): \($0.rule)" }
  #expect(got == [])
}
