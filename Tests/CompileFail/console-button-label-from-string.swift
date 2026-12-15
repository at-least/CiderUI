// error: label takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderConsole

let label = "Open"
let button = ConsoleButton(label: label, action: .button())
