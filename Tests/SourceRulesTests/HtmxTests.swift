import Foundation
import Repository
import Testing

/// The browser tests load the htmx that TypedHTML writes `Hx` for (TypedHTML decision 27), which is the one a site is told
/// to serve: spec/htmx.date names it, and a test there holds its README.md to that file.
@Test func theBrowserTestsHtmxIsTheOneTypedHTMLWritesFor() throws {
  let pin = ".build/checkouts/typed-html/spec/htmx.date"
  let named = try #require(
    try repositoryFile(pin).firstMatch(
      of: /npm's latest htmx\.org each day was ([0-9]+\.[0-9]+\.[0-9]+)/
    )?.output.1,
    "\(pin) holds no \"npm's latest htmx.org each day was <version>\": read where TypedHTML's readmeNamesTheHtmxThatSpecPins reads the version now, and read it there"
  )
  let ours = try #require(
    try repositoryFile("package.json").firstMatch(of: /"htmx\.org": "([^"]+)"/)?.output.1,
    "package.json names no \"htmx.org\", which browser/confirm and browser/swap load")
  #expect(
    ours == named,
    "package.json has htmx.org \(ours), and TypedHTML is written for \(named) (\(pin)): write \"htmx.org\": \"\(named)\", then npm install --package-lock-only"
  )
}
