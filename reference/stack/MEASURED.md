# The font stack

The probe behind ciderui's font stack, `--cui-font` in `tokens.css`, with the kit's `fonts.css` declaring Inter. The two claims it holds: on Apple's platforms the stack draws the system font and the page never fetches Inter; elsewhere it draws Inter, fetching its Latin face alone.

Why these two names and not `system-ui`: `system-ui` is a font on every platform (Segoe UI, Roboto, Noto Sans), so Inter after it would never be drawn anywhere; `-apple-system` is a font in Safari alone and `BlinkMacSystemFont` in Chrome alone, both SF on Apple's platforms and no font elsewhere (`../tracking/`: each lands on apple.com's widths in its own browser and falls to another font's in the other; the table of its `verify.js`'s runs says how far off each is).

## The result

| browser | fetched by first paint | stack | system-ui | Inter | |
| --- | --- | ---: | ---: | ---: | --- |
| Safari 27.0.1, macOS 27.0.1 | nothing; Inter's 16 faces `unloaded` | 491.896px | 491.896px | 512.845px | the system font |
| Chrome 155.0.8059.80, macOS 27.0.1 | nothing; Inter's 16 faces `unloaded` | 491.906px | 491.906px | 512.859px | the system font |
| Safari 26.5, iOS 26.5 simulator | nothing; Inter's 16 faces `unloaded` | 491.896px | 491.896px | 512.845px | the system font |
| Safari 27.2, iOS 27.2 simulator (2026-12-03) | nothing; Inter's 6 faces `unloaded` | 491.896px | 491.896px | 512.845px | the system font |
| Chromium 151, Linux | `inter-roman-latin.woff2` alone | 512.813px | 504.797px | 512.813px | Inter |
| Firefox 153.0 (Playwright's), Linux | `inter-roman-latin.woff2` alone | 512.817px | 504.617px | 512.817px | Inter |

Measured 2026-10-19 (results/), Firefox on 2026-10-21 (both days in UTC, as the records have them; Playwright's build, Gecko with its automation patched in, in its window on a virtual X display: the Go probe), with the stack before its four Traditional Chinese names after Arial; with them, Chromium 151 on Linux read the same (stack 512.813px, `inter-roman-latin.woff2` alone, 2026-11-06), the others not re-read. Not measured: Firefox on macOS (Playwright's does not run on the Mac over SSH), Windows, Android, a real iPhone.

iOS Safari's text autosizing drew the stack's line 1.31 times as wide (645.435px) until the page had `-webkit-text-size-adjust: 100%`, which Tailwind's preflight (4.3.3) sets on every ciderui page; page.html sets it as the preflight does.

The line is 17px text in the stack; what the page fetched is read two frames and a second after it drew, and Inter is loaded on purpose only after the stack's and `system-ui`'s widths are read.

The probe that read this and its files named above are in git history at 4cb72e89, under `reference/stack/`, but for the record of the iOS 26.5 run, results/ios.json, which is at 67de9b0: 4cb72e89 has the iOS 27.2 run's of 2026-12-03 under that name.
