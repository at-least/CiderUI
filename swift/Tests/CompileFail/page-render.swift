// error: 'render()' is unavailable: a Page's markup is page.document.render().html
import CiderSite

let html = Page(lang: "en", title: "Store", main: []).render()
