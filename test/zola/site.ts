// the checkout at themes/ciderui, as a site's submodule, so the theme's static/ links resolve as on a site
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fetchZola } from "../../scripts/zola.ts";
import { root } from "../harness/parts.ts";

export const siteSource = join(root, "zola", "test", "site");

export interface Build {
  readonly ok: boolean;
  readonly publicDir: string;
  readonly log: string;
}

// the caller removes dir
export async function buildSite(dir: string, extra: Readonly<Record<string, string>> = {}): Promise<Build> {
  const bin = await fetchZola();
  const site = mkdtempSync(join(dir, "ciderui-zola-"));
  cpSync(siteSource, site, { recursive: true });
  mkdirSync(join(site, "themes"));
  symlinkSync(root, join(site, "themes", "ciderui"));
  for (const [path, text] of Object.entries(extra)) {
    mkdirSync(dirname(join(site, path)), { recursive: true });
    writeFileSync(join(site, path), text);
  }
  const publicDir = join(site, "public");
  const built = spawnSync(bin, ["--root", site, "build", "--output-dir", publicDir], { encoding: "utf8" });
  return { ok: built.status === 0, publicDir, log: `${built.stdout}${built.stderr}` };
}

// under the tree the image mounts; each build a directory of its own named by a pointer file a rename replaces, so a
// run beside another never reads a site half built or removed
export const builtSiteDir = join(root, "node_modules", ".cache", "ciderui-zola-site");
const pointer = join(builtSiteDir, "public-dir");
const kept = 60 * 60 * 1000;

export async function buildTestSite(): Promise<void> {
  mkdirSync(builtSiteDir, { recursive: true });
  for (const entry of readdirSync(builtSiteDir, { withFileTypes: true })) {
    const path = join(builtSiteDir, entry.name);
    if (entry.isDirectory() && Date.now() - statSync(path).mtimeMs > kept) {
      rmSync(path, { recursive: true, force: true });
    }
  }
  const built = await buildSite(builtSiteDir);
  if (!built.ok) {
    throw new Error(`zola build of zola/test/site failed:\n${built.log}`);
  }
  const next = `${pointer}.${String(process.pid)}`;
  writeFileSync(next, relative(builtSiteDir, built.publicDir));
  renameSync(next, pointer);
}

export function testSitePublicDir(): string {
  try {
    return join(builtSiteDir, readFileSync(pointer, "utf8"));
  } catch {
    throw new Error(`${builtSiteDir} holds no built site: npm run pw builds it first`);
  }
}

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
  return new Map([...found].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

export function siteOrigin(): string {
  const found = /^base_url = "([^"]+)"/m.exec(readFileSync(join(siteSource, "config.toml"), "utf8"));
  if (found?.[1] === undefined) {
    throw new Error("zola/test/site/config.toml has no base_url line");
  }
  return `${found[1]}/`;
}
