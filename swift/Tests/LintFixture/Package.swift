// swift-tools-version: 6.2
import PackageDescription

// Decision 104; TypedHTML decision 60.
let package = Package(
  name: "lint-fixture",
  platforms: [.macOS(.v13)],
  dependencies: [
    .package(name: "ciderui", path: "../../.."),
    .package(url: "https://github.com/newlix/TypedHTML.git", from: "0.10.0"),
  ],
  targets: [
    .target(
      name: "Site",
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: [.plugin(name: "CiderLint", package: "ciderui")]),
    .target(
      name: "Page",
      dependencies: [.product(name: "CiderSite", package: "ciderui")],
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: [.plugin(name: "TypedHTMLLint", package: "TypedHTML")]),
    .testTarget(
      name: "SiteTests",
      dependencies: [.product(name: "CiderSite", package: "ciderui")],
      swiftSettings: [.treatAllWarnings(as: .error)],
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "TypedHTML"),
        .plugin(name: "CiderLint", package: "ciderui"),
      ]),
  ]
)
