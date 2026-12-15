// error: name takes a FormName, not a String: write FormName(id) for the name an ID spells, or "\(text)"
import CiderConsole

let name = "title"
let field = ConsoleField(label: "Title", id: "title", control: .input(), name: name)
