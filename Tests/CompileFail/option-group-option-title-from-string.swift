// error: title takes Words, not a String: pass along the Words the text was made as, or write Words(text) ?? "what shows when it is blank"
import CiderSite

let title = "256GB"
let option = OptionGroup.Option(value: "256", title: title)
