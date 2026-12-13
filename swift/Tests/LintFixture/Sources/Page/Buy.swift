// A page target leaving CiderLint out, which swift/scripts/plugin.sh wants refused at Package.swift's Page.
import CiderSite

public func buy() -> PillButton {
  PillButton(label: "Buy", action: .button())
}
