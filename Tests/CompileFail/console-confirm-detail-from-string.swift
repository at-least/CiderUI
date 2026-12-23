// error: detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let detail = "The job's runs are deleted too."
let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete", detail: detail)
