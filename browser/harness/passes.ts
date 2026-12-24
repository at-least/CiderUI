// The states a sweep reads an example in: the page as it comes at each width, then with what is closed in it opened, which
// nothing closes again. An example that holds nothing closed has the first alone, as the second would read the same page.
import type { Driver } from "./driver.ts";
import { settle } from "./input.ts";
import { defaultHeight } from "./plan.ts";

export interface Pass {
  readonly width: number;
  readonly opened: boolean;
}

// a desktop's and a phone's, where a sheet's buttons show and a row of tabs scrolls
export const sweepWidths = [1200, 390] as const;

export const passName = ({ width, opened }: Pass): string =>
  `${String(width)}px ${opened ? "with everything opened" : "as the page comes"}`;

// what openEverything opened
export const openedParts = ":popover-open, details[open]";

// how many it opened; a popover shown as manual closes no other, and a dialog shown as one is in the top layer, as
// showModal() draws it, with the page beside it still read. It has `open`, as showModal() sets it, and is not :modal,
// whose rules no sweep reads. A details' name is dropped, so its group opens whole
export function openEverything(): number {
  let opened = 0;
  for (const shown of document.querySelectorAll<HTMLElement>("[popover], dialog:not([open])")) {
    shown.popover = "manual";
    shown.showPopover();
    if (shown instanceof HTMLDialogElement) {
      shown.setAttribute("open", "");
    }
    opened += 1;
  }
  for (const details of document.querySelectorAll("details")) {
    details.removeAttribute("name");
    opened += details.open ? 0 : 1;
    details.open = true;
  }
  return opened;
}

export async function eachPass(
  driver: Driver,
  widths: readonly number[],
  read: (pass: Pass) => Promise<void>,
): Promise<void> {
  for (const opened of [false, true]) {
    if (opened && (await driver.evaluate(openEverything, undefined)) === 0) {
      return;
    }
    for (const width of widths) {
      await driver.resize(width, defaultHeight);
      await settle(driver);
      await read({ width, opened });
    }
  }
}
