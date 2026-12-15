// error: 'cacheControl' is unavailable: a response carries its headers: a route sends file.response(acceptEncoding).headers of each file in Font.servedFiles
import CiderFonts

let header = ("Cache-Control", Font.cacheControl)
