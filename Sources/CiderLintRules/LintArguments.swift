/// What stops a run of ciderui-lint before a file is judged, in the words it prints.
package struct LintUsageError: Error, Equatable {
  package let message: String

  package init(message: String) {
    self.message = message
  }
}

/// The command line the plugin writes (decision 104).
package struct LintArguments: Equatable {
  package enum Mode: Equatable {
    /// A test target's sources, read for a `cui-` name the kit does not write alone.
    case tests
    /// Another target's, with the file that lists those of the targets it depends on, a `DependencyFile` a line.
    case site(target: String, dependencies: String)
  }

  package let mode: Mode
  package let paths: [String]

  package init(_ arguments: [String]) throws(LintUsageError) {
    if arguments.first == "--tests" {
      mode = .tests
      paths = Array(arguments.dropFirst())
    } else if arguments.count >= 4, arguments[0] == "--target", arguments[2] == "--dependencies" {
      mode = .site(target: arguments[1], dependencies: arguments[3])
      paths = Array(arguments.dropFirst(4))
    } else {
      throw LintArguments.usage(arguments)
    }
    if paths.isEmpty || paths.contains(where: { $0.hasPrefix("-") }) {
      throw LintArguments.usage(arguments)
    }
  }

  private static func usage(_ arguments: [String]) -> LintUsageError {
    LintUsageError(
      message:
        "ciderui-lint: given \"\(arguments.joined(separator: " "))\": call ciderui-lint (--tests | --target <target> --dependencies <list>) <path>..., where each line of <list> is \(DependencyFile.form)"
    )
  }
}

/// A target without the kit that the linted one depends on: what a refusal in its sources says of it.
package struct Dependency: Equatable {
  package let target: String
  /// The id of the package SwiftPM fetched it with, and nil where the site holds its files.
  package let fetchedPackage: String?
  /// The target whose run of CiderLint reads it.
  package let dependent: String

  package init(target: String, fetchedPackage: String?, dependent: String) {
    self.target = target
    self.fetchedPackage = fetchedPackage
    self.dependent = dependent
  }
}

/// A line of the list the plugin writes.
package struct DependencyFile: Equatable {
  package let dependency: Dependency
  package let path: String

  static let form =
    "<target>, a tab, the id of the package SwiftPM fetched it with or nothing, a tab, <path>"

  /// `place` is the line's, `<list>:<number>`, for the refusal of one that is written otherwise.
  package init(line: Substring, at place: String, dependent: String) throws(LintUsageError) {
    let fields = line.split(separator: "\t", maxSplits: 2, omittingEmptySubsequences: false)
    guard fields.count == 3, !fields[0].isEmpty, !fields[2].isEmpty else {
      throw LintUsageError(
        message:
          "\(place): error: \"\(line)\": want \(DependencyFile.form), as Plugins/CiderLint/plugin.swift writes it"
      )
    }
    dependency = Dependency(
      target: String(fields[0]), fetchedPackage: fields[1].isEmpty ? nil : String(fields[1]),
      dependent: dependent)
    path = String(fields[2])
  }
}
