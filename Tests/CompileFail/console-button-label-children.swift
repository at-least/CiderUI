// error: a console button's words are label: Words, its glyph icon:, and it holds nothing else
import CiderConsole
import TypedHTML

let button = ConsoleButton(label: [Span(children: ["Open"])], action: .button())
