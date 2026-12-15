// error: lang takes a LanguageTag, not a String: write it as a literal, as "en", or "\(text)" for a String known to be a language tag
import CiderSite

let lang = "en"
let page = Page(lang: lang, title: "Store", main: [])
