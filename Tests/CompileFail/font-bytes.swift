// error: 'bytes' is unavailable: a face is a file of Font.servedFiles: its bytes are file.response(acceptEncoding).body
import CiderFonts

func body(of font: Font) -> [UInt8] { font.bytes }
