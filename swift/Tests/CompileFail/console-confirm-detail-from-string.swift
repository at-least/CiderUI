// error: detail takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderConsole

let detail = "The job's runs are deleted too."
let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete", detail: detail)
