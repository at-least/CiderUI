# Touch targets

Is every control a finger presses big enough? The HIG's control sizes (Accessibility, Mobility, read 2026-10-29 from developer.apple.com's JSON for the page): on iOS 44x44pt by default, 28x28pt at least; on macOS 28x28pt, 20x20pt at least. App Store Connect's toolkit draws its controls 30px whatever the screen (its tokens name no larger control on its mobile page scale: the whole record of them, asc's results/tokens.go, is in git history at 66eef66f).

`browser/touch/touch.spec.ts` hit-tests the target of each control in every component's example on a 390px touch screen in Chromium (its comments hold the method), as the page comes and with what is closed opened (`browser/harness/passes.ts`), and fails while one is under 44pt or is drawn in neither, naming each. The sizes, and which verdict fails, stand in `browser/touch/verdict.ts`; no control is let off.

Of the controls named below, the chips, hint, radio, head, sort links, small field and appearance choice are gone (DESIGN.md decisions 27, 31, 36 and 40), and the gallery, local nav and swatches (decision 33); the counts are of their dates.

```sh
npm run pw -- browser/touch --project=chromium     # a step of the gate: each control under 44pt, a line
```

Every control's line, the ones at 44pt too, is an annotation of its example's test in the run's JSON report (`browser/harness/environment.ts`'s `reportFile`), in the directory the run's last line names.

## What it showed (Chromium 151, 2026-10-29)

On a touch screen a button of any size, a chip that is a link, a remove ×, a sort link: a transparent `::after` 44px at least each way, round it (the hint's way, apple.com's modal's close button's); a checkbox's transparent input 44px square on its 15px box; a radio's label 44px tall at least (not a larger target round it: stacked 12px apart, one reached the radio above); from 2026-10-31 a checkbox's `<label>` 44px tall at least too and a disclosure's line 44px each way, for the same reason (stacked 12px and 15px apart, the next one's target reached 14px into the checkbox above and 12px toward the summary above, and an opened summary's into its content; `browser/touch/` then: 0 under 28pt). Under 28pt: the links in running text (17px, exempt as text is: WCAG 2.5.8's inline exception), the small field (`data-size="sm"`, a page's choice), and the skip link while hidden (clipped, `clip-path: inset(50%)`, which clips its target's hits too).

Left between 28 and 44pt, at the HIG's minimum and App Store Connect's own size: the tabs (30px; an underlined row on a phone scrolls sideways, and its scroll box would clip a target drawn outside it), the fields (30px), the menu's items (37px).

## Every control at 44pt (Chromium 151, 2026-11-01)

Every console control is held to the HIG's 44pt default on a touch screen. A control's computed `::after` size reads a target that a neighbour's target or a scroll box can cut: hit-tested, 86 controls were under 44pt, buttons that drew a 44px target among them (30px buttons 8px apart, 38px from center to center: each one's target covered its neighbour's, 36.5px left of it). A target drawn round a control cannot hold 44pt where controls sit closer than that, nor a tab in its scrolling row, nor a field (an `<input>` draws no `::after`): on a touch screen the control itself is drawn 44px at least each way, every size but xl (50px): a button, a tab (a pill's corners 22px), a field and a file field, a menu item, a chip that is a link or holds a remove × and the × at its end, an appearance choice's width (its height a target round it), the hint (its circle where it was), the head's name. A table cell holding a checkbox takes 14.5px either side for its input's 44px. Then: 126 controls, 0 under 44pt.

## Labels, links in text, and the other sets (Chromium 151, 2026-11-01)

A control's target counts every label it has, so a hidden toggle is read at its chevron's label and a field under its floating label at either. A link in a sentence, one with a letter or a digit beside it outside every link and control (an article's, a footnote mark's), is listed `text`, not counted: WCAG 2.5.8's inline exception. A closed `<details>` is opened and what it holds is read, as is everything `openEverything` (`browser/harness/passes.ts`) opens; which controls are left out, `readTargets` and `leftUnread` in `browser/touch/touch.spec.ts` say. Then the site's controls under 44pt, at apple.com's own sizes, grew on a touch screen too: the footer's directory and legal links, section titles and locale; the gallery's paddles, and its dots' row with room for each dot's target (the dots drawn as before); the local nav's title and menu button (its chevron where it was); the swatches, with room round each ring. Every set is in the gate: site 121 controls, the console 123, 0 under 44pt (2026-11-04).
