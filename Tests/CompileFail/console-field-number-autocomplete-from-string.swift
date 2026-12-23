// error: autocomplete takes a ConsoleField.Autocomplete, an autofill field name of HTML's: .email, .currentPassword, .postalCode, or .off and .on
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .number(autocomplete: "one-time-code"))
