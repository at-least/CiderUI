// error: 'all' is unavailable: the faces are Font.servedFiles, each a path and its response: a route sends file.response(acceptEncoding).headers and .body at file.path
import CiderFonts

let paths = Font.all.map(\.path)
