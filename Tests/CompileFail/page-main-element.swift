// error: Page writes the <main> itself: main: takes what it holds, [...], and mainClass: its classes
import CiderSite
import TypedHTML

let page = Page(lang: "en", title: "Store", main: Main(id: "main", children: ["Hi"]))
