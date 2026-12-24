import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { root, type Set } from "./parts.ts";
import { type Want, type Wanted, type Width, widths } from "./want.ts";

export const defaultHeight = 800;

export type Lang = "en" | "zh-Hant";

// "zola": the Zola theme's pages' two sheets (decision 116)
export type Sheet = Set | "zola";

// put on by real input: a pressed target is hovered too but on a touch screen; focus is reached by Tab from the start
export type State = "hover" | "press" | "focus";

export interface Check {
  readonly target: string;
  readonly pseudo?: "::before" | "::after" | "::placeholder" | "::details-content" | "::backdrop";
  readonly state?: State;
  // where the state is put on, when not the target
  readonly on?: string;
  // the reason, such as: WebKit on Linux draws Inter a fraction wider, Safari draws SF
  readonly chromiumAlone?: string;
  // the reason, such as: Safari draws a text's box in SF, the image's engines Inter
  readonly notInSafari?: string;
  readonly want: Wanted;
}

// indeterminate is set by script: no input or markup can set it
export type Input =
  { readonly click: string } | { readonly key: "Tab" | "Escape" } | { readonly indeterminate: string };

export interface Case {
  readonly name: string;
  readonly example: string;
  readonly widths?: readonly [Width, ...Width[]];
  readonly touch?: boolean;
  readonly dark?: boolean;
  readonly lang?: Lang;
  // Chromium's emulation alone
  readonly forcedColors?: boolean;
  readonly height?: number;
  readonly reducedMotion?: boolean;
  readonly inputs?: readonly Input[];
  readonly firstFrame?: boolean;
  readonly checks: readonly [Check, ...Check[]];
}

interface Planned {
  readonly check: Check;
  readonly wants: ReadonlyMap<string, Want>;
}

export interface PlannedCase {
  readonly name: string;
  readonly markup: string;
  readonly forcedColors: boolean;
  readonly height: number;
  readonly reducedMotion: boolean;
  readonly inputs: readonly Input[];
  readonly firstFrame: boolean;
  readonly touch: boolean;
  readonly dark: boolean;
  readonly lang: Lang;
  readonly steps: ReadonlyMap<Width, readonly Planned[]>;
}

// a class, so tables.ts tells a table from any other value a file exports
export class PlannedLook {
  readonly set: Sheet;
  readonly part: string;
  readonly css: string;
  readonly cases: readonly PlannedCase[];

  constructor(set: Sheet, part: string, css: string, cases: readonly PlannedCase[]) {
    this.set = set;
    this.part = part;
    this.css = css;
    this.cases = cases;
  }
}

// every wanted value is resolved when the table loads, so a table's mistake fails before a browser opens
export function look(dir: string, cases: readonly Case[]): PlannedLook {
  const where = relative(root, dir).split(sep);
  const [top, set, part] = where;
  const inSet =
    (top === "components" && (set === "site" || set === "console")) || (top === "browser" && set === "zola");
  const sheet: Sheet | undefined = inSet ? set : undefined;
  if (where.length !== 3 || sheet === undefined || part === undefined) {
    throw new Error(
      `look: ${dir} is no part's directory (components/<set>/<name>) and no Zola theme part's (browser/zola/<name>): pass import.meta.dirname`,
    );
  }
  const names = new Set<string>();
  const planned = cases.map((testCase): PlannedCase => {
    if (names.has(testCase.name)) {
      throw new Error(`${part}: two cases are named "${testCase.name}": give one another name`);
    }
    names.add(testCase.name);
    const example = join(dir, "examples", `${testCase.example}.html`);
    if (!existsSync(example)) {
      const has = existsSync(join(dir, "examples"))
        ? readdirSync(join(dir, "examples")).map((file) => basename(file, ".html"))
        : [];
      throw new Error(
        `${part} ${testCase.name}: no example ${relative(root, example)}: name one the part has (${has.join(", ")}), or write it (a set's part: its fixture in Sources/examples, then swift run examples)`,
      );
    }
    const caseWidths = testCase.widths ?? widths;
    if (testCase.firstFrame === true && (testCase.inputs ?? []).length === 0) {
      throw new Error(
        `${part} ${testCase.name}: a first frame is what an input started, and the case gives none: give it inputs, or leave firstFrame out`,
      );
    }
    for (const check of testCase.checks) {
      if (check.on !== undefined && check.state === undefined) {
        throw new Error(
          `${part} ${testCase.name}: ${check.target} names where its state goes (on) and no state: give the check its state, or leave on out`,
        );
      }
      const unread = check.want.widths.filter((width) => !caseWidths.includes(width));
      if (unread.length > 0) {
        throw new Error(
          `${part} ${testCase.name}: ${check.target} names a value at ${unread.join(", ")}px, a width the case does not read (${caseWidths.join(", ")}): add it to the case's widths, or leave its value out`,
        );
      }
    }
    const steps = new Map<Width, readonly Planned[]>();
    for (const width of caseWidths) {
      steps.set(
        width,
        testCase.checks.map((check) => {
          try {
            const wants = check.want.at(width);
            if (wants.size === 0) {
              throw new Error("the check names no property: write what it wants, or take the check out");
            }
            return { check, wants };
          } catch (error) {
            throw new Error(
              `${part} ${testCase.name}: ${check.target}: ${error instanceof Error ? error.message : String(error)}`,
              { cause: error },
            );
          }
        }),
      );
    }
    return {
      name: testCase.name,
      markup: readFileSync(example, "utf8").trim(),
      forcedColors: testCase.forcedColors ?? false,
      height: testCase.height ?? defaultHeight,
      reducedMotion: testCase.reducedMotion ?? false,
      inputs: testCase.inputs ?? [],
      firstFrame: testCase.firstFrame ?? false,
      touch: testCase.touch ?? false,
      dark: testCase.dark ?? false,
      lang: testCase.lang ?? "en",
      steps,
    };
  });
  const css = sheet === "zola" ? `zola/css/${part}.css` : `components/${sheet}/${part}/${part}.css`;
  return new PlannedLook(sheet, part, css, planned);
}
