// error: autocomplete takes a TextField.Autocomplete, an autofill field name of HTML's: .email, .currentPassword, .postalCode, or .off and .on
import CiderSite

let field = TextField(id: "email", type: .email, label: "Email", autocomplete: "email")
