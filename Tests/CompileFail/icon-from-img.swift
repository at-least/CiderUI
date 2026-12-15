// error: icon is a glyph, an SVG: a Lucide icon called, as Lucide.check(), or the page's own SVG(viewBox:children:); words go in label:
import CiderSite
import TypedHTML

let pill = PillButton(
  label: "Sign in", action: .button(), icon: Img(alt: .decorative, src: "/google.svg"))
