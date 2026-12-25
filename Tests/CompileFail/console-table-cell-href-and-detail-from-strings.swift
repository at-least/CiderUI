// error: each of these that is given a String takes another type: href takes a URLValue, not a String: write URLValue(text) for a URL made at run time; detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let (path, platform) = ("/releases/2.12", "iOS")
let cell = ConsoleTableCell(label: "2.12", href: path, detail: platform)
