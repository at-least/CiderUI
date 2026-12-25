// error: 'check()' is unavailable: a ConsolePage is checked as page.document.check()
import CiderConsole

let refusals = ConsolePage(lang: "en", content: ConsoleContent(title: "Jobs")).check()
