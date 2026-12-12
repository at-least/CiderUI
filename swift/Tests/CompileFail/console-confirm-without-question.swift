// error: a ConsoleConfirm holds its question: ConsoleConfirm(question: "Delete job 12?", action: …), which ConsoleButton(hx:confirm:) and ConsoleForm(hx:confirm:children:) write as hx-confirm: leave confirm: out of the Hx
import CiderConsole

let ask = ConsoleConfirm(action: "Delete")
