// A test comparing the kit's markup, which scripts/plugin.sh wants built: CiderLint lets a test name what the kit
// writes, and a name it does not write on a line marked planted; and it reads nothing of Shared, whose class is planted.
import CiderSite
import Shared
import TypedHTML

public let buttonMarkup = PillButton(label: "Buy", action: .button()).render().html
public let holdsButtonClass = buttonMarkup.contains("cui-pill-button")
public let sharedClass = skip.name
public let plantedMarkup = #"<a class="cui-pill-button-ico">"#  // ciderui-lint: planted
