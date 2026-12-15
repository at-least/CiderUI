// A test comparing the kit's markup, which scripts/plugin.sh wants built: CiderLint reads no test target.
import CiderSite
import TypedHTML

public let buttonMarkup = PillButton(label: "Buy", action: .button()).render().html
public let holdsButtonClass = buttonMarkup.contains("cui-pill-button")
