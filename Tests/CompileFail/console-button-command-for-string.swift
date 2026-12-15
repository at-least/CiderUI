// error: 'command(_:for:disabled:)' is unavailable: command's for takes an ID, not a String: pass along the dialog's ID, or write "\(text)" for a String known to be one token
import CiderConsole

let dialog = "confirm"
let button = ConsoleButton(label: "Delete", action: .command(.showModal, for: dialog))
