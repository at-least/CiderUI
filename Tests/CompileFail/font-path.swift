// error: 'path' is unavailable: a face is a file of Font.servedFiles: its route is file.path
import CiderFonts

func route(of font: Font) -> String { font.path }
