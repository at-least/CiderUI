// error: extra argument 'aria' in call
import CiderConsole
import TypedHTML

let box = ConsoleCheckbox(
  ariaLabel: "Select the issue", name: "issue", aria: ARIA(describedby: ["hint"]))
