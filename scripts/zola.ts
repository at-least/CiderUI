// the theme's min_version, the oldest Zola a site may use; published by one rename, so two runs at once leave one
// binary that runs
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "../browser/harness/parts.ts";
import { endOf, outputOf } from "./programs.ts";

export const zolaVersion = "0.23.6";

interface Asset {
  readonly url: string;
  readonly sha256: string;
  // the archive's size, past which nothing of an answer is kept
  readonly bytes: number;
}

const release = `https://github.com/getzola/zola/releases/download/v${zolaVersion}/zola-v${zolaVersion}`;

// the machines a gate runs on, by node's platform and arch: the mini, GitHub's Linux and boss; the theme's site is built
// on the host, before the image's run
export const zolaAssets: Readonly<Record<string, Asset>> = {
  "darwin-arm64": {
    url: `${release}-aarch64-apple-darwin.tar.gz`,
    sha256: "cbffbd29b3f59c3f52633507c8cb945a7a02d8b1399b43b235f5932912297aa3",
    bytes: 15_034_094,
  },
  "linux-x64": {
    url: `${release}-x86_64-unknown-linux-gnu.tar.gz`,
    sha256: "8f5132b3522412d04e395e0b25f6d68613ad272a873e54a2b3ebf664873024a4",
    bytes: 16_482_712,
  },
  "linux-arm64": {
    url: `${release}-aarch64-unknown-linux-gnu.tar.gz`,
    sha256: "266448fffbf7c7004ca399d0e76dd699541771096d8a42aede98cebe2a029d02",
    bytes: 15_510_431,
  },
};

// ms: tar takes under a second for the archive, and Zola for the test site
const programBound = 60_000;

const zolaCache = join(root, "node_modules", ".cache", "ciderui-zola");

export function zolaAsset(platform: string): Asset {
  const asset = zolaAssets[platform];
  if (asset === undefined) {
    throw new Error(
      `zola: no Zola ${zolaVersion} is pinned for ${platform}: add its release archive's sha256 and size to scripts/zola.ts (pinned: ${Object.keys(zolaAssets).join(", ")})`,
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

// Zola alone out of its release's archive
export function unpack(archive: string, into: string, bound = programBound): void {
  outputOf("zola", "tar", ["-xzf", archive, "-C", into, "zola"], { bound });
}

export async function fetchZola(
  platform = `${process.platform}-${process.arch}`,
  cache = zolaCache,
  download: (asset: Asset) => Promise<Uint8Array> = get,
): Promise<string> {
  const asset = zolaAsset(platform);
  const bin = join(cache, asset.sha256, "zola");
  if (existsSync(bin)) {
    return bin;
  }
  mkdirSync(cache, { recursive: true });
  console.log(`zola: this machine has no Zola ${zolaVersion} yet: fetching ${asset.url}, ${String(asset.bytes)} bytes`);
  const work = mkdtempSync(join(cache, "fetch-"));
  try {
    const archive = join(work, "zola.tar.gz");
    writeFileSync(archive, verified(asset, await download(asset)));
    unpack(archive, work);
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
  { zola, bound }: { readonly zola?: string; readonly bound?: number } = {},
): Promise<{ readonly ok: boolean; readonly log: string }> {
  const program = zola ?? (await fetchZola());
  const built = endOf("zola", program, ["--root", site, "build", "--output-dir", publicDir], {
    bound: bound ?? programBound,
  });
  return { ok: built.status === 0, log: `${built.stdout}${built.stderr}` };
}

// ms: a line of 1 Mbit/s brings an archive in 130 s
const downloadBound = 300_000;

// the archive read as it comes, given up at its own size and at the bound, which holds for the whole of it
export async function get({ url, bytes }: Pick<Asset, "url" | "bytes">, bound = downloadBound): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(bound);
  const body = new Uint8Array(bytes);
  let read = 0;
  try {
    const answer = await fetch(url, { signal });
    if (!answer.ok) {
      throw new Error(`zola: ${url} answered ${String(answer.status)}`);
    }
    for await (const chunk of answer.body ?? []) {
      if (read + chunk.length > bytes) {
        throw new Error(`zola: ${url} answered more than the ${String(bytes)} bytes pinned`);
      }
      body.set(chunk, read);
      read += chunk.length;
    }
  } catch (error) {
    if (signal.aborted) {
      throw new Error(
        `zola: ${url} had answered ${String(read)} of ${String(bytes)} bytes after ${String(bound / 1000)}s and was given up: look at this machine's network, then run again`,
        { cause: error },
      );
    }
    throw error;
  }
  if (read < bytes) {
    throw new Error(`zola: ${url} answered ${String(read)} bytes, not the ${String(bytes)} pinned`);
  }
  return body;
}
