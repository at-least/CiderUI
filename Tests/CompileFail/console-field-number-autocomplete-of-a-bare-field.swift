// error: an autofill field stands in .field: write .field(.transactionAmount)
import CiderConsole

let field = ConsoleField(
  label: "Amount", id: "amount", control: .number(1...9, autocomplete: .transactionAmount))
