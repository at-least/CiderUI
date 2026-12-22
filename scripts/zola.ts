// the theme's min_version, the oldest Zola a site may use; published by one rename, so two runs at once leave one
// binary that runs
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../browser/harness/parts.ts";

export const zolaVersion = "0.23.6";

interface Asset {
  readonly url: string;
  readonly sha256: string;
}

const release = `https://github.com/getzola/zola/releases/download/v${zolaVersion}/zola-v${zolaVersion}`;

// the machines a gate runs on, by node's platform and arch: the mini, GitHub's Linux and boss; the theme's site is built
// on the host, before the image's run
export const zolaAssets: Readonly<Record<string, Asset>> = {
  "darwin-arm64": {
    url: `${release}-aarch64-apple-darwin.tar.gz`,
    sha256: "cbffbd29b3f59c3f52633507c8cb945a7a02d8b1399b43b235f5932912297aa3",
  },
  "linux-x64": {
    url: `${release}-x86_64-unknown-linux-gnu.tar.gz`,
    sha256: "8f5132b3522412d04e395e0b25f6d68613ad272a873e54a2b3ebf664873024a4",
  },
  "linux-arm64": {
    url: `${release}-aarch64-unknown-linux-gnu.tar.gz`,
    sha256: "266448fffbf7c7004ca399d0e76dd699541771096d8a42aede98cebe2a029d02",
  },
};

const zolaCache = join(root, "node_modules", ".cache", "ciderui-zola");

export function zolaAsset(platform: string): Asset {
  const asset = zolaAssets[platform];
  if (asset === undefined) {
    throw new Error(
      `zola: no Zola ${zolaVersion} is pinned for ${platform}: add its release archive's sha256 to scripts/zola.ts (pinned: ${Object.keys(zolaAssets).join(", ")})`,
    );
  }
  return asset;
}

export function verified(asset: Asset, bytes: Uint8Array): Uint8Array {
  const sum = createHash("sha256").update(bytes).digest("hex");
  if (sum !== asset.sha256) {
    throw new Error(`zola: ${asset.url} has sha256 ${sum}, not the pinned ${asset.sha256}`);
  }
  return bytes;
}

export async function fetchZola(
  platform = `${process.platform}-${process.arch}`,
  cache = zolaCache,
  download: (url: string) => Promise<Uint8Array> = get,
): Promise<string> {
  const asset = zolaAsset(platform);
  const bin = join(cache, asset.sha256, "zola");
  if (existsSync(bin)) {
    return bin;
  }
  mkdirSync(cache, { recursive: true });
  const work = mkdtempSync(join(cache, "fetch-"));
  try {
    const archive = join(work, "zola.tar.gz");
    writeFileSync(archive, verified(asset, await download(asset.url)));
    const unpacked = spawnSync("tar", ["-xzf", archive, "-C", work, "zola"], { encoding: "utf8" });
    if (unpacked.status !== 0) {
      throw new Error(`zola: tar -xzf ${asset.url}: ${unpacked.error?.message ?? unpacked.stderr}`);
    }
    chmodSync(join(work, "zola"), 0o755);
    const dir = join(work, asset.sha256);
    mkdirSync(dir);
    renameSync(join(work, "zola"), join(dir, "zola"));
    try {
      renameSync(dir, join(cache, asset.sha256));
    } catch (error) {
      // another run published it first
      if (!existsSync(bin)) {
        throw error;
      }
    }
    return bin;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export async function zolaBuild(
  site: string,
  publicDir: string,
): Promise<{ readonly ok: boolean; readonly log: string }> {
  const built = spawnSync(await fetchZola(), ["--root", site, "build", "--output-dir", publicDir], {
    encoding: "utf8",
  });
  return { ok: built.status === 0, log: `${built.stdout}${built.stderr}` };
}

async function get(url: string): Promise<Uint8Array> {
  const answer = await fetch(url);
  if (!answer.ok) {
    throw new Error(`zola: ${url} answered ${String(answer.status)}`);
  }
  return new Uint8Array(await answer.arrayBuffer());
}
