// error: 'line' is unavailable: a line takes phrasing content: flow content is .blocks([...]), written in a <div>
import CiderSite
import TypedHTML

let result = Message(content: .line([Div(children: [])]))
