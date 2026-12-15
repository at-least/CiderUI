// error: extra argument 'disabled' in call
import CiderConsole

let button = ConsoleButton(label: "Open", action: .link("/open", disabled: true))
