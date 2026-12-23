// error: detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let text = "iOS"
let cell = ConsoleTableCell(label: "2.12", detail: text)
