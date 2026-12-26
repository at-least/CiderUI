// error: each of these that is given a String or a Substring takes another type (of a Substring, write String(text) where text stands here, and of a Substring?, text.map { String($0) } where it stands after "for a String?"): label takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text; id takes an ID, not a String: pass along the ID the value was made as, or write "\(text)" for a String known to be one token; an id made of a row's key is ("row-" as ID).extended(byKey: key); for a String?, text.map { "\($0)" }
import CiderConsole

let slug = "jobs/save".split(separator: "/").last
let button = ConsoleButton(label: "Save", action: .submit(), id: slug)
