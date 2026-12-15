// error: autocomplete takes a ConsoleField.Autocomplete, an autofill field name of HTML's: .email, .currentPassword, .postalCode, or .off and .on
import CiderConsole

let field = ConsoleField(
  label: "Password", id: "password",
  control: .input(type: .password, autocomplete: "current-password"))
