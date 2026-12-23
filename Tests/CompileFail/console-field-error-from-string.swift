// error: error takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let error = "Enter a URL that starts with https://."
let field = ConsoleField(label: "Webhook URL", error: error, id: "url", control: .input())
