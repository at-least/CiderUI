// error: an Autocomplete is .on, .off or .field(…): "current-password" is .field(.currentPassword), and "section-blue shipping home tel" is .field(.tel, section: "blue", address: .shipping, contact: .home)
import CiderSite

let field = TextField(id: "email", type: .email, label: "Email", autocomplete: "email")
