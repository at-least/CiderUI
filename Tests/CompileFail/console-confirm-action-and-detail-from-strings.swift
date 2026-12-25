// error: each of these that is given a String takes another type: each of question, action takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text; detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole
import TypedHTML

let question: Words = "Delete job 12?"
let (action, detail) = ("Delete", "Its log goes with it.")
let confirm = ConsoleConfirm(question: question, action: action, detail: detail)
