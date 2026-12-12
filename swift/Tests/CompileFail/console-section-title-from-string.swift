// error: title takes Words, not a String: pass along the Words the text was made as, or write "\(text)" for a String known never to be empty
import CiderConsole
import TypedHTML

let title = "Jobs"
let section = ConsoleSection(title: title, children: [])
