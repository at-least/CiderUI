import TypedHTML

/// Decision 111.
package enum MainLandmark {
  static let name = "main"
  package static let id: ID = "\(name)"
  package static let href = URLValue("#" + name)
}
