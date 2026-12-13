// error: detail takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let detail = "Most chosen"
let option = OptionGroup.Option(value: "512", title: "512GB", detail: detail)
