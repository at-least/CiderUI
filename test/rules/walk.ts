// Tab passes over a radio of a group (arrow keys reach it), so it is focused after the Tab walk; Chromium puts a scroll
// box with nothing to focus inside in the tab order, an element no selector names, read as a stop
import type { Driver } from "../harness/driver.ts";
import { dropTabMark, markTabStart } from "../harness/driver.ts";

const keyboardReachable =
  'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

export interface Stop {
  readonly index: number;
  readonly name: string;
  readonly own: readonly string[];
}

// a type, not an interface: an argument sent to the page is Json (driver.ts)
type Marking = { readonly selector: string; readonly focusedAt: number | null };

function mark({ selector, focusedAt }: Marking): Stop[] {
  const stop = (e: Element, index: number): Stop => {
    e.setAttribute("data-cui-stop", String(index));
    const said = ["data-variant", "data-size", "aria-current", "aria-invalid"]
      .filter((a) => e.hasAttribute(a))
      .map((a) => `[${a}=${e.getAttribute(a) ?? ""}]`);
    return { index, name: [e.tagName.toLowerCase(), ...e.classList].join(".") + said.join(""), own: [...e.classList] };
  };
  if (focusedAt !== null) {
    const active = document.activeElement;
    if (active === null) {
      throw new Error("nothing has focus to mark");
    }
    return [stop(active, focusedAt)];
  }
  // a scroller an earlier walk marked is marked again when it is reached
  for (const marked of document.querySelectorAll("[data-cui-stop]")) {
    marked.removeAttribute("data-cui-stop");
  }
  return [...document.body.querySelectorAll(selector)].map(stop);
}

// the page's body having focus is nothing
type Focused =
  | { readonly on: "nothing" }
  | { readonly on: "unmarked"; readonly visible: boolean }
  | { readonly on: "stop"; readonly index: number; readonly visible: boolean };

function focusedStop(): Focused {
  const active = document.activeElement;
  if (active === null || active === document.body) {
    return { on: "nothing" };
  }
  const index = active.getAttribute("data-cui-stop");
  const visible = active.matches(":focus-visible");
  return index === null ? { on: "unmarked", visible } : { on: "stop", index: Number(index), visible };
}

function whyNoFocus(index: number): string {
  const e = document.querySelector(`[data-cui-stop="${String(index)}"]`);
  if (!(e instanceof HTMLElement)) {
    return "gone";
  }
  if (e.matches(":disabled")) {
    return "disabled";
  }
  // HTML's hidden says the page keeps it out until a script shows it (the confirm dialog's action, decision 135)
  if (e.closest("[hidden]") !== null) {
    return "hidden";
  }
  if (e.getClientRects().length === 0 || !e.checkVisibility({ visibilityProperty: true })) {
    return "not drawn";
  }
  return "";
}

function focusStop(index: number): void {
  const e = document.querySelector(`[data-cui-stop="${String(index)}"]`);
  if (e instanceof HTMLElement) {
    e.focus();
  }
}

// a popover shown as manual closes no other; a details' name dropped, so its group opens whole
export function openEverything(): void {
  for (const shown of document.querySelectorAll<HTMLElement>("[popover]")) {
    shown.popover = "manual";
    shown.showPopover();
  }
  for (const dialog of document.querySelectorAll("dialog")) {
    if (!dialog.open) {
      dialog.show();
    }
  }
  for (const details of document.querySelectorAll("details")) {
    details.removeAttribute("name");
    details.open = true;
  }
}

export interface Unread {
  readonly stop: Stop;
  readonly why: string;
}

interface Walk {
  readonly read: readonly Stop[];
  readonly unread: readonly Unread[];
  readonly reachedUnnamed: readonly Stop[];
}

export async function walk(
  driver: Driver,
  read: (stop: Stop) => Promise<void>,
  wanted: (stop: Stop) => boolean = () => true,
): Promise<Walk> {
  const stops = await driver.evaluate(mark, { selector: keyboardReachable, focusedAt: null });
  const named = stops.length;
  const done = new Set<number>();
  const visit = async (index: number, how: string): Promise<void> => {
    const now = await driver.evaluate(focusedStop, undefined);
    const stop = stops[index];
    if (now.on !== "stop" || now.index !== index || stop === undefined) {
      throw new Error(
        `${how} focused ${now.on === "stop" ? `stop ${String(now.index)}` : now.on}, want stop ${String(index)}`,
      );
    }
    if (!now.visible) {
      throw new Error(`${stop.name}, focused by ${how}, does not match :focus-visible`);
    }
    if (wanted(stop)) {
      await read(stop);
    }
    done.add(index);
  };
  await driver.evaluate(markTabStart, undefined);
  for (let press = 0; press <= stops.length; press++) {
    await driver.key("Tab");
    await driver.evaluate(dropTabMark, undefined);
    const now = await driver.evaluate(focusedStop, undefined);
    if (now.on === "nothing" || (now.on === "stop" && done.has(now.index))) {
      break;
    }
    if (now.on === "unmarked") {
      stops.push(...(await driver.evaluate(mark, { selector: keyboardReachable, focusedAt: stops.length })));
    }
    await visit(now.on === "stop" ? now.index : stops.length - 1, "Tab");
  }
  const unread: Unread[] = [];
  for (const stop of stops.filter((one) => !done.has(one.index) && wanted(one))) {
    const why = await driver.evaluate(whyNoFocus, stop.index);
    if (why !== "") {
      unread.push({ stop, why });
      continue;
    }
    await driver.evaluate(focusStop, stop.index);
    await visit(stop.index, "focus() after Tab");
  }
  return {
    read: stops.filter((stop) => done.has(stop.index) && wanted(stop)),
    unread,
    reachedUnnamed: stops.slice(named),
  };
}

// a disabled stop's focus is never drawn, nor a hidden one's
export const neverFocused = (unread: Unread): boolean => unread.why === "disabled" || unread.why === "hidden";
