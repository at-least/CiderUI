// swift-tools-version: 6.2
import PackageDescription

// Decision 134: every check the compiler has that no target needs to be without (TypedHTML decision 54).
let strict: [SwiftSetting] = [
  .treatAllWarnings(as: .error), .enableUpcomingFeature("ExistentialAny"),
  .enableUpcomingFeature("MemberImportVisibility"),
  .enableUpcomingFeature("InternalImportsByDefault"),
  .strictMemorySafety(),
]
let library = strict + [.treatWarning("ExplicitSendable", as: .error)]
// TypedHTML decision 40, on the targets no product holds: a package used by URL refuses unsafe flags.
let gated = strict + [.unsafeFlags(["-Xfrontend", "-warn-long-expression-type-checking=500"])]
let typedHTML: Target.Dependency = .product(name: "TypedHTML", package: "TypedHTML")
let sourceRules: Target.Dependency = .product(name: "SourceRules", package: "TypedHTML")
let lint: [Target.PluginUsage] = [.plugin(name: "TypedHTMLLint", package: "TypedHTML")]

let package = Package(
  name: "ciderui",
  // TypedHTML's floor (its Hx timings are Duration).
  platforms: [.macOS(.v13)],
  products: [
    .library(name: "CiderSite", targets: ["CiderSite"]),
    .library(name: "CiderConsole", targets: ["CiderConsole"]),
    .library(name: "CiderIcons", targets: ["CiderIcons"]),
    .library(name: "CiderFonts", targets: ["CiderFonts"]),
    .plugin(name: "CiderLint", targets: ["CiderLint"]),
  ],
  dependencies: [
    .package(url: "https://github.com/newlix/TypedHTML.git", from: "0.11.0")
  ],
  targets: [
    .target(
      name: "CiderKit", dependencies: [typedHTML], path: "swift/Sources/CiderKit",
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderSite", dependencies: ["CiderKit", typedHTML], path: "swift/Sources/CiderSite",
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderConsole", dependencies: ["CiderKit", "CiderIcons", typedHTML],
      path: "swift/Sources/CiderConsole", swiftSettings: library, plugins: lint),
    .target(
      name: "CiderIcons", dependencies: [typedHTML], path: "swift/Sources/CiderIcons",
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderFonts", path: "swift/Sources/CiderFonts", swiftSettings: library, plugins: lint),
    .target(
      name: "CiderLintRules",
      dependencies: [sourceRules],
      path: "swift/Sources/CiderLintRules", swiftSettings: strict),
    .executableTarget(
      name: "ciderui-lint", dependencies: ["CiderLintRules", sourceRules],
      path: "swift/Sources/ciderui-lint", swiftSettings: strict),
    .plugin(
      name: "CiderLint", capability: .buildTool(), dependencies: ["ciderui-lint"],
      path: "swift/Plugins/CiderLint"),
    .target(name: "Repository", path: "swift/Sources/Repository", swiftSettings: strict),
    .executableTarget(
      name: "generate", dependencies: ["Repository", sourceRules], path: "swift/Sources/generate",
      swiftSettings: gated),
    .executableTarget(
      name: "examples",
      dependencies: [
        "CiderSite", "CiderConsole", "CiderIcons", "CiderKit", "Repository", typedHTML,
      ],
      path: "swift/Sources/examples", swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderSiteTests",
      dependencies: [
        "CiderSite", "CiderKit", "CiderFonts", "examples", "generate", "Repository", typedHTML,
        sourceRules,
      ],
      path: "swift/Tests/CiderSiteTests", swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderConsoleTests",
      dependencies: [
        "CiderConsole", "CiderIcons", "examples", "generate", "Repository", typedHTML,
      ],
      path: "swift/Tests/CiderConsoleTests", swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderIconsTests", dependencies: ["generate", "Repository"],
      path: "swift/Tests/CiderIconsTests",
      swiftSettings: gated),
    .testTarget(
      name: "AcceptanceTests",
      dependencies: ["CiderSite", "CiderConsole", "CiderIcons", "CiderFonts", typedHTML],
      path: "swift/Tests/AcceptanceTests", swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "SourceRulesTests",
      dependencies: [
        "CiderLintRules", "Repository", sourceRules,
      ],
      path: "swift/Tests/SourceRulesTests", swiftSettings: gated),
  ]
)
