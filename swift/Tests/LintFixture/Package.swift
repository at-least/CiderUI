// swift-tools-version: 6.2
import PackageDescription

// Decision 104. It depends on no part, so the build compiles the tool alone.
let package = Package(
  name: "lint-fixture",
  platforms: [.macOS(.v13)],
  dependencies: [.package(name: "ciderui", path: "../../..")],
  targets: [
    .target(
      name: "Site",
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: [.plugin(name: "CiderLint", package: "ciderui")])
  ]
)
