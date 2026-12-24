// Each way a page may make a class of the kit's from text put together, whose name stands nowhere in the source: each
// is one of scripts/plugin.sh's wanted errors, TypedHTML's lint's (its decision 66).
import CiderSite
import TypedHTML

func pill(_ classes: [Class]) -> PillButton {
  PillButton(label: "Buy", action: .button(), class: classes)
}

func made(prefix: String) -> [PillButton] {
  [
    pill([Class(stringLiteral: "\(prefix)-skip")]),
    pill([.init(stringLiteral: "\(prefix)-skip")]),
    pill(["\(prefix)-skip"].map(Class.init)),
    pill([
      """
      cu\
      i-skip
      """
    ]),
  ]
}
