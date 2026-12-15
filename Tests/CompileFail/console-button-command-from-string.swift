// error: 'init(stringLiteral:)' is unavailable: a ButtonCommand is a case, as .showModal or .togglePopover, or .custom("--…") for a custom command
import CiderConsole

let button = ConsoleButton(label: "Delete", action: .command("show-modal", for: "confirm"))
