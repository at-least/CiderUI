// error: autocomplete takes an Autocomplete, not a String: write the field that the text names, as .field(.email), or .off; for a name made at run time, AutofillField(rawValue: text).map { .field($0) }, or, where text is a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }: nil where HTML has no such field
import CiderConsole

let token = "transaction-amount"
let field = ConsoleField(
  label: "Amount", id: "amount", control: .number(1...9, autocomplete: token))
