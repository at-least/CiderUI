import { readFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./parts.ts";
import type { Set } from "./parts.ts";
import type { Lang, Sheet } from "./plan.ts";

// the page stays about:blank, so (0, 0) hovers nothing and a #fragment link stays on the page
export const fontsOrigin = "http://ciderui.test/fonts/";

// a url left unmoved would fail to load with no error, the text drawn in a fallback face
function served(css: string, named: string, fonts: string): string {
  const moved = css.replaceAll("url(fonts/", `url(${fonts}`);
  if (/url\(["']?(\.\.\/)*fonts\//.test(moved)) {
    throw new Error(`${named} names its fonts in a form document.ts does not move to ${fonts}`);
  }
  return moved;
}

const sheetFiles = (name: Sheet): string[] =>
  name === "zola" ? ["dist/site.css", "zola/static/ciderui-zola.css"] : [`dist/${name}.css`];

export function readSheet(name: Sheet, fonts: string): string {
  return sheetFiles(name)
    .map((file) => served(readFileSync(join(root, file), "utf8"), file, fonts))
    .join("\n");
}

export function sweepDocument(css: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${served(css, "a sweep's sheet", fontsOrigin)}</style></head><body>${body}</body></html>`;
}

export function readShipped(set: Set): string {
  return readFileSync(join(root, "dist", `${set}.css`), "utf8");
}

export interface Body {
  readonly example: string;
  readonly dark: boolean;
  readonly lang: Lang;
}

// a phone's Safari lays out 980px without the viewport; a dark console is the system's dark, which the root's
// color-scheme stands for where an engine has no emulation (Safari), and the site set's dark its cui-dark
export function html(css: string, body: Body, sheet: Sheet): string {
  const dark = body.dark && sheet === "console";
  const shown = body.dark && !dark ? `<section class="cui-dark">${body.example}</section>` : body.example;
  return `<!doctype html><html lang="${body.lang}"${dark ? ` style="color-scheme: dark"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${css}</style></head><body>${shown}</body></html>`;
}
