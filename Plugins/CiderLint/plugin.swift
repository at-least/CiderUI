import PackagePlugin

/// Decision 104. Of the `cui-` names of a test target only one the kit does not write is refused, as a test compares the
/// kit's markup with its names; it reads no target it depends on, as a class a test's helper holds draws nothing in a page.
@main
struct CiderLint: BuildToolPlugin {
  func createBuildCommands(context: PluginContext, target: Target) throws -> [Command] {
    guard let module = target.sourceModule else { return [] }
    let sources = module.sourceFiles(withSuffix: "swift").map(\.url)
    guard !sources.isEmpty else { return [] }
    var arguments = (module.kind == .test ? ["--tests"] : []) + sources.map(\.path)
    var inputs = sources
    if module.kind != .test {
      for dependency in dependenciesWithoutTheKit(of: module, in: context.package) {
        let files = dependency.sourceFiles(withSuffix: "swift").map(\.url)
        // One in C has none, and ciderui-lint refuses a dependency of which it is given no file.
        guard !files.isEmpty else { continue }
        arguments += ["--dependency", named(dependency), named(module)] + files.map(\.path)
        inputs += files
      }
    }
    return [
      .buildCommand(
        displayName: "ciderui-lint \(target.name)",
        executable: try context.tool(named: "ciderui-lint").url,
        arguments: arguments,
        inputFiles: inputs,
        outputFiles: [])
    ]
  }
}

/// SwiftPM lets a target's name begin with "-", which ciderui-lint reads as an option; its module's name begins with "_"
/// there.
private func named(_ target: any SourceModuleTarget) -> String {
  target.name.hasPrefix("-") ? target.moduleName : target.name
}

/// The targets the module depends on, directly or not, that take TypedHTML, directly or not, as another names no `Class`
/// and only a generic of its own gives one, and whose files the site holds, in its own package or in one it names by
/// path; but those of the kit and those that reach it, which are to take CiderLint themselves.
private func dependenciesWithoutTheKit(
  of module: any SourceModuleTarget, in site: Package
) -> [any SourceModuleTarget] {
  var held: Set<Target.ID> = []
  var seen: Set<Package.ID> = []
  var left = [site]
  while let package = left.popLast() {
    guard isHeld(package), seen.insert(package.id).inserted else { continue }
    held.formUnion(package.targets.map(\.id))
    left += package.dependencies.map(\.package)
  }
  // The site depends on the kit's package directly, as it takes this plugin from it.
  let kit = Set(
    site.dependencies.map(\.package.targets).filter { $0.contains { $0.name == "CiderSite" } }
      .joined().map(\.id))
  return module.recursiveTargetDependencies.compactMap(\.sourceModule).filter {
    let reached = $0.recursiveTargetDependencies
    return held.contains($0.id) && !kit.contains($0.id) && kit.isDisjoint(with: reached.map(\.id))
      && reached.contains { $0.name == "TypedHTML" }
  }
}

private func isHeld(_ package: Package) -> Bool {
  switch package.origin {
  case .root, .local: true
  case .repository, .registry: false
  @unknown default: false
  }
}
