// error: an Autocomplete is .on, .off or .field(…): "current-password" is .field(.currentPassword), and "section-blue shipping home tel" is .field(.tel, section: "blue", address: .shipping, contact: .home)
import CiderConsole

let field = ConsoleField(label: "Count", id: "n", control: .number(autocomplete: "one-time-code"))
