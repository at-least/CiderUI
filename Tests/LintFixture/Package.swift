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
    .package(name: "ciderui", path: "../.."),
    .package(url: "https://github.com/at-least/TypedHTML.git", from: "0.14.0"),
  ],
  targets: [
    .target(
      name: "Site",
      swiftSettings: strict,
      plugins: [.plugin(name: "CiderLint", package: "ciderui")]),
    .target(
      name: "Page",
      dependencies: [
        .product(name: "CiderSite", package: "ciderui"),
        .product(name: "TypedHTML", package: "TypedHTML"),
      ],
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "TypedHTML")]),
    .testTarget(
      name: "SiteTests",
      dependencies: [
        .product(name: "CiderSite", package: "ciderui"),
        .product(name: "TypedHTML", package: "TypedHTML"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "TypedHTML"),
        .plugin(name: "CiderLint", package: "ciderui"),
      ]),
    .testTarget(
      name: "StaleTests",
      swiftSettings: strict,
      plugins: [.plugin(name: "CiderLint", package: "ciderui")]),
  ]
)
