// error: error takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderConsole

let error = "Enter a URL that starts with https://."
let field = ConsoleField(label: "Webhook URL", error: error, id: "url", control: .input())
