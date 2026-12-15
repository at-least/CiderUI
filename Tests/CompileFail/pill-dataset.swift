// error: a page's data-* on a pill is its script's: scriptData: [PillButton.ScriptData(name:value:)]
import CiderSite
import TypedHTML

let pill = PillButton(
  label: "Buy", action: .button(), dataset: [DataAttribute(name: "variant", value: "x")])
