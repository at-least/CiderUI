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
    .package(name: "cards", path: "Cards"),
    .package(url: "https://github.com/at-least/typed-html.git", from: "0.23.0"),
  ],
  targets: [
    // Before the other targets that take TypedHTML's lint, as the first of them judges the manifest in its own build, where
    // scripts/plugin.sh wants Page's missing CiderLint refused.
    .target(
      name: "Page",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "typed-html")]),
    .target(
      name: "Site", dependencies: ["Shared"],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .target(
      name: "Shop",
      dependencies: [
        "Badges", "Mail", "Shared",
        .product(name: "Cards", package: "cards"),
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .target(
      name: "Spelt",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .target(
      name: "Made",
      dependencies: [
        .product(name: "CiderSite", package: "cider-ui"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .target(
      name: "Shared",
      dependencies: [
        .product(name: "Names", package: "cards"),
        .product(name: "TypedHTML", package: "typed-html"),
      ],
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "typed-html")]),
    // Two names that begin with "-", as SwiftPM takes them: each lint is given them by their targets, and imports name their
    // modules, _Reread and _Later.
    .target(
      name: "-Reread", dependencies: ["Drawn", "-Later"], path: "Sources/Reread",
      swiftSettings: strict,
      plugins: [
        .plugin(name: "TypedHTMLLint", package: "typed-html"),
        .plugin(name: "CiderLint", package: "cider-ui"),
      ]),
    .target(
      name: "-Later", dependencies: [.product(name: "TypedHTML", package: "typed-html")],
      path: "Sources/Later",
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "typed-html")]),
    // Written in C, so it has no Swift file for a lint to read.
    .target(
      name: "Drawn", dependencies: [.product(name: "TypedHTML", package: "typed-html")]),
    .target(
      name: "Badges", dependencies: ["-Later"],
      swiftSettings: strict,
      plugins: [.plugin(name: "TypedHTMLLint", package: "typed-html")]),
    .target(name: "Mail", swiftSettings: strict),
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
        "Shared",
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
