import Foundation
import PackagePlugin

/// Decision 104. A test target is read for a `cui-` name the kit does not write alone, as a test compares the kit's
/// markup with its names; it reads no target it depends on, as a class a test's helper holds draws nothing in a page.
@main
struct CiderLint: BuildToolPlugin {
  func createBuildCommands(context: PluginContext, target: Target) throws -> [Command] {
    guard let module = target.sourceModule else { return [] }
    let sources = module.sourceFiles(withSuffix: "swift").map(\.url)
    guard !sources.isEmpty else { return [] }
    var options = ["--tests"]
    var inputs = sources
    if module.kind != .test {
      let files = dependencyFiles(of: module, in: context.package)
      // In a file of its own, as the paths of all a site depends on may be more than a command line holds. Written only
      // where it changes, as an input written anew runs the command again.
      let list = context.pluginWorkDirectoryURL.appending(path: "dependencies.txt")
      let listed = files.map { "\($0.target)\t\($0.fetchedPackage)\t\($0.file.path)\n" }.joined()
      if (try? String(contentsOf: list, encoding: .utf8)) != listed {
        try listed.write(to: list, atomically: true, encoding: .utf8)
      }
      options = ["--target", target.name, "--dependencies", list.path]
      inputs += [list] + files.map(\.file)
    }
    return [
      .buildCommand(
        displayName: "ciderui-lint \(target.name)",
        executable: try context.tool(named: "ciderui-lint").url,
        arguments: options + sources.map(\.path),
        inputFiles: inputs,
        outputFiles: [])
    ]
  }
}

/// A Swift file of a target depended on, a line of the list `DependencyFile` (Sources/CiderLintRules) reads.
/// `fetchedPackage` is the id of the package SwiftPM fetched it with, and empty where the site holds the file: a target
/// of its own package, or of one it names by path.
private struct ListedFile {
  let target: String
  let fetchedPackage: String
  let file: URL
}

/// The Swift files of each target the module depends on, directly or not, but those of the kit, of TypedHTML, and of a
/// target that reaches the kit, which is to take CiderLint itself. A fetched target that does not reach TypedHTML is left
/// out too: it can make no `Class`, and the site could not mend a word there that is no class.
private func dependencyFiles(
  of module: any SourceModuleTarget, in site: Package
) -> [ListedFile] {
  let packages = packages(from: site)
  let kit = targetIDs(ofThePackageHolding: "CiderSite", in: packages)
  let typedHTML = targetIDs(ofThePackageHolding: "TypedHTML", in: packages)
  var fetchedPackages: [Target.ID: Package.ID] = [:]
  for package in packages where isFetched(package) {
    for target in package.targets { fetchedPackages[target.id] = package.id }
  }
  return module.recursiveTargetDependencies.compactMap(\.sourceModule).flatMap { target in
    let reached = Set(target.recursiveTargetDependencies.map(\.id))
    let fetchedPackage = fetchedPackages[target.id]
    guard !kit.contains(target.id), !typedHTML.contains(target.id), reached.isDisjoint(with: kit),
      fetchedPackage == nil || !reached.isDisjoint(with: typedHTML)
    else { return [ListedFile]() }
    return target.sourceFiles(withSuffix: "swift").map {
      ListedFile(target: target.name, fetchedPackage: fetchedPackage ?? "", file: $0.url)
    }
  }
}

/// The site's package and each it depends on, directly or not, once each.
private func packages(from site: Package) -> [Package] {
  var found = [site]
  var ids: Set<Package.ID> = [site.id]
  var next = 0
  while next < found.count {
    for package in found[next].dependencies.map(\.package) where ids.insert(package.id).inserted {
      found.append(package)
    }
    next += 1
  }
  return found
}

private func targetIDs(ofThePackageHolding target: String, in packages: [Package]) -> Set<Target.ID>
{
  Set(
    packages.filter { $0.targets.contains { $0.name == target } }.flatMap(\.targets).map(\.id))
}

private func isFetched(_ package: Package) -> Bool {
  switch package.origin {
  case .root, .local: false
  case .repository, .registry: true
  @unknown default: true
  }
}
