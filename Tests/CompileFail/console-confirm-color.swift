// error: a go-ahead that destroys is destructive: true, written data-confirm-color="error", the one color the dialog's button takes
import CiderConsole

let ask = ConsoleConfirm(question: "Delete job 12?", action: "Delete", color: .error)
