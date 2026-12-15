// error: type takes a TextField.Kind, the fields apple.com draws: .email or .tel, or a text field with type left out
import CiderSite
import TypedHTML

let field = TextField(id: "email", type: InputType.radio, label: "Email")
