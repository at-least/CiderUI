import assert from "node:assert/strict";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { pathToFileURL } from "node:url";
import { installLocked } from "../../scripts/packages.ts";
import { readLines } from "../../scripts/pictures-lines.ts";
import { failureOf, outputOf } from "../../scripts/programs.ts";
import {
  beginning,
  callerOf,
  container,
  containerPathOf,
  git,
  image,
  keepWhileTheCheckoutExists,
  openHere,
  playwrightArgs,
  readCheckout,
  removeOlderRuns,
  runArguments,
  runRecord,
  statusOfRun,
} from "../../scripts/pw.ts";
import { appendRecord, safariRecord } from "../../scripts/records.ts";
import { readBuilds } from "../harness/built.ts";
import { inheritedEnvironment } from "../harness/environment.ts";
import { kitNamesPath } from "../harness/lint.ts";
import { root } from "../harness/parts.ts";
import type { Report } from "../harness/report.ts";
import { isRunning, keepNewest, removeLeftBehind, scratchDirectory } from "../harness/scratch.ts";
import { sweepDir } from "../harness/sheets.ts";
import { slotTablePath } from "../harness/slots.ts";
import { type Watched, watch } from "../harness/watched.ts";

const fieldOf = (from: unknown, key: string): unknown =>
  typeof from === "object" && from !== null ? Reflect.get(from, key) : undefined;

const listOf = (from: unknown, key: string): unknown[] => {
  const value = fieldOf(from, key);
  return Array.isArray(value) ? value : [];
};

const pathsOf = (from: unknown, key: string): string[] => listOf(from, key).filter((path) => typeof path === "string");

// each check of one-gate.json's parts, with what it leaves unchanged
const checksOf = (gate: unknown): { readonly name: unknown; readonly unchanged: readonly string[] }[] =>
  listOf(gate, "parts")
    .flatMap((part) => listOf(part, "checks"))
    .map((check) => ({ name: fieldOf(check, "check"), unchanged: pathsOf(check, "leaves-unchanged") }));

const stepReads = (gate: unknown, name: string): string[] =>
  listOf(gate, "parts")
    .flatMap((part) => listOf(part, "steps"))
    .filter((step) => fieldOf(step, "step") === name)
    .flatMap((step) => pathsOf(step, "reads"));

// before any test reads the checkout
const indexAtStart = git(["write-tree"], "test");

test("a path of the checkout is the container's under its mount, and the container is the checkout's own", () => {
  assert.equal(containerPathOf(join(root, "browser", "look")), "/src/ciderui/browser/look");
  assert.match(container, /^ciderui-pw-[0-9a-f]{12}$/);
});

test("git's answer is its output trimmed, and a failure is refused naming who ran it and the command", () => {
  assert.equal(git(["rev-parse", "--show-toplevel"], "test"), root);
  assert.throws(
    () => git(["rev-parse", "--verify", "--quiet", "no-such-ref"], "pictures"),
    /^Error: pictures: git rev-parse --verify --quiet no-such-ref ended with status 1, saying nothing$/,
  );
});

const checkout = { head: "c0ffee", tree: "7ee", changed: false };

test("a record is a JSON line appended, its file's directory made, kept in this Mac's caches outside every checkout", (context) => {
  const record = join(scratchDirectory(context, "ciderui-record-"), "a", "b.jsonl");
  appendRecord(record, { n: 1 });
  appendRecord(record, { n: 2, text: "two\nlines" });
  assert.equal(readFileSync(record, "utf8"), '{"n":1}\n{"n":2,"text":"two\\nlines"}\n');
  assert.equal(safariRecord, join(homedir(), "Library", "Caches", "ciderui", "safari.jsonl"));
});

test("a pw container runs with --rm and the command that watches its checkout, so it goes once the checkout does", () => {
  const args = runArguments("/somewhere/checkout");
  assert.ok(args.includes("--rm"), `docker run's arguments have no --rm: ${args.join(" ")}`);
  assert.ok(args.includes("/somewhere/checkout:/src/ciderui:ro"), `the checkout is not mounted: ${args.join(" ")}`);
  assert.deepEqual(args.slice(-6), keepWhileTheCheckoutExists("/src/ciderui", 60));
});

test("the command that watches a checkout ends once the checkout's .git is gone", (context) => {
  const scratch = scratchDirectory(context, "ciderui-checkout-");
  const folder = join(scratch, "checkout");
  const programs = join(scratch, "programs");
  mkdirSync(folder);
  mkdirSync(programs);
  writeFileSync(join(folder, ".git"), "gitdir: elsewhere\n");
  // in sleep's place, so no time is counted: the checkout goes at the command's first wait, and a second, which it makes
  // only where it did not see that, ends it by a signal
  writeFileSync(
    join(programs, "sleep"),
    `#!/bin/sh
echo "slept $1"
if [ -e "${folder}/.git" ]; then rm -r "${folder}"; else kill "$PPID"; fi
`,
    { mode: 0o755 },
  );
  const [program, ...args] = keepWhileTheCheckoutExists(folder, 60);
  assert.ok(program !== undefined, "keepWhileTheCheckoutExists returned no program");
  const { status, signal, stdout } = spawnSync(program, args, {
    encoding: "utf8",
    env: { PATH: `${programs}:/usr/bin:/bin` },
  });
  assert.deepEqual({ status, signal, stdout }, { status: 0, signal: null, stdout: "slept 60\n" });
});

const startedAt = new Date("2026-01-02T03:04:05.000Z");

test("run.json names who runs the browsers, on which commit and since when, and how the run ended once it has", () => {
  const gate = { caller: "gate", args: [], firefox: false } as const;
  assert.deepEqual(runRecord(gate, { head: "c0ffee" }, startedAt), {
    caller: "gate",
    args: [],
    head: "c0ffee",
    firefox: false,
    started: "2026-01-02T03:04:05.000Z",
  });
  const narrow = { caller: "pw", args: ["browser/look"], firefox: true } as const;
  assert.deepEqual(runRecord(narrow, { ...checkout, changed: true }, startedAt, { status: 1, seconds: 2.5 }), {
    caller: "pw",
    args: ["browser/look"],
    head: "c0ffee",
    tree: "7ee",
    changed: true,
    firefox: true,
    started: "2026-01-02T03:04:05.000Z",
    status: 1,
    seconds: 2.5,
  });
});

test("a run's first line names its tests, whether Firefox is among its engines, its commit and its tree", () => {
  assert.equal(beginning({ args: [], firefox: true }, { head: "c0ffee" }), "every test, with Firefox, at c0ffee");
  assert.equal(
    beginning({ args: ["browser/axe", "-g", "a b"], firefox: false }, { ...checkout, changed: true }),
    "browser/axe -g 'a b', without Firefox, at c0ffee (tree 7ee, not HEAD's)",
  );
});

// Playwright's, of one test that passed
const passedReport = {
  suites: [
    {
      title: "browser/axe/axe.spec.ts",
      specs: [
        {
          title: "a test",
          line: 1,
          tests: [{ status: "expected", projectName: "chromium", annotations: [], results: [{ duration: 1 }] }],
        },
      ],
    },
  ],
  errors: [],
  stats: { duration: 1 },
};

// in a stand-in for npx: writes that report where the run looks for its own
const reports = 'cp "${0%/*}/report.json" "$CIDERUI_RUN_DIR/report.json"';

interface StandIns {
  // a shell's lines in the place of npx, which runs Playwright
  readonly npx: string;
  // a stand-in for docker, for a run that is not in Playwright's image; without it the run is in the image
  readonly docker?:
    | "begins once told"
    | "never answers what ends a run"
    | "never answers once the run has ended"
    | "never answers inspect"
    | "never answers test"
    | "never answers ls";
  // what the run's process does with scripts/pw.ts as `pw` and the s that a run asked to end is given as `ending`;
  // without it, npm run pw's run
  readonly does?: string;
  // s that a run asked to end is given
  readonly ending?: number;
  // what stands in the temporary directory before the run, each a folder that holds a file
  readonly planted?: readonly string[];
}

interface StandInRun {
  readonly temporary: string;
  readonly run: ChildProcess;
  readonly watched: Watched;
  // lets a docker that "begins once told" begin
  readonly begin: () => void;
}

// docker's part for the one container of a run: what it is asked to run there runs here, its /tmp a folder of the test's
const dockerStandIn = (temporary: string, begun: string, docker: string): string => `
const { existsSync, writeFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const there = (word) => word.replaceAll("/tmp/", ${JSON.stringify(`${temporary}/`)}).replace(/^\\/tmp$/, ${JSON.stringify(temporary)});
const wait = (until) => { while (!until()) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); };
// until what asked is gone, which a test that failed has killed
const asker = process.ppid;
const neverAnswer = () => wait(() => process.ppid !== asker);
const [verb, ...words] = process.argv.slice(2);
const isOver = ${JSON.stringify(`${begun}-and-over`)};
if (${JSON.stringify(docker)}.endsWith("once the run has ended") && existsSync(isOver)) neverAnswer();
// the verb, or the program that docker exec is to run
if ([verb, words[1]].some((word) => ${JSON.stringify(docker)} === "never answers " + word)) neverAnswer();
const run = (program, args, env = {}) => {
  const { status, signal } = spawnSync(program, args.map(there), { env: { ...process.env, ...env }, stdio: "inherit" });
  if (words.includes("pw-run")) writeFileSync(isOver, "");
  process.exit(signal === null ? status : 128 + require("node:os").constants.signals[signal]);
};
if (verb === "inspect") {
  console.log(${JSON.stringify(`true ${image} ${JSON.stringify(keepWhileTheCheckoutExists("/src/ciderui", 60))}`)});
} else if (verb === "cp") {
  run("cp", [words[0].slice(words[0].indexOf(":") + 1), words[1]]);
} else if (verb === "exec") {
  const env = {};
  while (words[0].startsWith("-")) {
    if (words.shift() === "--env") {
      const [name, ...value] = words.shift().split("=");
      env[name] = there(value.join("="));
    }
  }
  words.shift();
  if (words[0] === "test") process.exit(0);
  if (words.includes("pw-end-run") && ${JSON.stringify(docker)}.endsWith("what ends a run")) neverAnswer();
  if (words.includes("pw-run") && ${JSON.stringify(docker)}.startsWith("begins")) {
    console.log("docker: asked to begin the run");
    wait(() => existsSync(${JSON.stringify(begun)}));
  }
  run(words[0], words.slice(1), env);
}
`;

const playwrightRun = `const run = { caller: "pw", args: ["browser/none"], firefox: false, testSite: "none" };
process.exit((await pw.playwright(run, { head: "c0ffee" }, new Date(), ending)).status);`;

// A test of npm run pw's run with stand-ins for the programs it starts, which it is handed here alone, so that none of
// them runs where the browsers never do
function testOfARun(name: string, body: (start: (standIns: StandIns) => StandInRun) => Promise<void>): void {
  const skip =
    process.platform === "linux"
      ? false
      : "the browsers run in Playwright's image alone, which is Linux: what ends them reads /proc, and has GNU's grep";
  test(name, { skip }, async (context) =>
    body(({ npx, docker, ending, planted = [], does = playwrightRun }) => {
      const scratch = scratchDirectory(context, "ciderui-standin-");
      const programs = join(scratch, "programs");
      const temporary = join(scratch, "temporary");
      const begun = join(scratch, "begun");
      mkdirSync(programs);
      mkdirSync(temporary);
      const put = (program: string, text: string): void => {
        writeFileSync(join(programs, program), `#!/bin/sh\n${text}\n`, { mode: 0o755 });
      };
      put("npx", npx);
      writeFileSync(join(programs, "report.json"), JSON.stringify(passedReport));
      for (const folder of planted) {
        mkdirSync(join(temporary, folder));
        writeFileSync(join(temporary, folder, "trace.zip"), "a trace");
      }
      if (docker !== undefined) {
        writeFileSync(join(programs, "docker.cjs"), dockerStandIn(temporary, begun, docker));
        put("docker", `exec "${process.execPath}" "${programs}/docker.cjs" "$@"`);
      }
      const run = spawn(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import * as pw from ${JSON.stringify(pathToFileURL(join(root, "scripts", "pw.ts")).href)};
          const ending = ${String(ending)};
          ${does}`,
        ],
        {
          env: {
            ...(docker === undefined ? { CIDERUI_IN_IMAGE: "1" } : {}),
            TMPDIR: temporary,
            PATH: `${programs}:/usr/bin:/bin`,
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      // one that a failed assertion leaves would hold the test run open
      context.after(() => run.kill("SIGKILL"));
      return {
        temporary,
        run,
        watched: watch(run),
        begin: () => {
          writeFileSync(begun, "");
        },
      };
    }),
  );
}

// the one folder a run made, and what stands in it
function madeIn(temporary: string): { readonly folder: string; readonly read: (file: string) => string } {
  const [folder = "no folder"] = readdirSync(temporary);
  return { folder, read: (file) => readFileSync(join(temporary, folder, file), "utf8") };
}

testOfARun(
  "a run stopped by a signal ends its browsers, one in a session of its own too, and writes its end",
  async (start) => {
    // a browser in a session of its own, as Playwright starts one, then a run that writes its report when it is asked to
    const { temporary, run, watched } = start({
      npx: `setsid -f sh -c 'echo $$ > "$CIDERUI_RUN_DIR/browser"; exec sleep 20'
while [ ! -s "$CIDERUI_RUN_DIR/browser" ]; do sleep 0.05; done
trap '${reports}; exit 130' INT
echo "npx: started"
for i in $(seq 400); do sleep 0.05; done`,
    });
    await watched.says("npx: started");
    run.kill("SIGTERM");
    assert.equal(await watched.ends(), 130, watched.printed());
    assert.match(watched.printed(), /^pw: SIGTERM: ending the run\npw: SIGTERM: it ended$/m);
    const { read } = madeIn(temporary);
    const browser = Number(read("browser"));
    assert.equal(isRunning(browser), false, `the browser, pid ${String(browser)}, still runs`);
    assert.match(read("run.json"), /"status": 130/);
  },
);

testOfARun("a stopped run that ends as one that passed is said to have failed", async (start) => {
  const { temporary, run, watched } = start({
    npx: `trap '${reports}; exit 0' INT
echo "npx: started"
for i in $(seq 400); do sleep 0.05; done`,
  });
  await watched.says("npx: started");
  run.kill("SIGTERM");
  assert.equal(await watched.ends(), 1, watched.printed());
  assert.match(watched.printed(), /^pw: 1 passed, 0 failed/m);
  assert.match(madeIn(temporary).read("run.json"), /"status": 1,/);
});

testOfARun("what of a run does not end when it is asked to is killed at the bound", async (start) => {
  const { run, watched } = start({
    npx: `trap '' INT
echo "npx: started"
exec sleep 20`,
    ending: 1,
  });
  await watched.says("npx: started");
  run.kill("SIGTERM");
  assert.equal(await watched.ends(), 1, watched.printed());
  assert.match(watched.printed(), /^pw: SIGTERM: what still ran after 1s was killed$/m);
  assert.match(watched.printed(), /^pw: Playwright's run was ended by SIGKILL$/m);
});

testOfARun("a run asked to end before docker has begun it does not begin", async (start) => {
  const { temporary, run, watched, begin } = start({
    npx: `echo "it ran"`,
    docker: "begins once told",
  });
  await watched.says("docker: asked to begin the run");
  run.kill("SIGTERM");
  await watched.says("pw: SIGTERM: nothing of it runs, and none of it begins from now on");
  begin();
  assert.equal(await watched.ends(), 130, watched.printed());
  assert.match(watched.printed(), /^pw: the run was ended before it began$/m);
  assert.doesNotMatch(watched.printed(), /it ran/);
  assert.match(madeIn(temporary).read("run.json"), /"status": 130/);
});

testOfARun(
  "a run that docker does not end in time is no longer waited for, and said to go on, with what ends it",
  async (start) => {
    const { run, watched } = start({
      npx: `echo "npx: started"
exec sleep 20 > /dev/null 2>&1`,
      docker: "never answers what ends a run",
      ending: 1,
    });
    await watched.says("npx: started");
    run.kill("SIGTERM");
    assert.equal(await watched.ends(), 1, watched.printed());
    assert.match(
      watched.printed(),
      /^pw: SIGTERM: the run may go on, and is no longer waited for: docker rm -f ciderui-pw-[0-9a-f]{12} ends it, with every run's output there: [^]* had not ended after 2s and was ended, saying nothing: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps$/m,
    );
  },
);

testOfARun("a second signal to a run that is ending asks nothing again", async (start) => {
  const { run, watched } = start({
    npx: `echo "npx: started"
exec sleep 20 > /dev/null 2>&1`,
    docker: "never answers what ends a run",
    ending: 1,
  });
  await watched.says("npx: started");
  // the first holds the run's process until its bound, and the others are heard after it
  run.kill("SIGINT");
  await watched.says("pw: SIGINT: ending the run");
  run.kill("SIGTERM");
  run.kill("SIGHUP");
  assert.equal(await watched.ends(), 1, watched.printed());
  assert.deepEqual(
    watched
      .printed()
      .match(/^pw: SIG[A-Z]+: (?!the run may go on).*$/gm)
      ?.toSorted(),
    ["pw: SIGHUP: the run is ending already", "pw: SIGINT: ending the run", "pw: SIGTERM: the run is ending already"],
  );
});

testOfARun(
  "a run whose report docker does not give, nor takes its end, ends at the bounds and says so",
  async (start) => {
    const { watched } = start({ npx: reports, docker: "never answers once the run has ended", ending: 1 });
    assert.equal(await watched.ends(), 1, watched.printed());
    assert.match(
      watched.printed(),
      /^pw: the run wrote no report\.json: pw: docker cp [^]* had not ended after 2s and was ended, saying nothing: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps$/m,
    );
    assert.match(
      watched.printed(),
      /^pw: the run's output is .*; its end was not written to its run\.json: pw: docker exec [^]* had not ended after 2s and was ended, saying nothing: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps$/m,
    );
  },
);

testOfARun(
  "the folder of a stopped run that docker no longer removes is left at the bound, and why is said",
  async (start) => {
    // as npm run pictures does with its container
    const { run, watched } = start({
      npx: `trap 'exit 130' INT
echo "npx: started"
for i in $(seq 400); do sleep 0.05; done`,
      docker: "never answers once the run has ended",
      ending: 1,
      does: `const box = pw.openContainer(ending);
const status = await box.playwright([], "/tmp/a-run", {});
console.log("not removed: " + box.remove("/tmp/a-run"));
process.exit(status);`,
    });
    await watched.says("npx: started");
    run.kill("SIGTERM");
    assert.equal(await watched.ends(), 130, watched.printed());
    assert.match(
      watched.printed(),
      /^not removed: pw: docker exec ciderui-pw-[0-9a-f]{12} rm -rf \/tmp\/a-run had not ended after 2s and was ended, saying nothing: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps$/m,
    );
  },
);

for (const [docker, asked] of [
  ["never answers inspect", "inspect --format .*"],
  ["never answers test", "exec ciderui-pw-[0-9a-f]{12} test -e /src/ciderui/.git"],
  ["never answers ls", "exec ciderui-pw-[0-9a-f]{12} ls /tmp"],
] as const) {
  testOfARun(`a run before which docker ${docker} does not begin, and says what was asked`, async (start) => {
    const { watched } = start({ npx: `echo "it ran"`, docker, ending: 1 });
    assert.equal(await watched.ends(), 1, watched.printed());
    assert.match(
      watched.printed(),
      new RegExp(
        `pw: docker ${asked} had not ended after 2s and was ended, saying nothing: Docker does not answer: run docker info, which hangs too where Docker does; where it answers, look at the container with docker ps$`,
        "m",
      ),
    );
    assert.doesNotMatch(watched.printed(), /it ran/);
  });
}

// the second as a shell and docker exec give it, by the status alone
for (const npx of ["kill -KILL $$", "exit 137"]) {
  testOfARun(`a run whose Playwright a signal ended is told by that signal: ${npx}`, async (start) => {
    const { watched } = start({ npx });
    assert.notEqual(await watched.ends(), 0, watched.printed());
    assert.match(watched.printed(), /^pw: Playwright's run was ended by SIGKILL$/m);
  });
}

testOfARun("a report that is cut off is told with its path, and the run's end is written", async (start) => {
  const { temporary, watched } = start({ npx: `echo '{ "suites": [' > "$CIDERUI_RUN_DIR/report.json"; exit 1` });
  assert.equal(await watched.ends(), 1, watched.printed());
  const { folder, read } = madeIn(temporary);
  assert.match(
    watched.printed(),
    new RegExp(`^pw: the run's ${temporary}/${folder}/report\\.json could not be read: `, "m"),
  );
  assert.match(read("run.json"), /"status": 1,/);
});

// no system has a pid so high
const noPid = 99_999_900;

testOfARun(
  "a run removes the folders of earlier ones but the newest ten, by when each started, and says how many",
  async (start) => {
    // the newest have the lowest pids, and the folder of a run that still goes, another kind's and one no run named stay
    const day = (pid: number, n: number): string =>
      `ciderui-run-${String(pid)}-2026-12-${String(n).padStart(2, "0")}T00-00-00-000Z`;
    const ended = Array.from({ length: 12 }, (_, i) => day(noPid - i, i + 2));
    const others = [
      day(process.pid, 1),
      "ciderui-run-by-hand",
      `ciderui-pictures-${String(noPid)}-2026-01-01T00-00-00-000Z`,
    ];
    const { temporary, watched } = start({ npx: "exit 1", planted: [...ended, ...others] });
    await watched.ends();
    const [made = "no folder", ...rest] = readdirSync(temporary).filter(
      (name) => ![...ended, ...others].includes(name),
    );
    assert.deepEqual(rest, []);
    assert.deepEqual(readdirSync(temporary).toSorted(), [...ended.slice(2), ...others, made].toSorted());
    assert.match(
      watched.printed(),
      /^pw: removed 2 folders of earlier runs, .*\/ciderui-run-\*, all but the newest 10$/m,
    );
  },
);

test("a folder that cannot be removed keeps no other from being removed, and each is counted as what became of it", (context) => {
  const temporary = scratchDirectory(context, "ciderui-older-");
  const names = Array.from(
    { length: 13 },
    (_, i) => `ciderui-run-${String(noPid)}-2026-12-${String(i + 10)}T00-00-00-000Z`,
  );
  for (const name of names) {
    mkdirSync(join(temporary, name));
  }
  const here = openHere(root);
  const [, stays = ""] = names;
  const box = {
    ...here,
    temporary,
    temporaries: () => readdirSync(temporary),
    // node takes no path with a NUL in it, whoever asks
    remove: (...paths: readonly string[]) =>
      here.remove(...paths.map((path) => (path.endsWith(stays) ? `${path}\0` : path))),
  };
  const printed: unknown[] = [];
  const say = (line: unknown): void => {
    printed.push(line);
  };
  context.mock.method(console, "log", say);
  context.mock.method(console, "error", say);
  removeOlderRuns(box, "ciderui-run");
  assert.deepEqual(readdirSync(temporary).toSorted(), [stays, ...names.slice(3)]);
  assert.match(String(printed[0]), /^pw: removed 2 folders of earlier runs, /);
  assert.match(String(printed[1]), /^pw: 1 more could not be removed: .*null bytes/);
  assert.equal(printed.length, 2);
});

testOfARun("run.json is there while the run goes, with no end, and holds its end after", async (start) => {
  const { temporary, watched } = start({
    npx: `cp "$CIDERUI_RUN_DIR/run.json" "$CIDERUI_RUN_DIR/seen.json"; ${reports}; exit 3`,
  });
  assert.equal(await watched.ends(), 3, watched.printed());
  const { folder, read } = madeIn(temporary);
  const line = (file: string): string => JSON.stringify(JSON.parse(read(file)));
  assert.match(line("seen.json"), /^{"caller":"pw",.*"head":"c0ffee",.*"started":"[^"]+Z"}$/);
  assert.match(line("run.json"), /"started":"[^"]+Z","status":3,"seconds":[\d.]+}$/);
  assert.match(
    watched.printed(),
    new RegExp(`^pw: begins: browser/none, without Firefox, at c0ffee, in .*${folder}$`, "m"),
  );
});

test("the checkout read is HEAD's commit, the working tree's own tree, and whether that is HEAD's", () => {
  const read = readCheckout("test");
  const dirty = git(["status", "--porcelain"], "test") !== "";
  assert.equal(read.head, git(["rev-parse", "HEAD"], "test"));
  assert.equal(read.tree === git(["rev-parse", "HEAD^{tree}"], "test"), !dirty);
  assert.match(read.tree, /^[0-9a-f]{40}$/);
  assert.equal(read.changed, dirty);
});

test("reading the checkout leaves git's index as it was, a change not staged by it", () => {
  readCheckout("test");
  assert.equal(
    git(["write-tree"], "test"),
    indexAtStart,
    "readCheckout staged the working tree in the checkout's own index",
  );
});

test("reading a checkout names the tree its commit will have and writes nothing into the repository's objects", (context) => {
  // a colon in its path, which git's list of object directories is split at
  const repository = join(scratchDirectory(context, "ciderui-tree-test-"), "a:b");
  mkdirSync(repository);
  const own = (...args: readonly string[]): string =>
    git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout: repository });
  own("init", "--quiet");
  // a change of a file's inode, which no filesystem sets back, tells git nothing here: its time and its size do
  own("config", "core.trustctime", "false");
  const [held, index] = [join(repository, "held"), join(repository, ".git", "index")];
  const second = new Date("2026-01-02T03:04:05.000Z");
  writeFileSync(join(repository, "unchanged"), "in the first commit alone");
  writeFileSync(held, "one");
  utimesSync(held, second, second);
  own("add", "--all");
  own("commit", "--quiet", "--message", "one");
  // edited in the second its index was written, its size the same, and read later: git reads such a file again by the
  // index's time
  utimesSync(index, second, second);
  writeFileSync(held, "two");
  utimesSync(held, second, second);
  writeFileSync(join(repository, "key"), "in no commit");
  const objects = (): string[] =>
    readdirSync(join(repository, ".git", "objects"), { recursive: true, encoding: "utf8" });
  const before = objects();
  const { tree, changed } = readCheckout("test", repository);
  assert.deepEqual(objects(), before, "readCheckout wrote into the repository's objects");
  assert.equal(changed, true);
  own("add", "--all");
  own("commit", "--quiet", "--message", "two");
  assert.equal(own("rev-parse", "HEAD^{tree}"), tree);
  assert.deepEqual(readCheckout("test", repository), { head: own("rev-parse", "HEAD"), tree, changed: false });
});

test("the commits a push to main would publish are read for their lines, and none that main holds", (context) => {
  const repository = scratchDirectory(context, "ciderui-lines-");
  const own = (...args: readonly string[]): string =>
    git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout: repository });
  const commit = (path: string, message: string): string => {
    mkdirSync(dirname(join(repository, path)), { recursive: true });
    writeFileSync(join(repository, path), message);
    own("add", "--all");
    own("commit", "--quiet", "--message", message);
    return own("rev-parse", "--short", "HEAD");
  };
  const refused = (): string[] =>
    [...readLines(repository).refused.matchAll(/^ {2}(\S+) "/gm)].map(([, id = ""]) => id);
  own("init", "--quiet", "--initial-branch", "main");
  commit("dist/site.css", "Published with no line");
  own("update-ref", "refs/remotes/origin/main", "HEAD");
  assert.deepEqual(readLines(repository), { count: 0, held: "origin/main", refused: "" });
  // as one-gate test-main has a clone: main's tip in a ref of its own, and origin/main where it was
  const held = commit("dist/site.css", "On main since, with no line");
  assert.deepEqual(refused(), [held]);
  own("update-ref", "refs/one-gate/background", "HEAD");
  assert.deepEqual(readLines(repository), {
    count: 0,
    held: "origin/main and refs/one-gate/background",
    refused: "",
  });
  const lacking = [
    "components/site/pill-button/pill-button.css",
    "components/site/pill-button/examples/default.html",
    "dist/site.css",
    "fonts/inter.woff2",
  ].map((path) => commit(path, `${path} drawn otherwise`));
  commit("components/site/pill-button/pill-button.css", "A line\n\nPictures-changed: none");
  for (const path of [
    "components/site/pill-button/pill-button.look.ts",
    "dist/console-confirm.js",
    "README.md",
    "styles/index.css",
  ]) {
    commit(path, "Nothing a picture is drawn from");
  }
  assert.deepEqual(refused(), lacking);
  // a merge that takes both sides as they are has nothing of its own, and one that writes another text has
  const side = (message: string): void => {
    own("checkout", "--quiet", "-b", "side", "HEAD~1");
    commit("dist/site.css", `The side's ${message}\n\nPictures-changed: none`);
    own("checkout", "--quiet", "main");
  };
  commit("README.md", "main goes on");
  side("one");
  own("merge", "--quiet", "--no-edit", "side");
  assert.deepEqual(refused(), lacking);
  own("branch", "--quiet", "-D", "side");
  commit("dist/site.css", "main's own\n\nPictures-changed: none");
  side("other");
  assert.throws(() => own("merge", "--quiet", "side"), /ended with status 1/);
  assert.deepEqual(refused(), lacking);
  assert.deepEqual([...lacking, commit("dist/site.css", "Both sides in one")], refused());
});

test("a clone that cannot tell which commits are new is refused with the command that makes it, which does", (context) => {
  const scratch = scratchDirectory(context, "ciderui-clones-");
  const [origin, clone] = [join(scratch, "origin"), join(scratch, "clone")];
  mkdirSync(join(origin, "dist"), { recursive: true });
  const at =
    (checkoutOf: string) =>
    (...args: readonly string[]): string =>
      git(["-c", "user.name=test", "-c", "user.email=test@localhost", ...args], "test", { checkout: checkoutOf });
  const published = at(origin);
  published("init", "--quiet", "--initial-branch", "main");
  for (const branch of ["main", "work"]) {
    if (branch !== "main") {
      published("switch", "--quiet", "--create", branch);
    }
    writeFileSync(join(origin, "dist", `${branch}.css`), "a sheet");
    published("add", "--all");
    published("commit", "--quiet", "--message", `${branch}\n\nPictures-changed: none`);
  }
  // a clone by a path is never shallow
  at(scratch)("clone", "--quiet", "--depth", "1", "--branch", "work", `file://${origin}`, clone);
  const mended = (why: RegExp): void => {
    assert.throws(
      () => readLines(clone),
      (error) => {
        const [, reason = "", command = ""] =
          /^pictures: (.*): run git (.*)$/.exec(
            failureOf(() => {
              throw error;
            }) ?? "",
          ) ?? [];
        assert.match(reason, why);
        at(clone)(...command.split(" "));
        return true;
      },
    );
  };
  mended(/^this clone is shallow, /);
  mended(/^this clone has no origin\/main, /);
  assert.deepEqual(readLines(clone), { count: 1, held: "origin/main", refused: "" });
});

test("a scratch directory is removed when its test ends", () => {
  const endings: (() => void)[] = [];
  const dir = scratchDirectory(
    {
      after: (remove) => {
        endings.push(remove);
      },
    },
    "ciderui-scratch-",
  );
  writeFileSync(join(dir, "file"), "kept until the end");
  assert.equal(endings.length, 1);
  endings[0]?.();
  assert.equal(existsSync(dir), false);
});

test("no test makes a directory under the system's temporary one but through scratchDirectory, which removes it", () => {
  const read = globSync("{browser,reference}/**/*.ts", { cwd: root });
  assert.ok(read.includes("browser/scripts/scripts.test.ts"), "the glob reads no test file: point it at the tests");
  const own = read.filter(
    (file) => file !== "browser/harness/scratch.ts" && /\btmpdir\(/.test(readFileSync(join(root, file), "utf8")),
  );
  assert.deepEqual(own, [], "write scratchDirectory(context, prefix) (browser/harness/scratch.ts) in each");
});

test("npm run pw's --part=<name> is the part's look table alone, every other argument Playwright's unchanged", () => {
  assert.deepEqual(playwrightArgs(["browser/axe", "--project=chromium"]), ["browser/axe", "--project=chromium"]);
  assert.deepEqual(playwrightArgs([]), []);
  assert.deepEqual(playwrightArgs(["--part=pill-button", "--project=chromium"]), [
    "browser/look",
    "-g",
    String.raw`look\.spec\.ts (pill-button) `,
    "--project=chromium",
  ]);
  assert.deepEqual(playwrightArgs(["--grep-invert=dark", "--part=pill-button", "--part=list"]), [
    "browser/look",
    "-g",
    String.raw`look\.spec\.ts (pill-button|list) `,
    "--grep-invert=dark",
  ]);
  for (const own of ["browser/look", "browser/look/look.spec.ts"]) {
    assert.deepEqual(playwrightArgs(["--part=pill-button", own]), [
      "browser/look",
      "-g",
      String.raw`look\.spec\.ts (pill-button) `,
      own,
    ]);
  }
  assert.throws(() => playwrightArgs(["--part=bnt"]), /^Error: no part bnt: a part is a directory of/);
  assert.throws(
    () => playwrightArgs(["--part", "pill-button"]),
    /^Error: pw: --part names its part after an equals sign: write --part=<name>$/,
  );
  for (const [grep, ...rest] of [
    ["-g", "default"],
    ["--grep", "default"],
    ["--grep=default"],
    ["-g=default"],
    ["-gdefault"],
  ] as const) {
    assert.throws(() => playwrightArgs(["--part=pill-button", grep, ...rest]), {
      message: `pw: ${grep} beside --part=pill-button: --part writes the -g that selects a part's cases, and Playwright reads one: leave one out (a case alone is the rerun line its failure prints)`,
    });
  }
  for (const [args, word] of [
    [["browser/rules/outline.spec.ts", "--part=pill-button"], "browser/rules/outline.spec.ts"],
    [["--part=pill-button", "--project=chromium", "outline"], "outline"],
    [["--part=pill-button", "--headed", "browser/axe"], "browser/axe"],
    [["--part=pill-button", "-x", "axe"], "axe"],
    [["--part=pill-button", "--grep-invert", "dark"], "dark"],
    [["--part=pill-button", "browser/look/"], "browser/look/"],
    [["--part=pill-button", "look.spec.ts"], "look.spec.ts"],
  ] as const) {
    assert.throws(() => playwrightArgs(args), {
      message: `pw: ${word} beside --part=pill-button: --part runs browser/look by itself and no other test, and a word alone is read as a filter: where ${word} is a flag's value, write it after the flag's long name and an equals sign, --grep-invert=dark; where it is a filter that names browser/look, leave it out; where it is one of other tests, write two runs, npm run pw -- --part=pill-button and npm run pw -- ${word}`,
    });
  }
});

// the pid of a process that has ended, whose parent was told so, by the signal it waits for, and never collects it
async function endedAndNotCollected(context: TestContext): Promise<number> {
  const parent = spawn(
    "perl",
    [
      "-e",
      `use POSIX; $| = 1; $SIG{CHLD} = sub {};
sigprocmask(SIG_BLOCK, POSIX::SigSet->new(SIGCHLD));
my $child = fork // die "no fork: $!";
exit 0 if $child == 0;
sigsuspend(POSIX::SigSet->new);
print "ended $child\\n";
sleep 60;`,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  context.after(() => parent.kill("SIGKILL"));
  const watched = watch(parent);
  // the line comes in one write; a warning of perl's own, as of a locale the machine has not, may stand before it
  await watched.says("ended ");
  const pid = /ended (\d+)\n/.exec(watched.printed())?.[1];
  assert.ok(pid !== undefined, `perl printed no line "ended <number>": ${watched.printed()}`);
  return Number(pid);
}

test("a process that has ended runs no longer, though its parent has not collected it, which macOS does not tell", async (context) => {
  const ended = await endedAndNotCollected(context);
  // it is still there: no other process has its pid, and a signal is taken
  assert.equal(process.kill(ended, 0), true);
  assert.equal(isRunning(ended), process.platform === "darwin", `pid ${String(ended)}`);
  assert.equal(isRunning(process.pid), true);
});

test("what a run no longer going left in a cache is removed, and a running one's kept, another user's too", (context) => {
  const cache = scratchDirectory(context, "ciderui-cache-");
  // no system has pid 99999999; pid 1 refuses the signal (EPERM)
  for (const entry of [
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
    String(process.pid),
    "1-2026-12-13T00-00-00-000Z",
    "99999999-2026-12-12T00-00-00-000Z",
    "99999999",
    "loose",
    "-no-pid",
    "0-no-pid",
  ]) {
    mkdirSync(join(cache, entry));
  }
  removeLeftBehind(cache);
  assert.deepEqual(readdirSync(cache).toSorted(), [
    "1-2026-12-13T00-00-00-000Z",
    String(process.pid),
    `${String(process.pid)}-2026-12-13T00-00-00-000Z`,
  ]);
});

test("a run ends with Playwright's status, and with 1 where that is 0 and it left no report or one that is refused", () => {
  const report = (passed: number): Report => ({
    failures: [],
    errors: [],
    ranInNone: [],
    tally: { passed, failed: 0, skipped: 0, reasons: new Map(), files: new Map(), ms: 1 },
  });
  assert.equal(statusOfRun(0, report(1)), 0);
  assert.equal(statusOfRun(0, report(0)), 1);
  assert.equal(statusOfRun(0, undefined), 1);
  assert.equal(statusOfRun(130, report(1)), 130);
});

test("a run is the gate's where one-gate.json says so, by hand else, and any other caller is refused", () => {
  assert.equal(callerOf("gate"), "gate");
  assert.equal(callerOf(""), "pw");
  assert.equal(callerOf(undefined), "pw");
  assert.throws(() => callerOf("ci"), /^Error: CIDERUI_CALLER=ci is refused: /);
});

test("in Playwright's image a run's files are written, copied and removed in place, an error returned", (context) => {
  const folder = scratchDirectory(context, "ciderui-here-");
  const box = openHere(folder);
  const written = join(folder, "run", "run.json");
  assert.equal(box.place, "");
  assert.equal(box.write(written, "{}\n"), undefined);
  assert.equal(box.copyFrom(written, join(folder, "copy.json")), undefined);
  assert.equal(readFileSync(join(folder, "copy.json"), "utf8"), "{}\n");
  box.remove(join(folder, "run"));
  assert.match(box.copyFrom(written, join(folder, "copy.json")) ?? "copied", /^ENOENT/);
});

test("npm's packages are installed where node_modules is not what the lockfile pins, by npm's own word, and a failed install is tried again", (context) => {
  const folder = scratchDirectory(context, "ciderui-packages-");
  // a package's folder is all npm compares: nothing is fetched for one that is there
  const put = (name: string, version: string): void => {
    mkdirSync(join(folder, "node_modules", name), { recursive: true });
    writeFileSync(join(folder, "node_modules", name, "package.json"), JSON.stringify({ name, version }));
  };
  const pinned = { one: "1.0.0", two: "2.0.0" };
  const locked: Record<string, object> = { "": { dependencies: pinned } };
  for (const [name, version] of Object.entries(pinned)) {
    const resolved = `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`;
    locked[`node_modules/${name}`] = { version, resolved, integrity: "sha512-AA==" };
  }
  writeFileSync(join(folder, "package.json"), JSON.stringify({ dependencies: pinned }));
  writeFileSync(join(folder, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages: locked }));
  const printed = context.mock.method(console, "log", () => {});
  let installs = 0;
  const installed = (): string => {
    const before = installs;
    const said = installLocked(folder, () => {
      installs += 1;
      put("one", "1.0.0");
      put("two", "2.0.0");
    });
    assert.equal(said.endsWith("nothing installed"), installs === before, said);
    return installs === before ? "nothing installed" : String(printed.mock.calls.at(-1)?.arguments[0]);
  };
  const installing = (differs: string): string =>
    `packages: node_modules is not package-lock.json's: ${differs}: installing by npm ci`;
  assert.throws(
    () =>
      installLocked(folder, () => {
        throw new Error("npm ci failed");
      }),
    /^Error: npm ci failed$/,
  );
  assert.equal(installed(), installing("one 1.0.0 is missing, two 2.0.0 is missing"));
  assert.equal(installed(), "nothing installed");
  put("one", "1.2.0");
  assert.equal(installed(), installing("one 1.2.0 stands in the place of one 1.0.0"));
  rmSync(join(folder, "node_modules", "two"), { recursive: true });
  assert.equal(installed(), installing("two 2.0.0 is missing"));
  put("three", "3.0.0");
  assert.equal(installed(), installing("three 3.0.0 is in no lockfile"));
});

// node scripts/packages.ts's part in a checkout of the test's own, whose lockfile pins one package that bundles another and
// is no system's here, so npm opens its tarball to plan and installs none
async function bundling(context: TestContext): Promise<{
  readonly folder: string;
  readonly asked: readonly string[];
  readonly closes: () => Promise<void>;
  readonly packages: (cache: string) => Promise<{ readonly status: number | null; readonly printed: string }>;
}> {
  const folder = scratchDirectory(context, "ciderui-bundling-");
  const put = (path: string, value: object): void => {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), JSON.stringify(value));
  };
  const bundle = { name: "bundle", version: "1.0.0", dependencies: { inner: "^1.0.0" }, cpu: ["none"] };
  put("package/package.json", { ...bundle, bundleDependencies: ["inner"] });
  put("package/node_modules/inner/package.json", { name: "inner", version: "1.0.0" });
  outputOf("test", "tar", ["-czf", join(folder, "bundle.tgz"), "-C", folder, "package"]);
  const tarball = readFileSync(join(folder, "bundle.tgz"));
  const asked: string[] = [];
  const registry = createServer((request, response) => {
    asked.push(request.url ?? "");
    response.end(tarball);
  });
  registry.listen(0, "127.0.0.1");
  await once(registry, "listening");
  const closes = async (): Promise<void> => {
    registry.closeAllConnections();
    if (registry.listening) {
      registry.close();
      await once(registry, "close");
    }
  };
  context.after(closes);
  const address = registry.address();
  assert.ok(typeof address === "object" && address !== null, `the registry has no port: ${JSON.stringify(address)}`);
  const optionalDependencies = { bundle: "1.0.0" };
  put("checkout/package.json", { optionalDependencies });
  put("checkout/package-lock.json", {
    lockfileVersion: 3,
    packages: {
      "": { optionalDependencies },
      "node_modules/bundle": {
        ...bundle,
        bundleDependencies: ["inner"],
        resolved: `http://127.0.0.1:${String(address.port)}/bundle.tgz`,
        integrity: `sha512-${createHash("sha512").update(tarball).digest("base64")}`,
        optional: true,
      },
    },
  });
  return {
    folder,
    asked,
    closes,
    packages: async (cache) => {
      const run = spawn(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import { installLocked } from ${JSON.stringify(pathToFileURL(join(root, "scripts", "packages.ts")).href)};
          try {
            console.log(installLocked(${JSON.stringify(join(folder, "checkout"))}, () => console.log("npm ci")));
          } catch (error) {
            console.log(error.message);
            process.exit(1);
          }`,
        ],
        {
          env: inheritedEnvironment({ npm_config_cache: join(folder, cache), npm_config_fetch_retries: "0" }),
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      context.after(() => run.kill("SIGKILL"));
      const watched = watch(run);
      return { status: await watched.ends(), printed: watched.printed() };
    },
  };
}

test("a tarball that npm needs to plan and its cache lacks is fetched into it once, and nothing is installed for it", async (context) => {
  const { asked, closes, packages } = await bundling(context);
  const same = { status: 0, printed: "packages: node_modules holds what package-lock.json pins, nothing installed\n" };
  assert.deepEqual(await packages("cache"), same);
  assert.deepEqual(asked, ["/bundle.tgz"]);
  await closes();
  assert.deepEqual(await packages("cache"), same, "with the registry gone, npm's cache holds what it needs");
  // with neither, node_modules is left as it is
  const { status, printed } = await packages("another cache");
  assert.equal(status, 1, printed);
  assert.match(
    printed,
    /^packages: npm install --dry-run .* could not compare node_modules with package-lock\.json, and nothing was installed: .*ECONNREFUSED/,
  );
  assert.doesNotMatch(printed, /^npm ci$/m);
});

test("what npm prints that is no JSON is shown with the command that printed it", (context) => {
  const programs = scratchDirectory(context, "ciderui-npm-");
  writeFileSync(join(programs, "npm"), "#!/bin/sh\necho 'npm is not itself'\n", { mode: 0o755 });
  assert.throws(
    () =>
      outputOf("test", process.execPath, [join(root, "scripts", "packages.ts")], {
        env: { PATH: programs },
        bound: 60_000,
      }),
    /: packages: npm install --dry-run --prefer-offline --json --no-audit --no-fund printed what is no JSON: npm is not itself$/,
  );
});

test("of a folder's files the newest written stay", (context) => {
  const folder = scratchDirectory(context, "ciderui-newest-");
  for (const [name, second] of [
    ["a", 3],
    ["b", 1],
    ["c", 2],
    ["d", 4],
  ] as const) {
    writeFileSync(join(folder, name), "");
    utimesSync(join(folder, name), second, second);
  }
  keepNewest(folder, 2);
  assert.deepEqual(readdirSync(folder).toSorted(), ["a", "d"]);
});

test("a script given a word it does not know refuses it, saying how it is called, before it does anything", () => {
  for (const [script, words, said] of [
    ["linux", ["aarch64"], "no word aarch64 is known: call scripts/linux.sh with none"],
    ["plugin", ["Shared"], "no target Shared of Tests/LintFixture holds a refusal: name one of Site Page Shop"],
    ["plugin", ["Page Shop"], "no target Page Shop of Tests/LintFixture holds a refusal"],
    ["plugin", ["Site", "Page"], "Page after Site: call scripts/plugin.sh with one target's name"],
    ["typedhtml-pin", ["a", "b"], "given 2 words: call scripts/typedhtml-pin.sh with one Package.resolved"],
    ["compile-fail", ["a", "b"], "b after a: call scripts/compile-fail.sh with one fixture's name"],
  ] as const) {
    // no program of a PATH but the shell's own: a script that went on would fail otherwise
    const ran = spawnSync("/bin/bash", [join(root, "scripts", `${script}.sh`), ...words], {
      encoding: "utf8",
      env: { PATH: "" },
    });
    assert.equal(ran.status, 2, `${script}: ${ran.stderr}`);
    assert.ok(ran.stderr.startsWith(`${script}: ${said}`), ran.stderr);
  }
  for (const [script, words, said] of [
    ["dist", ["site"], "no word site is known: call npm run dist with none, and it builds every sheet"],
    [
      "generate",
      ["icons"],
      "no word icons is known: call npm run generate with none, and it writes every generated file",
    ],
    [
      "packages",
      ["--force"],
      "no word --force is known: call node scripts/packages.ts with none, and it installs what package-lock.json pins",
    ],
    [
      "pictures",
      ["HEAD~1", "HEAD"],
      "no word HEAD is known: call npm run pictures -- <base> with one commit, or with none for origin/main",
    ],
  ] as const) {
    const ran = spawnSync(process.execPath, [join(root, "scripts", `${script}.ts`), ...words], {
      encoding: "utf8",
      env: { PATH: "" },
    });
    assert.deepEqual([ran.status, ran.stderr], [1, `${said}\n`], script);
  }
});

test("a Package.resolved that pins no TypedHTML is refused with what it does pin, and one that does is answered its version", (context) => {
  const folder = scratchDirectory(context, "ciderui-pins-");
  const resolved = join(folder, "Package.resolved");
  const ran = (...pins: readonly (readonly [identity: string, version: string])[]): readonly unknown[] => {
    // as SwiftPM writes it, a space on both sides of each colon
    writeFileSync(
      resolved,
      JSON.stringify(
        { pins: pins.map(([identity, version]) => ({ identity, state: { version } })), version: 3 },
        null,
        2,
      ).replaceAll('": ', '" : '),
    );
    const { status, stdout, stderr } = spawnSync(join(root, "scripts", "typedhtml-pin.sh"), [resolved], {
      encoding: "utf8",
    });
    return [status, stdout, stderr];
  };
  const refused = (pinned: string): string =>
    `typedhtml-pin: ${resolved} pins no version of a package whose "identity" is typed-html (it pins: ${pinned}): where one of those is TypedHTML, write that identity, as it stands there, in place of typed-html in the sed pattern of scripts/typedhtml-pin.sh; where none is, run swift package resolve --package-path ${folder}\n`;
  assert.deepEqual(ran(), [1, "", refused("none")]);
  assert.deepEqual(ran(["typed-markup", "1.2.3"]), [1, "", refused("typed-markup")]);
  assert.deepEqual(ran(["swift-nio", "2.0.0"], ["typed-markup", "1.2.3"]), [1, "", refused("swift-nio typed-markup")]);
  assert.deepEqual(ran(["swift-nio", "2.0.0"], ["typed-html", "1.2.3"]), [0, "1.2.3\n", ""]);
});

// the scripts that one starts with, its own and those that what it imports imports
function scriptsOf(script: string, found = new Set<string>()): Set<string> {
  if (!found.has(script)) {
    found.add(script);
    for (const [, from = ""] of readFileSync(join(root, script), "utf8").matchAll(
      /^(?:import|\}) .*from "(\..*)";$/gm,
    )) {
      scriptsOf(join(dirname(script), from), found);
    }
  }
  return found;
}

test("the gate's browsers step reads every script that npm run pw is made of", () => {
  const gate: unknown = JSON.parse(readFileSync(join(root, "one-gate.json"), "utf8"));
  const reads = stepReads(gate, "browsers");
  const opened = [...scriptsOf("scripts/pw.ts")];
  assert.ok(opened.includes("scripts/words.ts"), `scripts/pw.ts is made of no scripts/words.ts: ${opened.join(" ")}`);
  assert.deepEqual(
    opened.filter((path) => !reads.some((place) => path === place || path.startsWith(`${place}/`))),
    [],
    'a change of one would not run the browsers: add each to "reads" of the step browsers in one-gate.json',
  );
});

test("the gate's dist check holds every file of git's that npm run dist writes", () => {
  const gate: unknown = JSON.parse(readFileSync(join(root, "one-gate.json"), "utf8"));
  const held = checksOf(gate).find(({ name }) => name === "dist")?.unchanged ?? [];
  const written = [
    ...readBuilds()
      .map(({ output }) => output)
      .filter((output) => !join(root, output).startsWith(sweepDir)),
    slotTablePath,
    kitNamesPath,
  ];
  assert.ok(written.includes("dist/site.css"), `npm run dist writes no dist/site.css: ${written.join(" ")}`);
  assert.deepEqual(
    written.filter((path) => !held.some((place) => path === place || path.startsWith(`${place}/`))),
    [],
    'a stale one would pass the gate: add each to "leaves-unchanged" of the check dist in one-gate.json',
  );
});
