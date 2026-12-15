// error: a page's data-* on a console button is its script's: scriptData: [ConsoleButton.ScriptData(name:value:)]
import CiderConsole
import TypedHTML

let button = ConsoleButton(
  label: "Save", action: .button(), dataset: [DataAttribute(name: "variant", value: "filled")])
