// error: cannot convert value of type '[DataAttribute]' to expected argument type '[PillButton.ScriptData]'
import CiderSite
import TypedHTML

let pill = PillButton(
  label: "Copy link", action: .button(),
  scriptData: [DataAttribute(name: "copy", value: "https://example.com/redeem")])
