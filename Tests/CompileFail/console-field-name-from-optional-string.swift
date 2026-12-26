// error: name takes a FormName, not a String: write FormName(id) for the name an ID spells, or "\(text)"; for a String?, text.map { "\($0)" }
import CiderConsole

let name = ["title"].first
let field = ConsoleField(label: "Title", id: "title", control: .input(), name: name)
