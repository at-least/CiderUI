// error: extra argument 'dataset' in call
import CiderConsole
import TypedHTML

let message = ConsoleMessage(
  content: .line([]), dataset: [DataAttribute(name: "state", value: "error")])
