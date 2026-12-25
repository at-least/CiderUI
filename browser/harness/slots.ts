// A theme utility reads a --cui-set-* variable each set binds to a slot, so a site's own sheet, built once, draws the
// colors of whichever set its page links (decision 104).

import { withoutComments } from "./css.ts";

const namespaces: readonly { readonly variablePrefix: string; readonly prefixes: readonly string[] }[] = [
  { variablePrefix: "--text-color-", prefixes: ["text"] },
  { variablePrefix: "--background-color-", prefixes: ["bg"] },
  {
    variablePrefix: "--color-",
    prefixes: ["text", "bg", "border", "outline", "decoration", "fill", "stroke", "ring", "divide", "accent", "caret"],
  },
];

interface ThemeColor {
  readonly themeVar: string;
  readonly utility: string;
  readonly prefix: string;
  readonly setVar: string;
}

const declarations = (block: string): [string, string][] =>
  [...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+)(?:;|$)/g)].map(([, name = "", value = ""]) => [name, value.trim()]);

const varOf = (value: string): string | undefined => /^var\((--[\w-]+)\)$/.exec(value)?.[1];

function themeBlocks(text: string): string[] {
  return [...text.matchAll(/@theme[^{]*\{/g)].map((match) => {
    const start = match.index + match[0].length;
    const end = text.indexOf("}", start);
    const block = text.slice(start, end < 0 ? text.length : end);
    if (block.includes("{")) {
      throw new Error(
        `theme.css: an @theme rule holds a rule of its own (${block.slice(block.lastIndexOf(";", block.indexOf("{")) + 1, block.indexOf("{")).trim()}): browser/harness/slots.ts reads declarations alone there; move the rule out of @theme or read its form here`,
      );
    }
    return block;
  });
}

export function themeColors(themeCSS: string): ThemeColor[] {
  return themeBlocks(withoutComments(themeCSS)).flatMap((block) =>
    declarations(block).flatMap(([themeVar, value]) => {
      const setVar = varOf(value);
      if (setVar === undefined || !setVar.startsWith("--cui-set-")) {
        return [];
      }
      return namespaces.flatMap(({ variablePrefix, prefixes }) => {
        const name = themeVar.startsWith(variablePrefix) ? themeVar.slice(variablePrefix.length) : "";
        return name === ""
          ? []
          : prefixes.map((prefix) => ({ themeVar, utility: `${prefix}-${name}`, prefix, setVar }));
      });
    }),
  );
}

interface BuiltSheet {
  readonly name: string;
  readonly css: string;
}

function slotBindings({ name: sheet, css }: BuiltSheet): {
  bindings: ReadonlyMap<string, string>;
  refusals: readonly string[];
} {
  const bindings = new Map<string, string>();
  const others = new Map<string, string>();
  const refusals: string[] = [];
  for (const [, setVar = "", declared = ""] of withoutComments(css).matchAll(
    /[{;]\s*(--cui-set-[\w-]+)\s*:\s*([^;}]+)/g,
  )) {
    const value = declared.trim();
    const slot = varOf(value);
    if (slot === undefined || !slot.startsWith("--cui-c-")) {
      others.set(setVar, value);
      continue;
    }
    const other = bindings.get(setVar);
    if (other !== undefined && other !== slot) {
      refusals.push(
        `${sheet}: ${setVar} is bound to two slots, ${other} and ${slot}: give one of them the value of both places and leave ${setVar} bound to it alone`,
      );
    }
    bindings.set(setVar, slot);
  }
  // one bound to no slot at all is slotUtilities' to refuse
  for (const [setVar, value] of others) {
    const slot = bindings.get(setVar);
    if (slot !== undefined) {
      refusals.push(
        `${sheet}: ${setVar} is bound to ${slot} and to ${value}, which is no --cui-c-* slot: give the slot that value and leave ${setVar} bound to it alone`,
      );
    }
  }
  return { bindings, refusals };
}

// over several sets' sheets: a site's own sheet is drawn on either. `refusals` holds each fault of the slots, those of one
// sheet's bindings among them, so that nobody who reads the utilities has a second list to ask for
export function slotUtilities(
  colors: readonly ThemeColor[],
  ...sheets: readonly BuiltSheet[]
): { utilities: Map<string, string>; refusals: string[] } {
  const utilities = new Map<string, string>();
  const bound = sheets.map((sheet) => ({ name: sheet.name, ...slotBindings(sheet) }));
  const refusals = bound.flatMap((one) => one.refusals);
  const where = sheets.map((one) => one.name).join(" and ");
  for (const { name, bindings } of bound) {
    for (const color of colors) {
      const slot = bindings.get(color.setVar);
      if (slot === undefined) {
        refusals.push(
          `no --cui-c-* slot is bound to ${color.setVar}, which theme.css's ${color.themeVar} reads: bind one in ${name}, or take the variable out of theme.css`,
        );
        continue;
      }
      const key = `${color.prefix}-(${slot})`;
      const other = utilities.get(key);
      if (other !== undefined && other !== color.utility) {
        refusals.push(
          `${where}: ${key} has two utilities, ${other} and ${color.utility}: give the two variables different slots`,
        );
      }
      utilities.set(key, color.utility);
    }
  }
  return { utilities, refusals };
}

export const slotTablePath = "Sources/CiderLintRules/SlotUtilities.generated.swift";

export function slotTableSwift(utilities: ReadonlyMap<string, string>): string {
  const rows = [...utilities].toSorted(([a], [b]) => Number(a > b) - Number(a < b));
  return [
    "// Code generated by `npm run dist` from theme.css and dist/'s sheets (browser/harness/slots.ts). DO NOT EDIT.",
    "",
    "/// Each theme slot's utility to the utility a site writes for it, over both sets' bindings.",
    "let slotUtilities: [String: String] = [",
    ...rows.map(([slot, utility]) => `  ${JSON.stringify(slot)}: ${JSON.stringify(utility)},`),
    "]",
    "",
  ].join("\n");
}
