import CiderConsole
import CiderFonts
import CiderSite

let servedFiles =
  SiteStylesheet.servedFiles + ConsoleStylesheet.servedFiles + ConsoleConfirmScript.servedFiles
  + Font.servedFiles

func response(path: String, acceptEncoding: String?) -> (
  headers: [(name: String, value: String)], body: [UInt8]
)? {
  servedFiles.first { $0.path == path }?.response(acceptEncoding)
}
