import {
  bareCorner,
  type Driver,
  failedFaces,
  listenForCancelledClicks,
  matchesMedia,
  type PressBound,
  WindowRefused,
} from "./driver.ts";
import { give, put, release, settle } from "./input.ts";
import { judge, type Verdict } from "./judge.ts";
import type { Check, PlannedCase, PlannedLook } from "./plan.ts";
import { readValues } from "./read.ts";
import type { Reading } from "./select.ts";
import type { Want, Width } from "./want.ts";

export async function ready(
  driver: Driver,
  options: { readonly touch: boolean; readonly forcedColors: boolean },
): Promise<void> {
  await driver.evaluate(listenForCancelledClicks, undefined);
  const failed = await driver.evaluate(failedFaces, undefined);
  if (failed.length > 0) {
    throw new Error(`font faces did not load: ${failed.join("; ")}`);
  }
  const hover = await driver.evaluate(matchesMedia, "(hover: hover)");
  if (hover === options.touch) {
    throw new Error(`(hover: hover) is ${String(hover)} on a page of touch ${String(options.touch)}`);
  }
  const forced = await driver.evaluate(matchesMedia, "(forced-colors: active)");
  if (forced !== options.forcedColors) {
    throw new Error(`(forced-colors: active) is ${String(forced)} on a page asked for ${String(options.forcedColors)}`);
  }
  // a fresh iPhone's first touches are slow to land (580 and 930 ms seen), so one lands on a bare corner before a press
  // is timed
  if (driver.pressBound !== null) {
    const [x, y] = await driver.evaluate(bareCorner, undefined);
    await driver.move(x, y);
    await driver.down();
    await driver.up();
  }
  await settle(driver);
}

export function checkLabel(part: string, caseName: string, width: Width, check: Check): string {
  const state =
    check.state === undefined
      ? ""
      : ` ${check.state === "focus" ? "focused" : `${check.state}ed`}${check.on === undefined ? "" : ` on ${check.on}`}`;
  return `${part} ${caseName} at ${String(width)}px: ${check.target}${check.pseudo ?? ""}${state}`;
}

interface Opened {
  readonly width: Width;
  readonly steps: ReadonlyMap<Width, readonly Reading[]>;
}

// the window at the first of the case's widths the screen holds, and the steps from there on; each width before it goes to
// `refused`, and all of them where none is held. An input is given at the case's first width, so with that refused none of
// a case that gives one is read
export async function openCase(
  driver: Driver,
  testCase: Pick<PlannedCase, "height" | "inputs">,
  steps: ReadonlyMap<Width, readonly Reading[]>,
  refused: (refusal: WindowRefused) => void,
): Promise<Opened | undefined> {
  const widths = [...steps.keys()];
  for (const [i, width] of widths.entries()) {
    try {
      await driver.resize(width, testCase.height);
      return { width, steps: new Map([...steps].slice(i)) };
    } catch (error) {
      if (!(error instanceof WindowRefused)) {
        throw error;
      }
      refused(error);
      if (testCase.inputs.length > 0) {
        for (const _later of widths.slice(i + 1)) {
          refused(
            new WindowRefused(`the case's inputs are given at ${String(width)}px, its first width: ${error.message}`),
          );
        }
        return undefined;
      }
    }
  }
  return undefined;
}

// a width after the first whose window is refused goes to `refused` and the next width is read; without it, it is thrown
export async function runCase(
  driver: Driver,
  table: Pick<PlannedLook, "part" | "css">,
  testCase: PlannedCase,
  opened: Width,
  steps: ReadonlyMap<Width, readonly Reading[]>,
  judged: (verdict: Verdict) => void,
  refused?: (refusal: WindowRefused) => void,
): Promise<void> {
  await give(driver, testCase.inputs, testCase.firstFrame);
  let at = opened;
  for (const [width, readings] of steps) {
    if (width !== at) {
      try {
        await driver.resize(width, testCase.height);
      } catch (error) {
        if (error instanceof WindowRefused && refused !== undefined) {
          refused(error);
          continue;
        }
        throw error;
      }
      await settle(driver);
      at = width;
    }
    for (const { check, wants, atRest } of readings) {
      const wanted = atRest === undefined ? wants : await restWants(driver, check, wants, atRest);
      const label = checkLabel(table.part, testCase.name, width, check);
      const read = async (): Promise<Verdict> =>
        judge(driver, { label, target: check.target, pseudo: check.pseudo ?? null, wants: wanted, css: table.css });
      if (check.state === "press" && driver.pressBound !== null) {
        judged(await heldPress(driver, check.on ?? check.target, driver.pressBound, label, read));
        continue;
      }
      await put(driver, check.on ?? check.target, check.state);
      judged(await read());
      await release(driver, check.state);
    }
  }
}

// more than one slow press, few enough that a run on an iPhone too slow for any ends soon
const pressTries = 3;

// timed from just before the finger goes down to just after the read, as reference/press/ios.ts times its own: a read
// past the record's span is no answer about the part, so the finger is lifted and the press taken again, and after the
// last the spans are the failure. Which press is judged is by its time alone, never by what it read, and one taken again is
// said
async function heldPress(
  driver: Driver,
  target: string,
  pressBound: PressBound,
  label: string,
  read: () => Promise<Verdict>,
): Promise<Verdict> {
  if ("missing" in pressBound) {
    throw new Error(`${label}: ${pressBound.missing}`);
  }
  const bound = pressBound.ms;
  const spans: number[] = [];
  while (spans.length < pressTries) {
    await driver.hover(target);
    const from = driver.now();
    await driver.down();
    await settle(driver);
    const verdict = await read();
    const span = Math.round(driver.now() - from);
    await release(driver, "press");
    if (span <= bound) {
      return verdict;
    }
    spans.push(span);
    if (spans.length < pressTries) {
      console.error(
        `${label}: press ${String(spans.length)} of at most ${String(pressTries)} was down ${String(span)} ms before its read, past the ${String(bound)} ms the press record was: not judged, taken again`,
      );
    }
  }
  throw new Error(
    `${label}: each press was down ${spans.join(", ")} ms before its read, past the ${String(bound)} ms the press record was, where Safari draws a long press: no answer about the part`,
  );
}

async function restWants(
  driver: Driver,
  check: Check,
  wants: ReadonlyMap<string, Want>,
  reason: string,
): Promise<ReadonlyMap<string, Want>> {
  const read = await driver.evaluate(readValues, {
    selector: check.target,
    pseudo: check.pseudo ?? null,
    props: [...wants.keys()],
  });
  return new Map(
    [...wants.keys()].map((prop) => {
      const value = read[prop];
      if (value === undefined) {
        throw new Error(`${check.target}: ${prop} read nothing at rest`);
      }
      return [prop, { value, source: reason }];
    }),
  );
}
