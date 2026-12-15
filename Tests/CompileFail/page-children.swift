// error: Page writes the <main id="main" tabindex="-1"> itself: its content is main: [...], what stands before it (the GlobalNav, a Ribbon) beforeMain: [...], what follows it (the GlobalFooter, scripts, dialogs) afterMain: [...]
import CiderSite
import TypedHTML

let page = Page(lang: "en", title: "Store", children: [Main(id: "main", children: ["Hi"])])
