// npm run generate (decisions 78, 99, 104): in this order, as each step reads what the last wrote; dist/ is built first
// too, as swift run builds the sets, whose lint refuses a class dist/ does not have yet
import { root } from "../browser/harness/parts.ts";
import { runDist } from "./dist.ts";
import { outputOf } from "./programs.ts";
import { refuseWords } from "./words.ts";

function swift(product: string): void {
  outputOf("generate", "swift", ["run", product], { cwd: root, shows: "everything" });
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
