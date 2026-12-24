// error: an autofill field stands in .field: write .field(.currentPassword)
import CiderConsole

let field = ConsoleField(
  label: "Password", id: "password",
  control: .input(type: .password, autocomplete: .currentPassword))
