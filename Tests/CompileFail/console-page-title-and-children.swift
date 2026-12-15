// error: ConsolePage takes its title and children in content: ConsoleContent(title:children:), which the sidebar's wordmark joins in the page's title
import CiderConsole
import TypedHTML

let page = ConsolePage(lang: "en", title: "Jobs", children: [P(children: ["none"])])
