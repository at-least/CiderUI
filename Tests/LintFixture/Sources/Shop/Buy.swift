// A page target whose own sources hold no name of the kit's: the classes it gives the part are Shared's, whose refusal
// scripts/plugin.sh wants of this target's CiderLint, and Cards', which reaches the kit and is not read.
import Cards
public import CiderSite
import Shared
import TypedHTML

public func buy() -> PillButton {
  PillButton(label: "Buy", action: .button(), class: [skip, cardClass])
}
