// node scripts/pictures-lines.ts: the gate's check pictures-changed (decision 102), which reads the messages of the
// commits a push to main would publish and starts no container: what each one's line says is npm run pictures's to judge
import { lineless } from "../browser/pictures/verdict.ts";
import { messageOf } from "./programs.ts";
import { git } from "./pw.ts";
import { refuseWords } from "./words.ts";

const main = "origin/main";

// what a picture is drawn from
const drawnFrom = [
  ":(glob)components/**/*.css",
  ":(glob)components/*/*/examples/**",
  ":(glob)dist/*.css",
  ":(glob)fonts/**",
];

interface Read {
  // the commits of HEAD's that main does not hold
  readonly count: number;
  // why one is refused, or nothing
  readonly refused: string;
}

export function readLines(checkout?: string): Read {
  const ask = (...args: readonly string[]): string => git(args, "pictures", checkout === undefined ? {} : { checkout });
  const listed = (...args: readonly string[]): string[] =>
    ask(...args)
      .split("\n")
      .filter((one) => one !== "");
  if (listed("for-each-ref", `refs/remotes/${main}`).length === 0) {
    throw new Error(`pictures: this clone has no ${main}, by which a commit is known to be new: run git fetch origin`);
  }
  const commits = listed("rev-list", "--reverse", "--topo-order", `${main}..HEAD`);
  const read = commits.map((commit) => ({
    id: ask("rev-parse", "--short", commit),
    message: ask("log", "-1", "--format=%B", commit),
    // of a merge, what it has as neither side does; of a part renamed, both names
    paths: listed("show", "--format=", "--name-only", "--no-renames", "--diff-merges=cc", commit, "--", ...drawnFrom),
  }));
  return { count: commits.length, refused: lineless(read, main) };
}

if (import.meta.main) {
  try {
    refuseWords(
      process.argv.slice(2),
      "node scripts/pictures-lines.ts with none, and it reads the commits after main's",
    );
    const { count, refused } = readLines();
    if (refused !== "") {
      throw new Error(`pictures: ${refused}`);
    }
    console.log(`pictures: ${String(count)} commits from ${main} to HEAD read, none without the line it needs`);
  } catch (error) {
    console.error(messageOf(error));
    process.exit(1);
  }
}
