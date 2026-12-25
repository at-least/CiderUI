// error: 'h6' is unavailable: TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle
import CiderSite
import TypedHTML

let title = H6(class: [TypeStyle.h6.class], children: ["Store"])
