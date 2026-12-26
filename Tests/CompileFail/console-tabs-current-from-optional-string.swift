// error: current takes a URLValue, not a String: write URLValue(text) for a URL made at run time; for a String?, text.map { URLValue($0) }
import CiderConsole

let path = ["/jobs"].first
let tabs = ConsoleTabs(
  ariaLabel: "Project", tab: ConsoleTabs.Tab(label: "Jobs", href: "/jobs"), current: path)
