// swift-tools-version: 6.2
import PackageDescription

// scripts/plugin.sh makes a git repository of a copy of this package, so that SwiftPM fetches it.
let strict: [SwiftSetting] = [
  .treatAllWarnings(as: .error), .enableUpcomingFeature("ExistentialAny"),
  .enableUpcomingFeature("MemberImportVisibility"),
  .enableUpcomingFeature("InternalImportsByDefault"),
  .strictMemorySafety(),
]
let library = strict + [.treatWarning("ExplicitSendable", as: .error)]

let package = Package(
  name: "fetched",
  platforms: [.macOS(.v15)],
  products: [
    .library(name: "FetchedClass", targets: ["FetchedClass"]),
    .library(name: "FetchedText", targets: ["FetchedText"]),
  ],
  dependencies: [
    .package(url: "https://github.com/at-least/typed-html.git", from: "0.16.0")
  ],
  targets: [
    .target(
      name: "FetchedClass", dependencies: [.product(name: "TypedHTML", package: "typed-html")],
      swiftSettings: library),
    .target(name: "FetchedText", swiftSettings: library),
  ]
)
