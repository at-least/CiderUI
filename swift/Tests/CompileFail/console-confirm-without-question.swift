// error: a ConsoleConfirm holds its question: ConsoleConfirm(question: "Delete job 12?", action: …), which ConsoleButton(hx:confirm:), or confirm.hx(_:) on a form's Hx, writes as hx-confirm: leave confirm: out of the Hx
import CiderConsole

let ask = ConsoleConfirm(action: "Delete")
