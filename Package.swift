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
let typedHTML: Target.Dependency = .product(name: "TypedHTML", package: "typed-html")
let sourceRules: Target.Dependency = .product(name: "SourceRules", package: "typed-html")
let lint: [Target.PluginUsage] = [.plugin(name: "TypedHTMLLint", package: "typed-html")]

let package = Package(
  name: "cider-ui",
  // The standard's floor (OneGate's: Mutex is from macOS 15 on); a site's is no lower.
  platforms: [.macOS(.v15)],
  products: [
    .library(name: "CiderSite", targets: ["CiderSite"]),
    .library(name: "CiderConsole", targets: ["CiderConsole"]),
    .library(name: "CiderIcons", targets: ["CiderIcons"]),
    .library(name: "CiderFonts", targets: ["CiderFonts"]),
    .plugin(name: "CiderLint", targets: ["CiderLint"]),
  ],
  dependencies: [
    // Decision 77: its next minor version may refuse what this one takes, so a site gets it with the kit made for it.
    .package(url: "https://github.com/at-least/typed-html.git", .upToNextMinor(from: "0.24.0"))
  ],
  targets: [
    .target(
      name: "CiderKit", dependencies: [typedHTML],
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderSite", dependencies: ["CiderKit", typedHTML],
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderConsole", dependencies: ["CiderKit", "CiderIcons", typedHTML],
      swiftSettings: library,
      // ConsoleChart rounds by the C library's mathematics, which Linux's linker takes only where it is asked for.
      linkerSettings: [.linkedLibrary("m", .when(platforms: [.linux]))], plugins: lint),
    .target(
      name: "CiderIcons", dependencies: [typedHTML],
      swiftSettings: library, plugins: lint),
    .target(
      name: "CiderFonts", swiftSettings: library, plugins: lint),
    .target(
      name: "CiderLintRules",
      dependencies: [sourceRules], swiftSettings: strict),
    .executableTarget(
      name: "ciderui-lint", dependencies: ["CiderLintRules", sourceRules], swiftSettings: strict),
    .plugin(
      name: "CiderLint", capability: .buildTool(), dependencies: ["ciderui-lint"]),
    .target(name: "Repository", swiftSettings: gated),
    .executableTarget(
      name: "generate", dependencies: ["Repository", sourceRules],
      swiftSettings: gated),
    .executableTarget(
      name: "examples",
      dependencies: [
        "CiderSite", "CiderConsole", "CiderIcons", "CiderKit", "Repository", typedHTML,
      ], swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderSiteTests",
      dependencies: [
        "CiderSite", "CiderFonts", "examples", "generate", "Repository", typedHTML, sourceRules,
      ], swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderConsoleTests",
      dependencies: [
        "CiderConsole", "CiderIcons", "CiderKit", "examples", "generate", "Repository", typedHTML,
      ], swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "CiderIconsTests", dependencies: ["generate", "Repository"],
      swiftSettings: gated),
    .testTarget(
      name: "AcceptanceTests",
      dependencies: ["CiderSite", "CiderConsole", "CiderIcons", "CiderFonts", typedHTML],
      packageAccess: false, swiftSettings: gated, plugins: lint),
    .testTarget(
      name: "SourceRulesTests",
      dependencies: [
        "ciderui-lint", "CiderLintRules", "Repository", sourceRules,
      ], swiftSettings: gated),
  ]
)
