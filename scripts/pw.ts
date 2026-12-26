// npm run pw -- [--part=<name>...] [playwright test's arguments]: in a container kept running per checkout while that
// checkout exists, so a run after the first starts in a second
import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { constants, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import {
  environment,
  inheritedEnvironment,
  readEnvironment,
  reportFile,
  switchOn,
} from "../browser/harness/environment.ts";
import { root } from "../browser/harness/parts.ts";
import { type Report, readReport, refusal, reportLines, shellWord } from "../browser/harness/report.ts";
import { isRunning } from "../browser/harness/scratch.ts";
import { partsPattern } from "../browser/harness/tables.ts";
import { buildTestSite } from "../browser/zola/site.ts";
import { runDist } from "./dist.ts";
import { endOf, failureOf, messageOf, outputOf, type Start } from "./programs.ts";

// pinned by digest at @playwright/test's version: its browsers and fonts the same on every machine
export const image =
  "mcr.microsoft.com/playwright:v1.62.1-noble@sha256:dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e";

const workdir = "/src/ciderui";
export const container = `ciderui-pw-${createHash("sha256").update(root).digest("hex").slice(0, 12)}`;

export function containerPathOf(path: string): string {
  return `${workdir}/${relative(root, path)}`;
}

interface Repository {
  readonly checkout?: string;
  readonly environment?: Readonly<Record<string, string>>;
}

export function git(
  args: readonly string[],
  who: string,
  { checkout = root, environment: extra = {} }: Repository = {},
): string {
  return outputOf(who, "git", args, { cwd: checkout, env: inheritedEnvironment(extra) }).trim();
}

export interface Checkout {
  readonly head: string;
  readonly tree: string;
  readonly changed: boolean;
}

// The checkout a run names: by hand its HEAD and the working tree's own tree, which hashing opens every file of the
// tree; under the gate HEAD alone, as the gate keeps the contents of the files its browsers step passed for, and its
// step opens only what the browsers read (one-gate reads judges that)
export type RunCheckout = Checkout | Pick<Checkout, "head">;

export function readHead(who: string): Pick<Checkout, "head"> {
  return { head: git(["rev-parse", "HEAD"], who) };
}

// a run made before its commit is found by that commit's tree, whose name git gives once it has written the files: into
// a scratch index and scratch objects, so the repository keeps no copy of a file nobody committed
function readWorkingTree(who: string, checkout: string): string {
  const scratch = mkdtempSync(join(tmpdir(), "ciderui-tree-"));
  const own = (path: string): string =>
    git(["rev-parse", "--path-format=absolute", "--git-path", path], who, { checkout });
  const [index, objects] = [join(scratch, "index"), join(scratch, "objects")];
  try {
    mkdirSync(objects);
    // with its time, by which git tells that a file of the same size may have changed since the index was written
    cpSync(own("index"), index, { preserveTimestamps: true });
    const into: Repository = {
      checkout,
      environment: {
        GIT_INDEX_FILE: index,
        GIT_OBJECT_DIRECTORY: objects,
        // quoted, as git splits the list at a colon
        GIT_ALTERNATE_OBJECT_DIRECTORIES: JSON.stringify(own("objects")),
      },
    };
    git(["add", "--all"], who, into);
    return git(["write-tree"], who, into);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function readCheckout(who: string, checkout = root): Checkout {
  const tree = readWorkingTree(who, checkout);
  const head = git(["rev-parse", "HEAD"], who, { checkout });
  return { head, tree, changed: tree !== git(["rev-parse", "HEAD^{tree}"], who, { checkout }) };
}

// the container's own command: it ends once the checkout's .git (a worktree's file, a clone's folder) is gone from its
// mount, and docker run's --rm then removes the container, so a removed worktree leaves no container running
export function keepWhileTheCheckoutExists(checkout: string, seconds: number): string[] {
  return ["sh", "-c", 'while [ -e "$1/.git" ]; do sleep "$2"; done', "pw-checkout-watch", checkout, String(seconds)];
}

const containerCommand = keepWhileTheCheckoutExists(workdir, 60);

const toInstall = "the browsers run in Playwright's image, which needs Docker on this machine";

// each use of the container is a method of what openContainer returns, so none is done before it runs
export interface Container {
  readonly name: string;
  // what a path of the container's is written after, to be found from outside it
  readonly place: string;
  // where a run's own directory is made
  readonly temporary: string;
  // playwright test with these arguments, its run's directory and its variables
  playwright: (args: readonly string[], runDir: string, env: Readonly<Record<string, string>>) => Promise<number>;
  // why it did not copy, or undefined where it did
  copyFrom: (path: string, to: string) => string | undefined;
  // why it did not remove, or undefined where it did
  remove: (...paths: readonly string[]) => string | undefined;
  // the names in its temporary directory
  temporaries: () => string[];
  // why it did not write, or undefined where it did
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

// s that a run asked to end is given for its report, before what is left of it is killed
const endingBound = 10;

// written into the run's directory by what ends the run, so one that had not begun yet does not
const stopped = "stopped";

// the program and its words that run Playwright in the run's directory
function startCommand(args: readonly string[]): readonly [string, ...string[]] {
  const script = `[ -e "$${environment.runDir}/${stopped}" ] && { echo "pw: the run was ended before it began"; exit 130; }; exec "$@"`;
  return ["sh", "-c", script, "pw-run", "npx", "playwright", "test", ...args];
}

// a program that ends a run: every process that carries its directory in its environment, a browser's in a group of its
// own too, asked by SIGINT, by which Playwright writes its report, and killed past the bound, in s. It runs where the
// browsers do, on Linux
function endCommand(runDir: string, bound: number): readonly [string, ...string[]] {
  const script = `
of_the_run() { grep -lszxF "$1" /proc/[0-9]*/environ | cut -d/ -f3; }
mkdir -p "$3" && : > "$3/${stopped}" || exit 1
running=$(of_the_run "$1")
[ -z "$running" ] && { echo "nothing of it runs, and none of it begins from now on"; exit 0; }
kill -INT $running
tenths=0
while [ -n "$(of_the_run "$1")" ] && [ "$tenths" -lt "$(($2 * 10))" ]; do sleep 0.1; tenths=$((tenths + 1)); done
left=$(of_the_run "$1")
[ -z "$left" ] && { echo "it ended"; exit 0; }
kill -KILL $left
echo "what still ran after $2s was killed"`;
  return ["sh", "-c", script, "pw-end-run", `${environment.runDir}=${runDir}`, String(bound), runDir];
}

// ms that Docker may take to answer what it is asked, twice what the program that ends a run gives it: one that Docker
// does not answer would never end, and the run with it. The longest of ordinary use, the removal of ten old runs' folders
// of 58 MB each, took 0.14 s
const answerBound = (ending: number): number => 2 * ending * 1000;

// SIGHUP: the terminal or the ssh connection a run was started from is gone
const endSignals: readonly NodeJS.Signals[] = ["SIGINT", "SIGTERM", "SIGHUP"];

// the status of a run, which a signal to this process ends too, whoever else hears it: docker exec hands none on to what
// it started. The signals are listened for before it starts, as one that came between would leave it running. The first asks
// and is waited for, killing what does not end, so one after it has nothing to add. A run that could not be ended is no
// longer waited for, and `otherwise` says what ends it
async function statusOrEnded(start: () => ChildProcess, endRun: () => string, otherwise: string): Promise<number> {
  const asked = new Set<NodeJS.Signals>();
  let child: ChildProcess | undefined;
  const end = (signal: NodeJS.Signals): void => {
    if (asked.size > 0) {
      console.error(`pw: ${signal}: the run is ending already`);
      return;
    }
    asked.add(signal);
    console.error(`pw: ${signal}: ending the run`);
    const failed = failureOf(() => {
      console.error(`pw: ${signal}: ${endRun().trim()}`);
    });
    if (failed !== undefined) {
      console.error(`pw: ${signal}: the run may go on, and is no longer waited for: ${otherwise}: ${failed}`);
      child?.kill("SIGKILL");
    }
  };
  for (const signal of endSignals) {
    process.on(signal, end);
  }
  try {
    child = start();
    const status = await statusOf(child);
    return asked.size > 0 && status === 0 ? 1 : status;
  } finally {
    for (const signal of endSignals) {
      process.off(signal, end);
    }
  }
}

// a shell and docker exec give a program that a signal ended the status 128 and the signal's number
const signalOf = (status: number | null): string | undefined =>
  Object.entries(constants.signals).find(([, number]) => status === 128 + number)?.[0];

async function statusOf(child: ChildProcess): Promise<number> {
  return new Promise((resolve) => {
    child.on("error", (error) => {
      console.error(`pw: ${child.spawnfile} could not be started: ${error.message}`);
      resolve(1);
    });
    child.on("close", (status, signal) => {
      const by = signal ?? signalOf(status);
      if (by !== undefined) {
        console.error(`pw: Playwright's run was ended by ${by}`);
      }
      resolve(status ?? 1);
    });
  });
}

// this machine as the container, where the script runs in Playwright's image already: the gate's whole run is in a
// container made from it (one-gate.Dockerfile), which has no Docker to start another with
export function openHere(checkout: string, ending = endingBound): Container {
  return {
    name: "this machine, which is Playwright's image",
    place: "",
    temporary: tmpdir(),
    async playwright(args, runDir, env) {
      const [program, ...words] = startCommand(args);
      const [endProgram, ...endWords] = endCommand(runDir, ending);
      return statusOrEnded(
        () =>
          spawn(program, words, {
            cwd: checkout,
            env: inheritedEnvironment({ ...env, [environment.runDir]: runDir }),
            stdio: "inherit",
          }),
        () => outputOf("pw", endProgram, endWords, { bound: answerBound(ending) }),
        `look for what carries ${environment.runDir}=${runDir} in /proc/*/environ`,
      );
    },
    copyFrom(path, to) {
      return failureOf(() => {
        copyFileSync(path, to);
      });
    },
    remove(...paths) {
      const failed = paths.flatMap(
        (path) =>
          failureOf(() => {
            rmSync(path, { recursive: true, force: true });
          }) ?? [],
      );
      return failed.length === 0 ? undefined : failed.join("; ");
    },
    temporaries: () => readdirSync(tmpdir()),
    write(path, text) {
      return failureOf(() => {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text);
      });
    },
  };
}

// a program of Docker's that came to its bound told of itself alone: what it waited for is Docker, and what shows it is said
function askDocker<T>(ask: () => T): T {
  try {
    return ask();
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    if (cause instanceof Error && "code" in cause && cause.code === "ETIMEDOUT") {
      throw new Error(
        `${messageOf(error)}: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps`,
        { cause: error },
      );
    }
    throw error;
  }
}

export function openContainer(ending = endingBound): Container {
  // every program of Docker's that is waited for is started here, but docker run, which may fetch the image for minutes
  // and shows how far it is, and is started once Docker has answered
  const bound = answerBound(ending);
  const docker = (args: readonly string[], start: Pick<Start, "input"> = {}): string =>
    askDocker(() => outputOf("pw", "docker", args, { ...start, bound }));
  // docker's "no such object" is the answer, not an error to print
  const inspect = (format: string): string => {
    const asked = ["inspect", "--format", format, container];
    const { status, stdout } = askDocker(() => endOf("pw", "docker", asked, { toInstall, bound }));
    return status === 0 ? stdout.trim() : "";
  };
  // a checkout removed and made again at its path (OneGate's background worktree made anew, a worktree's name used
  // again) has the old container's name, and that container's mount still holds the removed, empty folder
  const mountsTheCheckout = (): boolean =>
    askDocker(() => endOf("pw", "docker", ["exec", container, "test", "-e", `${workdir}/.git`], { bound })).status ===
    0;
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
      docker(["rm", "-f", container]);
    }
    const started = endOf("pw", "docker", runArguments(root), { shows: "errors" });
    // another run of this checkout may have started it first
    if (started.status !== 0 && inspect(state) !== wanted) {
      throw new Error(`pw: docker run ${image} failed: its output is above; is Docker running?`);
    }
  }
  console.log(`pw: ${container} ${reusable ? "runs already" : "started"}`);
  return {
    name: container,
    place: `${container}:`,
    temporary: "/tmp",
    async playwright(args, runDir, env) {
      const variables = Object.entries({ ...env, [environment.runDir]: runDir });
      const envArgs = variables.flatMap(([key, value]) => ["--env", `${key}=${value}`]);
      return statusOrEnded(
        () => spawn("docker", ["exec", ...envArgs, container, ...startCommand(args)], { stdio: "inherit" }),
        () => docker(["exec", container, ...endCommand(runDir, ending)]),
        `docker rm -f ${container} ends it, with every run's output there`,
      );
    },
    copyFrom(path, to) {
      return failureOf(() => docker(["cp", `${container}:${path}`, to]));
    },
    remove(...paths) {
      return failureOf(() => docker(["exec", container, "rm", "-rf", ...paths]));
    },
    temporaries: () => docker(["exec", container, "ls", "/tmp"]).split("\n"),
    write(path, text) {
      const dir = path.slice(0, path.lastIndexOf("/"));
      const program = ["sh", "-c", 'mkdir -p "$1" && cat > "$2"', "_", dir, path];
      return failureOf(() => docker(["exec", "-i", container, ...program], { input: text }));
    },
  };
}

// how many earlier runs' folders of a kind are kept, to be read without rerunning: one of a whole run that failed holds
// tens of MB of traces, and the container and the machine's temporary directory stand for weeks
const runsKept = 10;

// the folder of a run that starts at `started`: its pid too, as two may start in one millisecond
export function runFolder(kind: string, started: Date): string {
  return `${kind}-${String(process.pid)}-${started.toISOString().replaceAll(/[:.]/g, "-")}`;
}

// removes the folders runFolder named for this kind of run, but the newest and those of runs that still go
export function removeOlderRuns(box: Container, kind: string): void {
  const startOf = (name: string): string | undefined => {
    const own = name.startsWith(`${kind}-`) ? name.slice(kind.length + 1) : "";
    const [, pid, start] = /^(\d+)-(\d{4}-\d\d-\d\dT[\d-]+Z)$/.exec(own) ?? [];
    return isRunning(Number(pid)) ? undefined : start;
  };
  const older = box
    .temporaries()
    .flatMap((name) => {
      const start = startOf(name);
      return start === undefined ? [] : [{ name, start }];
    })
    .toSorted((a, b) => Number(a.start < b.start) - Number(a.start > b.start))
    .slice(runsKept);
  if (older.length === 0) {
    return;
  }
  const unremoved = box.remove(...older.map(({ name }) => `${box.temporary}/${name}`));
  const there = new Set(box.temporaries());
  const left = older.filter(({ name }) => there.has(name)).length;
  const place = `${box.place}${box.temporary}/${kind}-*`;
  console.log(
    `pw: removed ${String(older.length - left)} folders of earlier runs, ${place}, all but the newest ${String(runsKept)}`,
  );
  if (left > 0) {
    console.error(`pw: ${String(left)} more could not be removed: ${unremoved ?? "no reason was given"}`);
  }
}

interface Run {
  readonly caller: "gate" | "pw";
  readonly args: readonly string[];
  readonly firefox: boolean;
  readonly testSite: string;
}

// the run's report.json, or undefined, which it says, where the run wrote none (a config that did not load) or one that
// is not read (cut off as the run was killed)
function takeReport(box: Container, inContainer: string): Report | undefined {
  const scratch = mkdtempSync(join(tmpdir(), "ciderui-report-"));
  const path = join(scratch, reportFile);
  try {
    const uncopied = box.copyFrom(inContainer, path);
    if (uncopied !== undefined) {
      console.error(`pw: the run wrote no ${reportFile}: ${uncopied}`);
      return undefined;
    }
    return readReport(JSON.parse(readFileSync(path, "utf8")));
  } catch (error) {
    console.error(`pw: the run's ${box.place}${inContainer} could not be read: ${messageOf(error)}`);
    return undefined;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// the status the run ends with: Playwright's, and 1 where that is 0 and no report, or what the report says, refuses it
export function statusOfRun(ended: number, report: Report | undefined): number {
  const refused = report === undefined || refusal(report) !== undefined;
  return ended === 0 && refused ? 1 : ended;
}

interface RunEnd {
  readonly status: number;
  readonly seconds: number;
}

// what run.json holds from the run's start on, and how the run ended once it has
export function runRecord(
  run: Pick<Run, "caller" | "args" | "firefox">,
  checkout: RunCheckout,
  started: Date,
  end?: RunEnd,
): object {
  const { caller, args, firefox } = run;
  return { caller, args, ...checkout, firefox, started: started.toISOString(), ...end };
}

export function beginning(run: Pick<Run, "args" | "firefox">, checkout: RunCheckout): string {
  const what = run.args.length === 0 ? "every test" : run.args.map(shellWord).join(" ");
  const engines = `${run.firefox ? "with" : "without"} Firefox`;
  const tree = "tree" in checkout ? ` (tree ${checkout.tree}, ${checkout.changed ? "not " : ""}HEAD's)` : "";
  return `${what}, ${engines}, at ${checkout.head}${tree}`;
}

interface Ran {
  readonly status: number;
  readonly output: string;
}

// run.json beside the run's output, so a trace there is read without rerunning; written before the run too, so one that
// is killed says whose it was
export async function playwright(run: Run, checkout: RunCheckout, started: Date, ending = endingBound): Promise<Ran> {
  const inImage = switchOn(environment.inImage, readEnvironment("inImage"), "in Playwright's image");
  const box = inImage ? openHere(root, ending) : openContainer(ending);
  removeOlderRuns(box, "ciderui-run");
  const runDir = `${box.temporary}/${runFolder("ciderui-run", started)}`;
  const output = `${box.place}${runDir}`;
  const writeRecord = (end?: RunEnd): string | undefined =>
    box.write(`${runDir}/run.json`, `${JSON.stringify(runRecord(run, checkout, started, end), null, 1)}\n`);
  const unbegun = writeRecord();
  if (unbegun !== undefined) {
    throw new Error(`pw: the run's directory ${output} was not made: ${unbegun}`);
  }
  console.log(`pw: begins: ${beginning(run, checkout)}, in ${box.name}; its output is ${output}`);
  const ended = await box.playwright(run.args, runDir, {
    [environment.firefox]: run.firefox ? "1" : "",
    [environment.testSite]: run.testSite,
  });
  const report = takeReport(box, `${runDir}/${reportFile}`);
  const status = statusOfRun(ended, report);
  const unwritten = writeRecord({ status, seconds: Math.round((Date.now() - started.getTime()) / 100) / 10 });
  if (report !== undefined) {
    console.log(reportLines(report).join("\n"));
    const refused = refusal(report);
    if (refused !== undefined) {
      console.error(`pw: refused: ${refused}`);
    }
  }
  console.log(
    unwritten === undefined
      ? `pw: the run's output is ${output}, its caller, arguments, commit and end in run.json`
      : `pw: the run's output is ${output}; its end was not written to its run.json: ${unwritten}`,
  );
  return { status, output };
}

export function callerOf(value: string | undefined): Run["caller"] {
  if (value === undefined || value === "") {
    return "pw";
  }
  if (value === "gate") {
    return value;
  }
  throw new Error(
    `${environment.caller}=${value} is refused: one-gate.json sets it to gate, and by hand it is left empty`,
  );
}

const partFlag = "--part";

// the filters that name the look tables, which --part runs itself
const lookFilters: readonly string[] = ["browser/look", "browser/look/look.spec.ts"];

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
  // -g takes its value in the same word too, -gdefault and -g=default
  const grep = rest.find((arg) => /^(-g|--grep$|--grep=)/.test(arg));
  if (grep !== undefined) {
    throw new Error(
      `pw: ${grep} beside ${partFlag}=${first}: ${partFlag} writes the -g that selects a part's cases, and Playwright reads one: leave one out (a case alone is the rerun line its failure prints)`,
    );
  }
  // whether a flag takes the word after it is Playwright's to know, so each word alone is read as a filter
  const word = rest.find((arg) => !arg.startsWith("-") && !lookFilters.includes(arg));
  if (word !== undefined) {
    const parts = [first, ...others].map((name) => `${partFlag}=${name}`).join(" ");
    throw new Error(
      `pw: ${word} beside ${parts}: ${partFlag} runs browser/look by itself and no other test, and a word alone is read as a filter: where ${word} is a flag's value, write it after the flag's long name and an equals sign, --grep-invert=dark; where it is a filter that names browser/look, leave it out; where it is one of other tests, write two runs, npm run pw -- ${parts} and npm run pw -- ${word}`,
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
    const caller = callerOf(readEnvironment("caller"));
    const checkout = caller === "gate" ? readHead("pw") : readCheckout("pw");
    process.exit((await playwright({ caller, args, firefox, testSite }, checkout, new Date())).status);
  } catch (error) {
    console.error(messageOf(error));
    process.exit(1);
  }
}
