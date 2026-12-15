// error: a pill's words are label: Words, its glyph icon:, and it holds nothing else
import CiderSite
import TypedHTML

let pill = PillButton(label: [Span(children: ["Buy"])], action: .button())
