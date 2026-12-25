// error: 'h4' is unavailable: TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle
import CiderSite
import TypedHTML

let title = H4(class: [TypeStyle.h4.class], children: ["Store"])
