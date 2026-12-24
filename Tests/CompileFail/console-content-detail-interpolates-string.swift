// error: a String may be blank: interpolate Words(text) ?? "what shows when it is blank"; where a blank is a fault of the data, guard let words = Words(text) else { throw … } before the page is made, with an error of your own that names the text
import CiderConsole

let name = "Lin"
let content = ConsoleContent(title: "Jobs", detail: "Last run by \(name)")
