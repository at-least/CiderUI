// error: 'check()' is unavailable: a Page is checked as page.document.check()
import CiderSite

let refusals = Page(lang: "en", title: "Store", main: []).check()
