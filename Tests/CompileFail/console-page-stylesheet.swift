// error: extra argument 'stylesheet' in call
import CiderConsole
import TypedHTML

let page = ConsolePage(
  lang: "en", stylesheet: "/site.css", content: ConsoleContent(title: "Jobs"))
