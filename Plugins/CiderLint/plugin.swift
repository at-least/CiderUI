import PackagePlugin

/// Decision 104. A test target is read for a `cui-` name the kit does not write alone, as a test compares the kit's
/// markup with its names.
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
        arguments: (module.kind == .test ? ["--tests"] : []) + sources.map(\.path),
        inputFiles: sources,
        outputFiles: [])
    ]
  }
}
