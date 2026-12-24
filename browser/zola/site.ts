// the checkout at themes/ciderui, as a site's submodule, so the theme's static/ links resolve as on a site
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { zolaBuild } from "../../scripts/zola.ts";
import { environment, readEnvironment } from "../harness/environment.ts";
import { root } from "../harness/parts.ts";
import { removeLeftBehind } from "../harness/scratch.ts";

const siteSource = join(root, "zola", "test", "site");

export interface Build {
  readonly ok: boolean;
  readonly publicDir: string;
  readonly log: string;
}

// the caller removes dir
export async function buildSite(dir: string, extra: Readonly<Record<string, string>> = {}): Promise<Build> {
  const site = mkdtempSync(join(dir, "ciderui-zola-"));
  cpSync(siteSource, site, { recursive: true });
  mkdirSync(join(site, "themes"));
  symlinkSync(root, join(site, "themes", "ciderui"));
  for (const [path, text] of Object.entries(extra)) {
    mkdirSync(dirname(join(site, path)), { recursive: true });
    writeFileSync(join(site, path), text);
  }
  const publicDir = join(site, "public");
  return { ...(await zolaBuild(site, publicDir)), publicDir };
}

// a directory per run (named for its pid) under the tree the image mounts, so a run never reads another's half-built site
const builtSiteDir = join(root, "node_modules", ".cache", "ciderui-zola-site");

// the built site's public directory, relative to the checkout
export async function buildTestSite(): Promise<string> {
  mkdirSync(builtSiteDir, { recursive: true });
  removeLeftBehind(builtSiteDir);
  const dir = join(builtSiteDir, String(process.pid));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  const built = await buildSite(dir);
  if (!built.ok) {
    throw new Error(`zola build of zola/test/site failed:\n${built.log}`);
  }
  return relative(root, built.publicDir);
}

export function readTestSitePublicDir(value: string | undefined = readEnvironment("testSite")): string {
  if (value === undefined || value === "") {
    throw new Error(`${environment.testSite} is not set: npm run pw builds the Zola test site and sets it`);
  }
  return join(root, value);
}

// the pages of zola/test/site: every template (index, section with a heading, page, 404) and the footer's directory, so
// that fewer means one went
export const sitePages = 12;

const redirect = /<meta http-equiv="refresh"/i;

// Zola's redirect page for an alias is no page
export function pages(publicDir: string): Map<string, string> {
  const found = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
      } else if (extname(entry.name) === ".html") {
        const html = readFileSync(path, "utf8");
        if (!redirect.test(html)) {
          found.set(relative(publicDir, path), html);
        }
      }
    }
  };
  walk(publicDir);
  return new Map([...found].toSorted(([a], [b]) => Number(a > b) - Number(a < b)));
}

export function readSiteOrigin(): string {
  const found = /^base_url = "([^"]+)"/m.exec(readFileSync(join(siteSource, "config.toml"), "utf8"));
  if (found?.[1] === undefined) {
    throw new Error("zola/test/site/config.toml has no base_url line");
  }
  return `${found[1]}/`;
}
