// error: name takes a FormName, not a String: write FormName(id) for the name an ID spells, or "\(text)"
import CiderConsole

let name = "mute"
let box = ConsoleCheckbox(label: "Mute", name: name)
