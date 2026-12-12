import Testing

// An exit test's trap names its `#expect` line: the macro moves the body into a function of its own.

func standardError(of result: ExitTest.Result?) -> String {
  String(decoding: result?.standardErrorContent ?? [], as: UTF8.self)
}
