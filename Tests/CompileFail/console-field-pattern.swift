// error: pattern is the input's: control: .input(pattern: "…")
import CiderConsole

let field = ConsoleField(
  label: "Suffix", id: "suffix", control: .input(), pattern: "[A-Za-z0-9]{1,40}")
