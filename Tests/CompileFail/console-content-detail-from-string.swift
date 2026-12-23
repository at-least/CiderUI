// error: detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let text = "Every project you can see."
let content = ConsoleContent(title: "Projects", detail: text)
