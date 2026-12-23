// error: ariaLabel takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderConsole

let name = "Shop App"
let box = ConsoleCheckbox(ariaLabel: name, name: "project")
