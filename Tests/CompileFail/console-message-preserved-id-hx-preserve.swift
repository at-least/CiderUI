// error: a message takes no hx:, as it makes no request; one that htmx keeps through a swap, as by Hx(preserve: true), is ConsoleMessage(content:preservedID:)
import CiderConsole
import TypedHTML

let message = ConsoleMessage(content: .line([]), preservedID: "result", hx: Hx(preserve: true))
