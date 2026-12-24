// error: autocomplete takes an Autocomplete, not a String: write .field(.email) for "email"; for a name of a field made at run time, AutofillField(rawValue: text).map { .field($0) }, or of a String?, text.flatMap { AutofillField(rawValue: $0) }.map { .field($0) }, nil where HTML has no field of that name, as for "off", which is .off
import CiderSite

let token = "email"
let field = TextField(id: "email", type: .email, label: "Email", autocomplete: token)
