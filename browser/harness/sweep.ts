import type { Page } from "@playwright/test";
import { readValues } from "./read.ts";

export async function style(
  page: Page,
  selector: string,
  props: readonly string[],
  pseudo: string | null = null,
): Promise<Record<string, string>> {
  return page.evaluate(readValues, { selector, pseudo, props });
}

export async function one(page: Page, selector: string, prop: string, pseudo: string | null = null): Promise<string> {
  const read = await style(page, selector, [prop], pseudo);
  return read[prop] ?? "";
}
