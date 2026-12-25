// error: 'h5' is unavailable: TypeStyle's rungs are sizes, not a heading's level: a site's heading takes .headline, .eyebrow or another rung; h1 to h6 are the console's ConsoleTypeStyle
import CiderSite
import TypedHTML

let title = H5(class: [TypeStyle.h5.class], children: ["Store"])
