// error: ConsoleSidebar.Section takes item: the first and otherItems: the rest, so it has one at least
import CiderConsole

let section = ConsoleSidebar.Section(
  title: "Projects", items: [ConsoleSidebar.Item(label: "A", href: "/a")])
