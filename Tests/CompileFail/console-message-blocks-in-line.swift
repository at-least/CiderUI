// error: 'line' is unavailable: a line takes phrasing content: flow content is .blocks([...]), written in a <div>
import CiderConsole
import TypedHTML

let message = ConsoleMessage(content: .line([Div(children: [])]))
