import PackagePlugin

/// Decision 104.
@main
struct CiderLint: BuildToolPlugin {
  func createBuildCommands(context: PluginContext, target: Target) throws -> [Command] {
    guard let module = target.sourceModule else { return [] }
    let sources = module.sourceFiles(withSuffix: "swift").map(\.url)
    guard !sources.isEmpty else { return [] }
    return [
      .buildCommand(
        displayName: "ciderui-lint \(target.name)",
        executable: try context.tool(named: "ciderui-lint").url,
        arguments: sources.map(\.path), inputFiles: sources, outputFiles: [])
    ]
  }
}
