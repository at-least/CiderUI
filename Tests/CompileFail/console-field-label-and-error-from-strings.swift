// error: each of these that is given a String or a Substring takes another type (of a Substring, write String(text) where text stands here, and of a Substring?, text.map { String($0) } where it stands after "for a String?"): label takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text; error takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }; id takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token; an id made of a row's key is ("row-" as ID).extended(byKey: key); name takes a FormName, not a String: write FormName(id) for the name an ID spells, or "\(text)"; for a String?, text.map { "\($0)" }
import CiderConsole
import TypedHTML

let id: ID = "email"
let (label, error) = ("Email", "No such address")
let field = ConsoleField(label: label, error: error, id: id, control: .input())
