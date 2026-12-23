// error: detail takes Words, not a String: write Words(text), nil when the text is blank, which writes none; for a String?, text.flatMap { Words($0) }
import CiderSite

let detail = "Most chosen"
let option = OptionGroup.Option(value: "512", title: "512GB", detail: detail)
