// A page target leaving CiderLint out, which swift/scripts/plugin.sh wants refused at Package.swift's Page.
public import CiderSite
import TypedHTML

public func buy() -> PillButton {
  PillButton(label: "Buy", action: .button())
}
