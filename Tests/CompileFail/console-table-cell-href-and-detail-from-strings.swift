// error: a String goes to more than one parameter: href takes a URLValue, not a String: write URLValue(text) for a URL made at run time; detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none
import CiderConsole

let (path, platform) = ("/releases/2.12", "iOS")
let cell = ConsoleTableCell(label: "2.12", href: path, detail: platform)
