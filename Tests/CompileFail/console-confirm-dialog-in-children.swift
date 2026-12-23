// error: a confirm dialog is no flow a page places: give it to ConsolePage(confirmDialog:), which writes it with the script that opens it
import CiderConsole

let content = ConsoleContent(title: "Jobs", children: [ConsoleConfirmDialog(cancel: "Cancel")])
