// error: 'cacheControl' is unavailable: a response carries its headers: a route sends file.response(acceptEncoding).headers of each file in SiteStylesheet.servedFiles
import CiderSite

let header = ("Cache-Control", SiteStylesheet.cacheControl)
