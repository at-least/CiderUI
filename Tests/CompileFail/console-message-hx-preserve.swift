// error: a message takes no htmx request; one htmx keeps through a swap is ConsoleMessage(content:preservedID:)
import CiderConsole
import TypedHTML

let message = ConsoleMessage(content: .line([]), id: "result", hx: Hx(preserve: true))
