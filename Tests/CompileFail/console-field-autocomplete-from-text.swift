// error: autocomplete takes an Autocomplete, not a String: write .field(.email) for "email"; for a name of a field made at run time, AutofillField(rawValue: text).map { .field($0) }, or of a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }, nil where HTML has no field of that name, as for "off", which is .off
import CiderConsole

let token = "current-password"
let field = ConsoleField(
  label: "Password", id: "password", control: .input(type: .password, autocomplete: token))
