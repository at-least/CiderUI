// npm run generate (decisions 78, 104): in this order, as each step reads what the last wrote
import { spawnSync } from "node:child_process";
import { rewrote, runDist } from "./dist.ts";
import { root } from "../test/harness/parts.ts";

function swift(product: string): void {
  const result = spawnSync("swift", ["run", product], { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
  if (result.error !== undefined || result.status !== 0) {
    throw new Error(
      `generate: swift run ${product} failed: ${result.error === undefined ? "its output is above" : result.error.message}`,
    );
  }
}

if (import.meta.main) {
  try {
    swift("examples");
    for (const path of runDist()) {
      console.log(`${rewrote}${path}`);
    }
    swift("generate");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
