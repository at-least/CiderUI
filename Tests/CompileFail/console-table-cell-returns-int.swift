// error: conformance of 'Int' to 'Flow' is unavailable: a number is no text: write "\(number)", or the words it counts
import CiderConsole

struct Job { let runs: Int }
let column = ConsoleTableColumn(label: "Runs") { (job: Job) in job.runs }
