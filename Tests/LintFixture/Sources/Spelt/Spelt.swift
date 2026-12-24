// Each way a page may write a class of the kit's out in a part's class: or mainClass:, which no part looks for
// (decision 104): each line that holds a cui- name is one of scripts/plugin.sh's wanted errors, CiderLint's.
import CiderSite
import TypedHTML

func pill(_ classes: [Class]) -> PillButton {
  PillButton(label: "Buy", action: .button(), class: classes)
}

func same(_ tone: Class) -> Class { tone }

func written(isWide: Bool) -> [PillButton] {
  [
    pill(["cui-pill-button-full-width"]),
    pill(["flex", "cui-skip"]),
    pill([isWide ? "cui-message" : "flex"]),
    pill(["cui\u{2D}accordion"]),
    pill([same("cui-text-link")]),
    pill([tone]),
    pill(tones),
  ]
}

let page = Page(lang: "en", title: "Store", main: [], mainClass: ["cui-global-footer"])
