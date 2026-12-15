import PackagePlugin

/// Decision 104. A test target runs nothing: every rule is a `cui-` literal's, and a test compares the kit's markup.
@main
struct CiderLint: BuildToolPlugin {
  func createBuildCommands(context: PluginContext, target: Target) throws -> [Command] {
    guard let module = target.sourceModule, module.kind != .test else { return [] }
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
