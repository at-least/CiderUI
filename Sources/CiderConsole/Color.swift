public enum ConsoleColor: Sendable {
  case info
  case success
  case warning
  case error

  var value: String {
    switch self {
    case .info: "info"
    case .success: "success"
    case .warning: "warning"
    case .error: "error"
    }
  }
}
