import CiderGate
import OneGate

/// What OneGate's `gate` runs from the repository's root: `gate test [--all]`.
@main struct Gate {
  static func main() {
    gateMain(
      on: [.linux, .macOS],
      test: TestCommand { _ in
        // the browsers' container, the Swift builds and the Linux volume share the machine's cores
        try holdTheGateLock(named: "ciderui")
        return [ciderui]
      })
  }
}
