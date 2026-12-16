// npm run pw -- [--part=<name>...] [playwright test's arguments]: in a container kept running per checkout while that
// checkout exists, so a run after the first starts in a second
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import {
  environment,
  failuresFile,
  inheritedEnvironment,
  readEnvironment,
  reportFile,
  switchOn,
} from "../browser/harness/environment.ts";
import { root } from "../browser/harness/parts.ts";
import { failureRecords, readReport, reportLines } from "../browser/harness/report.ts";
import { partsPattern } from "../browser/harness/tables.ts";
import { buildTestSite } from "../browser/zola/site.ts";
import { runDist } from "./dist.ts";

// pinned by digest at @playwright/test's version: its browsers and fonts the same on every machine
export const image =
  "mcr.microsoft.com/playwright:v1.62.1-noble@sha256:dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e";

const workdir = "/src/ciderui";
export const container = `ciderui-pw-${createHash("sha256").update(root).digest("hex").slice(0, 12)}`;

export function containerPathOf(path: string): string {
  return `${workdir}/${relative(root, path)}`;
}

export function git(args: readonly string[], who: string, index?: string): string {
  const env = inheritedEnvironment(index === undefined ? {} : { GIT_INDEX_FILE: index });
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
  if (result.status !== 0) {
    throw new Error(`${who}: git ${args.join(" ")}: ${result.stderr}`);
  }
  return result.stdout.trim();
}

export interface Checkout {
  readonly head: string;
  readonly tree: string;
  readonly changed: boolean;
}

// The checkout a run names: by hand its HEAD and the working tree's own tree, which hashing opens every file of the
// tree; under the gate HEAD alone, as the gate keeps the contents of the files its browsers step passed for, and its
// step opens only what the browsers read (gate reads judges that)
export type RunCheckout = Checkout | Pick<Checkout, "head">;

export function readHead(who: string): Pick<Checkout, "head"> {
  return { head: git(["rev-parse", "HEAD"], who) };
}

// a run made before its commit is found by that commit's tree
function readWorkingTree(who: string): string {
  const scratch = mkdtempSync(join(tmpdir(), "ciderui-index-"));
  const index = join(scratch, "index");
  try {
    copyFileSync(git(["rev-parse", "--path-format=absolute", "--git-path", "index"], who), index);
    git(["add", "--all"], who, index);
    return git(["write-tree"], who, index);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function readCheckout(who: string): Checkout {
  const tree = readWorkingTree(who);
  return { head: git(["rev-parse", "HEAD"], who), tree, changed: tree !== git(["rev-parse", "HEAD^{tree}"], who) };
}

// the container's own command: it ends once the checkout's .git (a worktree's file, a clone's folder) is gone from its
// mount, and docker run's --rm then removes the container, so a removed worktree leaves no container running
export function keepWhileTheCheckoutExists(checkout: string, seconds: number): string[] {
  return ["sh", "-c", 'while [ -e "$1/.git" ]; do sleep "$2"; done', "pw-checkout-watch", checkout, String(seconds)];
}

const containerCommand = keepWhileTheCheckoutExists(workdir, 60);

function docker(args: readonly string[]): { status: number; stdout: string } {
  const result = spawnSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  if (result.error !== undefined) {
    throw new Error(
      `pw: docker could not be started (${result.error.message}): the browsers run in Playwright's image, which needs Docker on this machine`,
    );
  }
  return { status: result.status ?? 1, stdout: result.stdout.trim() };
}

// docker's "no such object" is the answer, not an error to print
function inspect(format: string): string {
  const result = spawnSync("docker", ["inspect", "--format", format, container], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : "";
}

// each use of the container is a method of what openContainer returns, so none is done before it runs
export interface Container {
  playwright: (args: readonly string[], env: Readonly<Record<string, string>>) => Promise<number>;
  // the error docker cp printed, or undefined where it copied
  copyFrom: (path: string, to: string) => string | undefined;
  remove: (path: string) => void;
  // the error printed, or undefined where it wrote
  write: (path: string, text: string) => string | undefined;
}

// docker run's arguments: --rm with keepWhileTheCheckoutExists, so the container goes once its checkout does
export function runArguments(checkout: string): string[] {
  return [
    "run",
    "--detach",
    "--rm",
    "--init",
    "--ipc=host",
    "--name",
    container,
    "--volume",
    `${checkout}:${workdir}:ro`,
    "--workdir",
    workdir,
    image,
    ...containerCommand,
  ];
}

// a checkout removed and made again at its path (OneGate's background worktree made anew, a worktree's name used
// again) has the old container's name, and that container's mount still holds the removed, empty folder
function mountsTheCheckout(): boolean {
  return spawnSync("docker", ["exec", container, "test", "-e", `${workdir}/.git`]).status === 0;
}

export function openContainer(): Container {
  // a container started by an older pw, with another command, is replaced
  const wanted = `true ${image} ${JSON.stringify(containerCommand)}`;
  const state = "{{.State.Running}} {{.Config.Image}} {{json .Config.Cmd}}";
  const running = inspect(state);
  const reusable = running === wanted && mountsTheCheckout();
  if (!reusable) {
    if (running !== "") {
      console.log(
        `pw: ${container} replaced: it was "${running}"${running === wanted ? " with its checkout gone from its mount" : ""}, wanted "${wanted}"; its earlier runs' output goes with it`,
      );
      if (docker(["rm", "-f", container]).status !== 0) {
        throw new Error(`pw: docker rm -f ${container} failed: its output is above`);
      }
    }
    const started = docker(runArguments(root));
    // another run of this checkout may have started it first
    if (started.status !== 0 && inspect(state) !== wanted) {
      throw new Error(`pw: docker run ${image} failed: its output is above; is Docker running?`);
    }
  }
  return {
    async playwright(args, env) {
      const envArgs = Object.entries(env).flatMap(([key, value]) => ["--env", `${key}=${value}`]);
      const child = spawn("docker", ["exec", ...envArgs, container, "npx", "playwright", "test", ...args], {
        stdio: "inherit",
      });
      return new Promise((resolve) => {
        child.on("error", () => {
          resolve(1);
        });
        child.on("close", (status) => {
          resolve(status ?? 1);
        });
      });
    },
    copyFrom(path, to) {
      const result = spawnSync("docker", ["cp", `${container}:${path}`, to], { encoding: "utf8" });
      return result.status === 0 ? undefined : result.stderr;
    },
    remove(path) {
      spawnSync("docker", ["exec", container, "rm", "-rf", path]);
    },
    write(path, text) {
      const dir = path.slice(0, path.lastIndexOf("/"));
      const result = spawnSync(
        "docker",
        ["exec", "-i", container, "sh", "-c", 'mkdir -p "$1" && cat > "$2"', "_", dir, path],
        {
          input: text,
          encoding: "utf8",
        },
      );
      return result.status === 0 ? undefined : result.stderr;
    },
  };
}

interface Run {
  readonly caller: "gate" | "pw";
  readonly args: readonly string[];
  readonly firefox: boolean;
  readonly testSite: string;
  // where the run's report.json is copied, for the gate to read; a scratch directory's, removed once printed, if none
  readonly report: string | undefined;
}

// each failure with its rerun line, then the tally; a run that wrote no report (a config that did not load) says so
function printReport(box: Container, inContainer: string, kept: string | undefined): void {
  const scratch = mkdtempSync(join(tmpdir(), "ciderui-report-"));
  const path = kept ?? join(scratch, reportFile);
  try {
    const uncopied = box.copyFrom(inContainer, path);
    if (uncopied !== undefined) {
      console.error(`pw: the run wrote no ${reportFile}: ${uncopied.trim()}`);
      return;
    }
    const report = readReport(JSON.parse(readFileSync(path, "utf8")));
    console.log(reportLines(report).join("\n"));
    if (kept !== undefined) {
      writeFileSync(join(dirname(kept), failuresFile), `${JSON.stringify(failureRecords(report))}\n`);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function runRecord(
  run: Pick<Run, "caller" | "args" | "firefox">,
  checkout: RunCheckout,
  status: number,
): Pick<Run, "caller" | "args" | "firefox"> & RunCheckout & { readonly status: number } {
  return { caller: run.caller, args: run.args, ...checkout, firefox: run.firefox, status };
}

interface Ran {
  readonly status: number;
  readonly output: string;
}

// run.json beside the run's output, so a trace there is read without rerunning
export async function playwright(run: Run, checkout: RunCheckout, started: Date): Promise<Ran> {
  const runDir = `/tmp/ciderui-run-${started.toISOString().replaceAll(/[:.]/g, "-")}`;
  const box = openContainer();
  const status = await box.playwright(run.args, {
    [environment.firefox]: run.firefox ? "1" : "",
    [environment.runDir]: runDir,
    [environment.testSite]: run.testSite,
  });
  const record = runRecord(run, checkout, status);
  const unwritten = box.write(`${runDir}/run.json`, JSON.stringify(record, null, 1) + "\n");
  const output = `${container}:${runDir}`;
  printReport(box, `${runDir}/${reportFile}`, run.report);
  console.log(
    unwritten === undefined
      ? `pw: the run's output is ${output}, its caller, arguments and commit in run.json`
      : `pw: the run's output is ${output}; its run.json was not written: ${unwritten.trim()}`,
  );
  return { status, output };
}

const partFlag = "--part";

export function playwrightArgs(args: readonly string[]): string[] {
  const rest = args.filter((arg) => !arg.startsWith(`${partFlag}=`));
  const [first, ...others] = args
    .filter((arg) => arg.startsWith(`${partFlag}=`))
    .map((arg) => arg.slice(partFlag.length + 1));
  if (rest.includes(partFlag)) {
    throw new Error(`pw: ${partFlag} names its part after an equals sign: write ${partFlag}=<name>`);
  }
  if (first === undefined) {
    return rest;
  }
  const grep = rest.find((arg) => arg === "-g" || arg === "--grep" || arg.startsWith("--grep="));
  if (grep !== undefined) {
    throw new Error(
      `pw: ${grep} beside ${partFlag}=${first}: ${partFlag} writes the -g that selects a part's cases, and Playwright reads one: leave one out (a case alone is the rerun line its failure prints)`,
    );
  }
  return ["browser/look", "-g", partsPattern([first, ...others]), ...rest];
}

if (import.meta.main) {
  try {
    const args = playwrightArgs(process.argv.slice(2));
    const firefox = switchOn(environment.firefox, readEnvironment("firefox"), "at integration");
    runDist();
    const testSite = await buildTestSite();
    const report = readEnvironment("report");
    const byHand = report === undefined || report === "";
    process.exit(
      (
        await playwright(
          byHand
            ? { caller: "pw", args, firefox, testSite, report: undefined }
            : { caller: "gate", args, firefox, testSite, report },
          byHand ? readCheckout("pw") : readHead("pw"),
          new Date(),
        )
      ).status,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
