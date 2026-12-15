// error: extra argument 'aria' in call
import CiderConsole
import TypedHTML

let field = ConsoleField(
  label: "Name", error: "Give a name.", id: "name", control: .input(),
  aria: ARIA(describedby: ["hint"]))
