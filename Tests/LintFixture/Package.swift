// swift-tools-version: 6.2
import PackageDescription

// Decision 104; TypedHTML decision 60.
let strict: [SwiftSetting] = [
  .treatAllWarnings(as: .error), .enableUpcomingFeature("ExistentialAny"),
  .enableUpcomingFeature("MemberImportVisibility"),
  .enableUpcomingFeature("InternalImportsByDefault"),
  .strictMemorySafety(),
]

let package = Package(
  name: "lint-fixture",
  platforms: [.macOS(.v15)],
  dependencies: [
    .package(name: "cider-ui", path: "../.."),
    .package(url: "https://github.com/at-least/typed-html.git", from: "0.16.0"),
  ],
  targets: [
    .target(
      name: "Site",
      swiftSettings: strict,
      plugins: [.plugin(name: "CiderLint", package: "cider-ui")]),
    .target(
      name: "Page",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "typed-html")]),
    .executableTarget(
      name: "Served",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "CiderConsole", package: "cider-ui"),
        .product(name: "CiderIcons", package: "cider-ui"),
        .product(name: "CiderFonts", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .testTarget(
      name: "SiteTests",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .testTarget(
      name: "StaleTests",
      swiftSettings: strict,
      plugins: [.plugin(name: "CiderLint", package: "cider-ui")]),
  ]
)
