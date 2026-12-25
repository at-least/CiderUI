// swift-tools-version: 6.2
import PackageDescription

// A package of its own whose target reaches the kit and takes neither lint, which the fixture's Shop depends on.
let strict: [SwiftSetting] = [
  .treatAllWarnings(as: .error), .enableUpcomingFeature("ExistentialAny"),
  .enableUpcomingFeature("MemberImportVisibility"),
  .enableUpcomingFeature("InternalImportsByDefault"),
  .strictMemorySafety(),
]
let library = strict + [.treatWarning("ExplicitSendable", as: .error)]

let package = Package(
  name: "cards",
  platforms: [.macOS(.v15)],
  products: [
    .library(name: "Cards", targets: ["Cards"]), .library(name: "Names", targets: ["Names"]),
  ],
  dependencies: [
    .package(name: "cider-ui", path: "../../.."),
    .package(url: "https://github.com/at-least/typed-html.git", from: "0.21.0"),
  ],
  targets: [
    .target(
      name: "Cards",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: library),
    .target(
      name: "Names", dependencies: [.product(name: "TypedHTML", package: "typed-html")],
      swiftSettings: library),
  ]
)
