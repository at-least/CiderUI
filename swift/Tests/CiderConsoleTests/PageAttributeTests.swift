import Testing
import TypedHTML

@testable import CiderConsole
@testable import examples

@Test func aRowWrittenAloneIsTheTablesRow() throws {
  let table = jobsTable()
  let job = try #require(jobs.last, "the examples' jobs are empty")
  #expect(table.render().html.contains(table.row(job).render().html))
}
