// error: icon is a glyph, an SVG: a Lucide icon called, as Lucide.check(), or the page's own SVG(viewBox:children:); words go in label:
import CiderConsole
import TypedHTML

let button = ConsoleButton(action: .button(), icon: Span(children: ["+"]), id: "add")
