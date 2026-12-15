// error: TypedHTML's Hx has no hx-preserve: a message htmx keeps through a swap is ConsoleMessage(content:preservedID:)
import CiderConsole
import TypedHTML

let result = Div(id: "result", hx: Hx(preserve: true), children: [])
