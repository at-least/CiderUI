// error: ConsoleTabs takes tab: the first and otherTabs: the rest, so it has one at least
import CiderConsole

let tabs = ConsoleTabs(ariaLabel: "Project", tabs: [ConsoleTabs.Tab(label: "Jobs", href: "/jobs")])
