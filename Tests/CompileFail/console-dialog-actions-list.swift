// error: ConsoleDialog takes action: the first and otherActions: the rest, so it has one at least
import CiderConsole

let dialog = ConsoleDialog(
  id: "confirm", title: "Delete?",
  actions: [
    ConsoleButton(label: "Delete", action: .submit()),
    ConsoleButton(label: "Cancel", action: .submit()),
  ])
