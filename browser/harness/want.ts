import { ascReadAgain } from "../../reference/asc/pages.ts";
import type { ApplePage, AscPage, AscTokens, ProbeAt } from "./record.ts";

export interface Want {
  readonly value: string;
  readonly source: string;
  readonly computed?: string;
}

// apple.com's (1600, 1200, 900, 390), one each side of a breakpoint (apple.com's 735 and 834; the console's 640, 735,
// 1023 and 1024; App Store Connect's older look's 1068), App Store Connect's windows (1920, 1440), a small phone's (375)
export const allWidths = [
  1920, 1600, 1440, 1200, 1069, 1068, 1025, 1024, 1023, 900, 834, 833, 736, 735, 734, 641, 640, 390, 375,
] as const;

export type Width = (typeof allWidths)[number];

// not 1600: a case names it where the window's max-width reads otherwise there
export const widths: readonly Width[] = [1200, 900, 390];

// only record(), asc(), tb() and kit() write one, so every value a table wants has its source
const sourced: unique symbol = Symbol("sourced");

export interface Wanted {
  readonly [sourced]: true;
  readonly widths: readonly Width[];
  at: (width: Width) => ReadonlyMap<string, Want>;
}

interface RecordOptions {
  readonly state?: string;
  readonly at?: Partial<Record<Width, number>>;
  readonly as?: Readonly<Record<string, string>>;
}

const textWidths = new Set(["width", "box-width"]);

const ownValue = "kit(reason, { … })";

function readAgain(page: ApplePage): string {
  return page.file.startsWith("reference/apple.com/records/")
    ? `node reference/apple.com/probe.ts ${page.name}, its probes in reference/apple.com/pages/`
    : `the probe that writes ${page.file}`;
}

function held(names: readonly string[]): string {
  return names.length === 0 ? "none" : names.join(", ");
}

// a recorded page drew SF where the image draws Inter: a width is the text's and is no record's
function refuseWidths(call: string, props: readonly string[]): void {
  for (const prop of props) {
    if (textWidths.has(prop)) {
      throw new Error(`${call}: a record reads no width (${prop}): it is the text's: write it ${ownValue}`);
    }
  }
}

// the probe's name is written as a literal: reference/records.ts finds the probes a reader names so
export function record<P extends ApplePage>(
  page: P,
  probe: keyof P["probes"] & string,
  props: readonly string[],
  options: RecordOptions = {},
): Wanted {
  refuseWidths(`record(${page.name}, "${probe}")`, [...props, ...Object.values(options.as ?? {})]);
  return {
    [sourced]: true,
    widths: widthKeys(options.at ?? {}),
    at(width) {
      const recordWidth = options.at?.[width] ?? width;
      const where = `${page.name}:${probe}${options.state === undefined ? "" : `:${options.state}`}`;
      const read = page.probes[probe]?.[recordWidth];
      if (read === undefined) {
        const has = held(Object.keys(page.probes[probe] ?? {}).map((one) => `${one}px`));
        throw new Error(
          `${page.file} has no ${probe} at ${String(recordWidth)}px (it holds ${has}): read a width it holds through the record call's option { at: { ${String(width)}: <that width> } }, read the page again with ${String(recordWidth)} among the probe's widths (${readAgain(page)}), or write the value ${ownValue}`,
        );
      }
      const styles = options.state === undefined ? read.styles : read.states[options.state];
      if (styles === undefined) {
        throw new Error(
          `${page.file} has no ${where} at ${String(recordWidth)}px (its states: ${held(Object.keys(read.states))}): name a state it holds, read the page again with the state among the probe's (${readAgain(page)}), or write the value ${ownValue}`,
        );
      }
      const wants = new Map<string, Want>();
      for (const prop of props) {
        const theirs = options.as?.[prop] ?? prop;
        const value = boxValue(read.box, theirs, options.state) ?? styles[theirs];
        if (value === undefined) {
          throw new Error(
            `${page.file} has no ${theirs} in ${where} at ${String(recordWidth)}px: name a property it holds (the record call's option { as: { "${prop}": <the record's name> } } where the names differ), read the page again with ${theirs} among the probe's props (${readAgain(page)}), or write the value ${ownValue}`,
          );
        }
        const source = `${page.file} ${where} ${theirs} at ${String(recordWidth)}px (${page.browser}, ${page.date.slice(0, 10)})`;
        wants.set(prop, { value, source });
      }
      return wants;
    },
  };
}

// the probe read its box at rest alone
function boxValue(box: ProbeAt["box"], prop: string, state: string | undefined): string | undefined {
  if (!prop.startsWith("box-") || box === undefined || state !== undefined) {
    return undefined;
  }
  const lengths: Record<string, number | undefined> = {
    "box-height": box.height,
    "box-top": box.top,
    "box-left": box.left,
    "box-right": box.left === undefined ? undefined : box.left + box.width,
  };
  const length = lengths[prop];
  return length === undefined ? undefined : `${String(length)}px`;
}

function widthKeys(byWidth: Readonly<Partial<Record<Width, unknown>>>): Width[] {
  return allWidths.filter((width) => width in byWidth);
}

type KitValue = string | Readonly<Partial<Record<Width, string>>>;

export function kit(reason: string, values: Readonly<Record<string, KitValue>>): Wanted {
  if (reason.trim() === "") {
    throw new Error("kit: a value of the kit's own needs its reason");
  }
  // a value read off a page once and copied here says nothing when the page changes; a probe's record does
  const reading = /\bread (?:on )?\d{4}-\d\d-\d\d/.exec(reason)?.[0];
  if (reading !== undefined) {
    throw new Error(
      `kit("${reason}"): "${reading}" is a page's value: add its element and property to that page's probe under reference/, run the probe, and write record(<page>, "<probe>", [${Object.keys(
        values,
      )
        .map((prop) => JSON.stringify(prop))
        .join(", ")}])`,
    );
  }
  // a failing check prints its reason as the rule to keep, and what once was says none
  const past = /\b(?:was|were|had|wrote|drew|took|ran|formerly|previously|no longer|withdrawn)\b/i.exec(reason)?.[0];
  if (past !== undefined) {
    throw new Error(
      `kit("${reason}"): "${past}" tells what once was: say in the present tense what the value is for, and name the decision that has the history, where one has`,
    );
  }
  const props = Object.keys(values);
  return {
    [sourced]: true,
    widths: [...new Set(Object.values(values).flatMap((value) => (typeof value === "string" ? [] : widthKeys(value))))],
    at(width) {
      const wants = new Map<string, Want>();
      for (const prop of props) {
        const value = values[prop];
        const at = typeof value === "string" ? value : value?.[width];
        if (at === undefined) {
          throw new Error(
            `kit("${reason}"): ${prop} has no value at ${String(width)}px: write its value at ${String(width)}, or one string for every width`,
          );
        }
        wants.set(prop, { value: at, source: `kit: ${reason}` });
      }
      return wants;
    },
  };
}

// each the last width of a band (decision 20)
export const consoleSteps: readonly Width[] = [640, 735, 1023, 1024];

// a record read at App Store Connect's desktop window holds a part's own sizes, which do not move with the window
const desktop = 1920;

function band(width: number): number {
  return consoleSteps.filter((step) => step < width).length;
}

function bandName(index: number): string {
  const low = index === 0 ? 0 : (consoleSteps[index - 1] ?? 0) + 1;
  const high = consoleSteps[index];
  if (high === undefined) {
    return `from ${String(low)}px`;
  }
  return low === high ? `at ${String(low)}px` : `from ${String(low)}px to ${String(high)}px`;
}

export function asc<P extends AscPage>(page: P, probe: keyof P["probes"] & string, props: readonly string[]): Wanted {
  refuseWidths(`asc(${page.name}, "${probe}")`, props);
  return {
    [sourced]: true,
    widths: [],
    at(width) {
      const read = band(page.width);
      if (page.width !== desktop && read !== band(width)) {
        throw new Error(
          `asc(${page.name}, "${probe}"): read in a window ${String(page.width)}px wide, a layout the console draws ${bandName(read)} alone, not at ${String(width)}px: move the check to a case of widths ${bandName(read)}, or read ${page.name} again at a width of the case's band`,
        );
      }
      const probed = page.probes[probe];
      if (probed === undefined) {
        throw new Error(
          `${page.file} has no ${probe}: name a probe it holds (${held(Object.keys(page.probes))}), read the page again with ${probe} among its spec's probes (reference/asc/pages.ts, then ${ascReadAgain(page.name)}), or write the value ${ownValue}`,
        );
      }
      const wants = new Map<string, Want>();
      for (const prop of props) {
        const box = prop === "box-height" ? probed.box?.height : undefined;
        const value = box === undefined ? probed.styles[prop] : `${String(box)}px`;
        if (value === undefined) {
          throw new Error(
            `${page.file} has no ${prop} in ${page.name}:${probe}: name a property it holds, read the page again with ${prop} among the probe's (reference/asc/pages.ts, then ${ascReadAgain(page.name)}), or write the value ${ownValue}`,
          );
        }
        const source = `${page.file} ${page.name}:${probe} ${prop} at ${String(page.width)}px (${page.browser}, ${page.date.slice(0, 10)})`;
        wants.set(prop, { value, source });
      }
      return wants;
    },
  };
}

// box-shadow is a property, not a box length
const boxLengths = new Set(["box-width", "box-top", "box-left", "box-right", "box-x", "box-y"]);

function tokenProperty(prop: string): string {
  if (prop === "box-height") {
    return "height";
  }
  return boxLengths.has(prop) ? "width" : prop;
}

// reference/records.ts finds the asc tokens to record in token() and tb() calls alone, a name ending in "-" each it starts
export function token<const N extends string>(name: N): N {
  return name;
}

// the one want resolved in the page, not when the table loads: a length in em or a color as the engine spells it
export function tb<T extends AscTokens>(page: T, byProp: Readonly<Record<string, keyof T["tokens"] & string>>): Wanted {
  const props = Object.keys(byProp);
  return {
    [sourced]: true,
    widths: [],
    at() {
      const wants = new Map<string, Want>();
      for (const prop of props) {
        const name = byProp[prop] ?? "";
        const value = page.tokens[name];
        if (value === undefined) {
          throw new Error(
            `${page.file} has no --tb-${name}: name a token it holds, read the tokens again, which writes every token a tb() call names (node reference/asc/probe.ts --run tokens), or write the value ${ownValue}`,
          );
        }
        const source = `${page.file} --tb-${name}: ${value} (${page.browser}, ${page.date.slice(0, 10)})`;
        wants.set(prop, { value, source, computed: tokenProperty(prop) });
      }
      return wants;
    },
  };
}
