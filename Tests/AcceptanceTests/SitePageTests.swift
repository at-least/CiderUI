import CiderSite
import Testing
import TypedHTML

@Test func aPageWritesTheDocumentAroundItsParts() {
  let page = Page(
    lang: "zh-Hant", title: "Store",
    head: [Link(href: "/site.css", rel: "stylesheet")],
    beforeMain: [Ribbon(children: ["Before"])], main: [Ribbon(children: ["Hi"])],
    mainClass: ["pt-10"], afterMain: [Script(src: "/after.js")])
  #expect(
    page.document.render().html
      == #"<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>Store</title><meta name="viewport" content="width=device-width, initial-scale=1"><link href="\#(SiteStylesheet.path)" rel="stylesheet"><link href="/site.css" rel="stylesheet"></head><body><div class="cui-ribbon"><div class="cui-ribbon-content"><p>Before</p></div></div><main id="main" class="pt-10" tabindex="-1"><div class="cui-ribbon"><div class="cui-ribbon-content"><p>Hi</p></div></div></main><script src="/after.js"></script></body></html>"#
  )
  #expect(page.document.check() == [])
}

/// Decision 111: no type refuses a `Main`, so the page's check does.
@Test func aMainThePageGivesIsRefusedByItsCheck() {
  let inside = Page(lang: "en", title: "Store", main: [Main(children: ["Hi"])])
  #expect(
    inside.document.check().map(\.description).contains { $0.contains("<main> inside <main>") },
    "got: \(inside.document.check())")
  let after = Page(lang: "en", title: "Store", main: [], afterMain: [Main(children: ["Hi"])])
  #expect(
    after.document.check().map(\.description).contains { $0.contains("a second visible <main>") },
    "got: \(after.document.check())")
}

@Test func aRefusalInsideAPartNamesTheSitesLine() {
  let line = #line + 1
  let footer = GlobalFooter(copyright: "Example Inc.", href: "#nowhere")
  let page = Document(lang: "en", head: Head(title: "x"), body: Body(children: [footer]))
  let refusals = page.check()
  #expect(
    refusals.map(\.description) == [
      "AcceptanceTests/SitePageTests.swift:\(line): body > footer > div > div > p > a: href names an id no element has: give the element it means the id it names, percent-decoded, or link elsewhere"
    ])
  #expect(refusals.map(\.value) == ["#nowhere"])
}
