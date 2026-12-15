import CiderConsole
import CiderSite
import Foundation
import Testing
import TypedHTML

@Test func readmesExampleWritesWhatItSays() {
  #expect(
    html.contains(
      #"id="email" class="cui-text-field-input" aria-describedby="email-error" aria-invalid="true">"#
    ))
  #expect(html.contains(#"<p id="email-error" class="cui-text-field-error">"#))
  #expect(page.document.check() == [])
}

@Test func readmesConsoleExampleWritesWhatItSays() throws {
  let skip = try #require(jobsHTML.range(of: ##"href="#main""##), "no skip link: \(jobsHTML)")
  let main = try #require(jobsHTML.range(of: #"<main id="main""#), "no main: \(jobsHTML)")
  let table = try #require(jobsHTML.range(of: "<table"), "no table: \(jobsHTML)")
  #expect(jobsHTML.contains("<title>Jobs - Acme</title>"))
  #expect(jobsHTML.contains(#"<link href="\#(ConsoleStylesheet.path)" rel="stylesheet">"#))
  #expect(skip.lowerBound < main.lowerBound, "the skip link comes after its main: \(jobsHTML)")
  #expect(main.lowerBound < table.lowerBound, "the table is outside the main: \(jobsHTML)")
  #expect(jobsPage.document.check() == [])
}
