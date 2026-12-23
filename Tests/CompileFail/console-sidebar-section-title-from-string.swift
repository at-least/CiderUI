// error: title takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderConsole

let text = "Projects"
let section = ConsoleSidebar.Section(
  title: text, item: ConsoleSidebar.Item(label: "Shop", href: "/shop"))
