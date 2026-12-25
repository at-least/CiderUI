// error: cannot convert value of type 'ID' to expected argument type 'URLValue'
import CiderConsole
import TypedHTML

let id: ID = "jobs"
let link = ConsoleLink(href: id, children: ["Jobs"])
