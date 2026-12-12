import CiderConsole
import Foundation
import Testing

@Test func readmesExampleWritesWhatItSays() {
  #expect(
    html.contains(
      #"id="email" class="cui-field-input" aria-describedby="email-error" aria-invalid="true">"#))
  #expect(html.contains(#"<p id="email-error" class="cui-field-error">"#))
  #expect(page.document.check() == [])
}

@Test func readmesConsoleExampleWritesWhatItSays() {
  let sidebar = jobsHTML.range(of: ##"href="#main""##)
  let main = jobsHTML.range(of: #"<main id="main""#)
  let table = jobsHTML.range(of: "<table")
  #expect(jobsHTML.contains("<title>Jobs - Acme</title>"))
  #expect(jobsHTML.contains(#"<link href="\#(ConsoleStylesheet.path)" rel="stylesheet">"#))
  if let sidebar, let main, let table {
    #expect(sidebar.lowerBound < main.lowerBound && main.lowerBound < table.lowerBound)
  } else {
    Issue.record("the page writes no skip link, no main or no table: \(jobsHTML)")
  }
  #expect(jobsPage.document.check() == [])
}
