// error: detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let text = "Who hears about a new issue."
let section = ConsoleSection(title: "Alerts", detail: text, children: [])
