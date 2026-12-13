// error: the confirm dialog and its script are the kit's: ConsolePage(confirmDialog: ConsoleConfirmDialog(cancel:)) writes both
import CiderConsole

let dialog = ConsoleDialog(
  scriptTitledID: "confirm", action: ConsoleButton(label: "Cancel", action: .submit()))
