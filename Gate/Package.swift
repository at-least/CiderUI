// swift-tools-version: 6.2
// The gate OneGate's `gate` command builds and runs from the root: `gate test [--all]` and its other commands. Its own
// package, so ciderui's package resolves neither OneGate nor this.
import PackageDescription

let strict: [SwiftSetting] = [
  .treatAllWarnings(as: .error),
  .enableUpcomingFeature("ExistentialAny"),
  .enableUpcomingFeature("MemberImportVisibility"),
  .enableUpcomingFeature("InternalImportsByDefault"),
  .strictMemorySafety(),
]

let package = Package(
  name: "ciderui-gate",
  // OneGate starts a program in a folder with posix_spawn_file_actions_addchdir, which macOS 26 has
  platforms: [.macOS(.v26)],
  products: [.executable(name: "gate", targets: ["gate"])],
  dependencies: [
    .package(url: "https://github.com/at-least/OneGate.git", exact: "0.26.0")
  ],
  targets: [
    .target(
      name: "CiderGate",
      dependencies: [.product(name: "OneGate", package: "OneGate")],
      swiftSettings: strict
    ),
    .executableTarget(
      name: "gate",
      dependencies: ["CiderGate", .product(name: "OneGate", package: "OneGate")],
      swiftSettings: strict
    ),
    .testTarget(
      name: "CiderGateTests",
      dependencies: ["CiderGate"],
      swiftSettings: strict
    ),
  ]
)
