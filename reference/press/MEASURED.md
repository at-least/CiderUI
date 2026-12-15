# A held finger on an iPhone, measured

Does apple.com draw a pressed look under a finger held on its pill buttons in Safari on an iPhone? Safari on iOS draws `:active` under a held finger only on a page that listens for touches, and the kit writes no script (decision 11).

`node reference/press/ios.ts --write` read it on 2026-12-11 in Safari 27.2 on the iOS 27.2 simulator's iPhone (the checkout's own device), through safaridriver's touch actions, not on a device: `ios-records.ts`. Each target, on its page loaded anew three times, read at rest, 300ms into a finger held on its middle, and after the finger lifts; `ios.test.ts` holds the record to what follows. `ios.ts` now also stores how long each finger was down before its held read (`heldMs`, from just before the finger goes down to just after the read), the span the iPhone's touch press is judged within; this record was read before that and holds none, so the touch press is refused, naming the reading to take, until it is read again.

- **The control**, a button red while `:active`: on a page with `ontouchstart=""` on its body, red under the finger every time; on one with none, never.
- **apple.com's home page**, its hero's two pills: never `:active` under the finger, but `:hover`, drawing their hover's fill (`rgb(0, 118, 223)`, the secondary pill filled with it), which stays after the lift: apple.com's hover is not behind `(hover: hover)`, and the kit's is (rule 5). Its dark tile's two pills, each the element at the finger's point, matched neither `:hover` nor `:active` and drew nothing.
- **apple.com's store**, its pills (their classes injected, as `probe.ts` reads them): the same as the dark tile's.
- **Handlers**: no `ontouchstart`, `-end` or `-move` on either page's window, document or body. A listener added by `addEventListener` cannot be seen from the page; the press's `:active` is that evidence.

So the kit, drawing no `:active` under a finger on an iPhone, matches apple.com's press there; what apple.com draws instead is its sticky hover, which the kit leaves out by rule 5. The iPhone's run (`npm run safari -- --ios`) reads a finger's press as the target at rest, citing this record.
