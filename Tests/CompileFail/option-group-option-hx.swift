// error: htmx is the group's: OptionGroup(hx:), which writes it on each radio
import CiderSite
import TypedHTML

let option = OptionGroup.Option(
  value: "personal", title: "Personal", hx: Hx(request: .post("/invoice")))
