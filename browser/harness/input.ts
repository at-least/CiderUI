import {
  bareCorner,
  blurFocus,
  cancelClicks,
  type Driver,
  dropTabMark,
  focused,
  holdAnimations,
  holdAnimationsOnChange,
  hoveredParts,
  markTabStart,
  setIndeterminate,
  settleFrames,
} from "./driver.ts";
import type { Input, State } from "./plan.ts";

// more than any example's controls
const tabLimit = 60;

export async function settle(driver: Driver): Promise<void> {
  await driver.evaluate(settleFrames, undefined);
}

// by Tab, not focus(): a check reads what the keyboard reaches and :focus-visible as the keyboard draws it
export async function focus(driver: Driver, target: string): Promise<number> {
  await driver.evaluate(markTabStart, undefined);
  for (let presses = 1; presses <= tabLimit; presses++) {
    await driver.key("Tab");
    await driver.evaluate(dropTabMark, undefined);
    if (await driver.evaluate(focused, target)) {
      return presses;
    }
  }
  throw new Error(
    `${target} took no focus in ${String(tabLimit)} presses of Tab: is it a control the keyboard reaches?`,
  );
}

export async function put(driver: Driver, target: string, state: State | undefined): Promise<void> {
  if (state === undefined) {
    return;
  }
  if (state === "focus") {
    await focus(driver, target);
  } else {
    await driver.hover(target);
    if (state === "press") {
      await driver.down();
    }
  }
  await settle(driver);
}

// released where it was held: moving off with the button held drags a link, after which WebKit keeps its :active
export async function release(driver: Driver, state: State | undefined): Promise<void> {
  if (state === undefined) {
    return;
  }
  if (state === "focus") {
    await driver.evaluate(blurFocus, undefined);
    await settle(driver);
    return;
  }
  if (state === "press") {
    await driver.evaluate(cancelClicks, true);
    await driver.up();
    await driver.evaluate(cancelClicks, false);
    await driver.evaluate(blurFocus, undefined);
  }
  await rest(driver);
}

// a sticky hover is not counted: no kit rule reads :hover on a touch screen (rule 5)
export async function rest(driver: Driver): Promise<void> {
  const [x, y] = await driver.evaluate(bareCorner, undefined);
  await driver.move(x, y);
  await settle(driver);
  if (driver.stickyHover) {
    return;
  }
  const hovered = await driver.evaluate(hoveredParts, undefined);
  if (hovered.length > 0) {
    throw new Error(
      `the pointer at rest (${String(x)}, ${String(y)}) hovers ${hovered.join(" > ")}: a later check would read it hovered`,
    );
  }
}

export async function give(driver: Driver, inputs: readonly Input[], firstFrame: boolean): Promise<void> {
  for (const [i, input] of inputs.entries()) {
    const last = i === inputs.length - 1;
    if (firstFrame && last) {
      await driver.evaluate(holdAnimationsOnChange, undefined);
    }
    if ("click" in input) {
      await driver.click(input.click);
    } else if ("key" in input) {
      await driver.key(input.key);
    } else {
      await driver.evaluate(setIndeterminate, input.indeterminate);
    }
    if (firstFrame && last) {
      await driver.evaluate(holdAnimations, undefined);
    }
    if ("click" in input) {
      await rest(driver);
    } else {
      await settle(driver);
    }
  }
}
