// error: 'neutral' is unavailable: neutral is no color: leave color out where a part takes none (ConsoleBadge); a banner and a status take one of .info, .success, .warning or .error
import CiderConsole

let badge = ConsoleBadge(label: "Idle", color: .neutral)
