import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root, type Sheet } from "./parts.ts";
import type { Lang } from "./plan.ts";

// the page stays about:blank, so (0, 0) hovers nothing and a #fragment link stays on the page
export const fontsOrigin = "http://ciderui.test/fonts/";

export const fontStack =
  '-apple-system, BlinkMacSystemFont, Inter, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';

// a url left unmoved would fail to load with no error, the text drawn in a fallback face
function served(css: string, named: string, fonts: string): string {
  const moved = css.replaceAll("url(fonts/", `url(${fonts}`);
  if (/url\(\s*["']?(?:\.{0,2}\/)*fonts\//.test(moved)) {
    throw new Error(`${named} names its fonts in a form document.ts does not move to ${fonts}`);
  }
  return moved;
}

export const sheetFiles = (name: Sheet): string[] =>
  name === "zola" ? ["dist/site.css", "zola/static/ciderui-zola.css"] : [`dist/${name}.css`];

export function readSheet(name: Sheet, fonts: string): string {
  return sheetFiles(name)
    .map((file) => served(readFileSync(join(root, file), "utf8"), file, fonts))
    .join("\n");
}

export function sweepDocument(css: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${served(css, "a sweep's sheet", fontsOrigin)}</style></head><body>${body}</body></html>`;
}

export function readShipped(name: Sheet): string {
  return sheetFiles(name)
    .map((file) => readFileSync(join(root, file), "utf8"))
    .join("\n");
}

export interface Body {
  readonly example: string;
  readonly dark: boolean;
  readonly lang: Lang;
}

// a phone's Safari lays out 980px without the viewport, and Safari has no emulation of the console's system dark but the root's color-scheme
export function html(css: string, body: Body, sheet: Sheet): string {
  const dark = body.dark && sheet === "console";
  const shown = body.dark && !dark ? `<section class="cui-dark">${body.example}</section>` : body.example;
  return `<!doctype html><html lang="${body.lang}"${dark ? ` style="color-scheme: dark"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${css}</style></head><body>${shown}</body></html>`;
}
