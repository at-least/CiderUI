import type { Driver } from "./driver.ts";
import { same } from "./normalize.ts";
import { computeTokens, readValues } from "./read.ts";
import type { Want } from "./want.ts";

interface Look {
  readonly label: string;
  readonly target: string;
  readonly pseudo: string | null;
  readonly wants: ReadonlyMap<string, Want>;
  readonly css: string;
}

interface Row {
  readonly prop: string;
  readonly read: string;
  readonly want: Want;
}

function table(rows: readonly Row[]): string {
  const head = ["property", "read", "wanted", "source"];
  const cells = rows.map((row) => [row.prop, row.read, row.want.value, row.want.source]);
  const widths = head.map((title, i) => Math.max(title.length, ...cells.map((cell) => cell[i]?.length ?? 0)));
  const line = (cell: readonly string[]): string =>
    cell
      .map((text, i) => (i === cell.length - 1 ? text : text.padEnd(widths[i] ?? 0)))
      .join("  ")
      .trimEnd();
  return [head, ...cells].map((cell) => `  ${line(cell)}`).join("\n");
}

export interface Verdict {
  readonly pass: boolean;
  readonly message: string;
}

export function verdict(look: Look, read: Readonly<Record<string, string>>): Verdict {
  const differ: Row[] = [];
  for (const [prop, want] of look.wants) {
    const got = read[prop] ?? "";
    if (!same(prop, got, want.value)) {
      differ.push({ prop, read: got, want });
    }
  }
  if (differ.length === 0) {
    return { pass: true, message: `${look.label}: every property is its want` };
  }
  return {
    pass: false,
    message: [
      `${look.label}: ${String(differ.length)} of ${String(look.wants.size)} properties are not their want`,
      table(differ),
      `Mend ${look.css}; where the look moved on purpose, its want (the record, or the kit value and its reason) moves with it.`,
    ].join("\n"),
  };
}

export async function judge(driver: Driver, look: Look): Promise<Verdict> {
  const read = await driver.evaluate(readValues, {
    selector: look.target,
    pseudo: look.pseudo,
    props: [...look.wants.keys()],
  });
  const tokens = [...look.wants].flatMap(([prop, want]) =>
    want.computed === undefined
      ? []
      : [{ prop, want, token: { prop: want.computed, value: want.value, source: want.source } }],
  );
  const computed =
    tokens.length === 0
      ? []
      : await driver.evaluate(computeTokens, { selector: look.target, tokens: tokens.map(({ token }) => token) });
  const wants = new Map(look.wants);
  tokens.forEach(({ prop, want }, i) => {
    wants.set(prop, { value: computed[i] ?? "", source: want.source });
  });
  return verdict({ ...look, wants }, read);
}
