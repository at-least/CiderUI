// both drivers send an argument as JSON, so tsc refuses a value JSON would change (undefined inside an object, a Map, NaN)
export type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

export interface Driver {
  // fn's source alone is sent: every function it calls is inside it
  evaluate: <A extends Json | undefined, R>(fn: (arg: A) => R | Promise<R>, arg: A) => Promise<R>;
  // Safari on the iPhone keeps :hover on the element a finger last tapped until another is tapped
  readonly stickyHover: boolean;
  // the longest a held press may be down before its read and still stand for the press record, or why the record
  // gives none; null where no bound applies. Safari on the iPhone draws :active under a finger held longer, as a long
  // press, at a moment that varies
  readonly pressBound: PressBound | null;
  // milliseconds by the clock a held press is timed with against pressBound, from any start, never running backwards
  now: () => number;
  hover: (selector: string) => Promise<void>;
  click: (selector: string) => Promise<void>;
  down: () => Promise<void>;
  up: () => Promise<void>;
  move: (x: number, y: number) => Promise<void>;
  // Tab stops on links too, in every driver
  key: (key: "Tab" | "Escape") => Promise<void>;
  resize: (width: number, height: number) => Promise<void>;
}

// thrown by resize where the screen holds no window of the size: nothing is read at that width, which is no failure of
// the part's
export class WindowRefused extends Error {}

export type PressBound = { readonly ms: number } | { readonly missing: string };

export function call<A extends Json | undefined, R>(fn: (arg: A) => R | Promise<R>, arg: A): string {
  return `(${fn.toString()})(${arg === undefined ? "" : JSON.stringify(arg)})`;
}

declare global {
  interface Window {
    cuiCancelClicks?: boolean;
  }
}

// Each function below runs in the page whole: a driver sends its source alone.

// so a press released on a link follows nothing
export function listenForCancelledClicks(): void {
  window.cuiCancelClicks = false;
  addEventListener(
    "click",
    (event) => {
      if (window.cuiCancelClicks === true) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
}

export function cancelClicks(on: boolean): void {
  if (window.cuiCancelClicks === undefined) {
    throw new Error(
      "cancelClicks before listenForCancelledClicks: a page is made ready (run.ts's ready) before a press",
    );
  }
  window.cuiCancelClicks = on;
}

export async function failedFaces(): Promise<string[]> {
  return document.fonts.ready.then((faces) =>
    [...faces]
      .filter((face) => face.status === "error")
      .map((face) => [face.family, face.style, face.weight, face.unicodeRange].join(" ")),
  );
}

export function matchesMedia(query: string): boolean {
  return matchMedia(query).matches;
}

export async function settleFrames(): Promise<void> {
  const frames = async (): Promise<void> =>
    new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
    });
  await frames();
  const running = document
    .getAnimations()
    .filter((a) => a.playState === "running" && a.effect?.getComputedTiming().endTime !== Infinity);
  await Promise.all(
    running.map(async (a) =>
      a.finished.catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          throw error;
        }
      }),
    ),
  );
  await frames();
}

export function markTabStart(): void {
  const mark = document.createElement("span");
  mark.id = "cui-tab-start";
  mark.tabIndex = -1;
  document.body.prepend(mark);
  mark.focus();
}

export function dropTabMark(): void {
  document.getElementById("cui-tab-start")?.remove();
}

export function focused(selector: string): boolean {
  return document.activeElement === document.querySelector(selector);
}

export function blurFocus(): void {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

export function bareCorner(): [number, number] {
  const corners: [number, number][] = [
    [0, innerHeight - 1],
    [innerWidth - 1, innerHeight - 1],
    [innerWidth - 1, 0],
    [0, 0],
  ];
  const bare = corners.find(([cx, cy]) => {
    const found = document.elementFromPoint(cx, cy);
    return found === null || found === document.documentElement || found === document.body;
  });
  return bare ?? corners[0] ?? [0, 0];
}

// a top-layer sheet and what holds it are left out: they fill every corner, so a resting pointer hovers them anyway
export function hoveredParts(): string[] {
  return [...document.querySelectorAll(":hover")]
    .filter((el) => el !== document.documentElement && el !== document.body)
    .filter((el) => !el.matches(":modal, :popover-open") && el.querySelector(":modal, :popover-open") === null)
    .filter((el) => [...el.classList].some((name) => name.startsWith("cui-")))
    .map((el) => [el.tagName.toLowerCase(), ...el.classList].join("."));
}

// armed before the last input: the change it makes (an attribute, a node, a toggle, a control's value) holds what it
// starts at its first frame in the task that made it, before any frame can run it on, however late the input returns
export function holdAnimationsOnChange(): void {
  const hold = (): void => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
  };
  new MutationObserver(hold).observe(document, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
  });
  for (const type of ["toggle", "input", "change"]) {
    document.addEventListener(type, hold, true);
  }
}

export function holdAnimations(): void {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = 0;
  }
}

export function setIndeterminate(selector: string): void {
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLInputElement && el.type === "checkbox")) {
    throw new Error("indeterminate is a checkbox's: the selector found another element");
  }
  el.indeterminate = true;
}

// where Playwright's hover lands
export function centerScrolledIntoView(selector: string): [number, number] {
  const el = document.querySelector(selector);
  if (el === null) {
    throw new Error(`no element for ${selector}`);
  }
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
  const box = el.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}
