// error: 'dark' is unavailable: the console follows the system's appearance with scheme left out; .light holds it light, and no scheme holds it dark
import CiderConsole

let page = ConsolePage(lang: "en", scheme: .dark, content: ConsoleContent(title: "Jobs"))
