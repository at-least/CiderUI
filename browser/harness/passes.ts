// The states a sweep reads an example in: the page as it comes at each width, then at each with what is closed in it there
// opened, which nothing closes again but a box that shows nothing at the next. A width at which nothing stands opened has
// the first alone, as the second would read the same page.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Driver } from "./driver.ts";
import { settle } from "./input.ts";
import { root } from "./parts.ts";
import { defaultHeight } from "./plan.ts";

export interface Pass {
  readonly width: number;
  readonly opened: boolean;
}

// a desktop's and a phone's, where a sheet's buttons show and a row of tabs scrolls
export const sweepWidths = [1200, 390] as const;

export const passName = ({ width, opened }: Pass): string =>
  `${String(width)}px ${opened ? "with everything opened" : "as the page comes"}`;

// what openEverything opened, data-cui-opened its mark on what a checked box shows and on the box's labels, which may be
// drawn otherwise beside it
export const openedParts = ":popover-open, details[open], [data-cui-opened]";

// the kit's script that fills the page's confirm dialog (decision 135), which openEverything runs in the page
export const confirmScript = readFileSync(join(root, "dist", "console-confirm.js"), "utf8");

// The confirm dialog is written with no question and its action hidden, so it is asked first, as htmx asks it of the
// page's first element that confirms, and the kit's script fills it; closed again, it is opened as any other dialog. A
// popover shown as manual closes no other, and a dialog shown as one is in the top layer, as
// showModal() draws it, with the page beside it still read. It has `open`, as showModal() sets it, and is not :modal,
// whose rules no sweep reads. A details' name is dropped, so its group opens whole. A checkbox stays checked where that
// shows words or a control that were not drawn, which the page's width may decide (a footer's list), so one kept so is
// asked again at the next; a radio is left as it is, as one of a group would close what another opened
export function openEverything(script: string): void {
  const confirms = document.querySelectorAll("dialog[data-confirm-dialog]").length;
  if (confirms > 1) {
    throw new Error(
      `${String(confirms)} confirm dialogs on one page, whose script opens the first alone (decision 135): write one, by ConsolePage(confirmDialog:)`,
    );
  }
  const dialog = document.querySelector<HTMLDialogElement>("dialog[data-confirm-dialog]:not([open])");
  if (dialog !== null) {
    const asker = document.querySelector("[hx-confirm][data-confirm-action]");
    if (asker === null) {
      throw new Error("a confirm dialog that nothing asks through: write an element with a ConsoleConfirm beside it");
    }
    if (document.head.querySelector("[data-cui-confirm-script]") === null) {
      const run = document.createElement("script");
      run.setAttribute("data-cui-confirm-script", "");
      run.textContent = script;
      document.head.append(run);
    }
    const question = asker.getAttribute("hx-confirm");
    document.dispatchEvent(new CustomEvent("htmx:confirm", { detail: { elt: asker, question }, cancelable: true }));
    if (!dialog.open) {
      throw new Error(
        "the kit's script did not open the confirm dialog that it was asked through (dist/console-confirm.js)",
      );
    }
    dialog.close();
  }
  for (const shown of document.querySelectorAll<HTMLElement>("[popover]:not(:popover-open), dialog:not([open])")) {
    shown.popover = "manual";
    shown.showPopover();
    if (shown instanceof HTMLDialogElement) {
      shown.setAttribute("open", "");
    }
  }
  for (const details of document.querySelectorAll("details")) {
    details.removeAttribute("name");
    details.open = true;
  }
  const isDrawn = (e: Element): boolean => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  for (const marked of document.querySelectorAll("[data-cui-opened]")) {
    marked.removeAttribute("data-cui-opened");
  }
  // what it changes is drawn at once, where a transition would draw it a while later
  const check = (box: HTMLInputElement, checked: boolean): void => {
    box.checked = checked;
    for (const running of document.getAnimations()) {
      if (running instanceof CSSTransition) {
        running.finish();
      }
    }
  };
  const asked = "input[type=checkbox]:not(:checked, :disabled), [data-cui-opener]";
  for (const box of document.querySelectorAll<HTMLInputElement>(asked)) {
    check(box, false);
    box.removeAttribute("data-cui-opener");
    const closed = [...document.body.querySelectorAll("*")].filter((e) => !isDrawn(e));
    check(box, true);
    const shown = new Set(closed.filter(isDrawn));
    const holding = [...shown].filter(
      (e) =>
        !(e.parentElement !== null && shown.has(e.parentElement)) &&
        (/\S/.test(e.textContent) || e.matches("a, button, input") || e.querySelector("a, button, input") !== null),
    );
    if (holding.length === 0) {
      check(box, false);
      continue;
    }
    box.setAttribute("data-cui-opener", "");
    for (const e of [...holding, ...(box.labels ?? [])]) {
      e.setAttribute("data-cui-opened", "");
    }
  }
}

const holds = (selector: string): boolean => document.querySelector(selector) !== null;

export async function eachPass(
  driver: Driver,
  widths: readonly number[],
  read: (pass: Pass) => Promise<void>,
): Promise<void> {
  for (const opened of [false, true]) {
    for (const width of widths) {
      await driver.resize(width, defaultHeight);
      if (opened) {
        await driver.evaluate(openEverything, confirmScript);
        if (!(await driver.evaluate(holds, openedParts))) {
          continue;
        }
      }
      await settle(driver);
      await read({ width, opened });
    }
  }
}
