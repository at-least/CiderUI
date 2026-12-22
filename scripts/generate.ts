// npm run generate (decisions 78, 99, 104): in this order, as each step reads what the last wrote; dist/ is built first
// too, as swift run builds the sets, whose lint refuses a class dist/ does not have yet
import { spawnSync } from "node:child_process";
import { root } from "../browser/harness/parts.ts";
import { runDist } from "./dist.ts";
import { refuseWords } from "./words.ts";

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
    refuseWords(process.argv.slice(2), "npm run generate with none, and it writes every generated file");
    runDist();
    swift("examples");
    runDist();
    swift("generate");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
