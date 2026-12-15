# A held finger on an iPhone, measured

Does apple.com draw a pressed look under a finger held on its pill buttons in Safari on an iPhone? Safari on iOS draws `:active` under a held finger only on a page that listens for touches, and the kit writes no script (decision 11).

`node reference/press/ios.ts --write` read it on 2026-12-16 in Safari 27.2 on the iOS 27.2 simulator's iPhone (a device `gate simulator` made for the run), through safaridriver's touch actions, not on a device: `ios-records.ts`. Each target, on its page loaded anew three times, read at rest, 300ms into a finger held on its middle, and after the finger lifts; `ios.test.ts` holds the record to what follows. Each reading also holds how long its finger was down before its held read (`heldMs`, from just before the finger goes down to just after the read): the longest of apple.com's is the span the iPhone's touch press is judged within (`browser/safari/safari.ts`'s `recordedPressBound`).

- **The control**, a button red while `:active`: on a page with `ontouchstart=""` on its body, red under the finger every time; on one with none, never.
- **apple.com's home page**, its hero's two pills and its dark tile's two: never `:active` and never `:hover` under the finger, each the element at the finger's point, drawing what they draw at rest, held and after the lift. The record of 2026-12-11 had the hero's pills match `:hover` there and draw their hover's fill (`rgb(0, 118, 223)`), which stayed after the lift; on 2026-12-16 the control's button still matched `:hover` after the lift on both its pages, and under the finger on the page with `ontouchstart`, on a device `gate simulator` made for the run where the earlier record's was the checkout's own.
- **apple.com's store**, its pills (their classes injected, as `probe.ts` reads them): the same as the home page's.
- **Handlers**: no `ontouchstart`, `-end` or `-move` on either page's window, document or body. A listener added by `addEventListener` cannot be seen from the page; the press's `:active` is that evidence.

So the kit, drawing no `:active` under a finger on an iPhone, matches apple.com's press there, which draws nothing; the kit's hover stays behind `(hover: hover)` (rule 5). The iPhone's run (`npm run safari -- --ios`) reads a finger's press as the target at rest, citing this record.
