// error: 'link' is unavailable: link takes a URLValue, not a String: write .link(URLValue(text)) for a URL made at run time
import CiderConsole

let path = "/jobs"
let button = ConsoleButton(label: "Open", action: .link(path))
