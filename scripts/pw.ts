// npm run pw -- [playwright test's arguments]: in a container kept running per checkout, so a run after the first
// starts in a second; the container and git are run from this file alone
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { relative } from "node:path";
import { environment } from "../test/harness/environment.ts";
import { root } from "../test/harness/parts.ts";
import { buildTestSite } from "../test/zola/site.ts";
import { runDist } from "./dist.ts";

// pinned by digest at @playwright/test's version: its browsers and fonts the same on every machine
export const image =
  "mcr.microsoft.com/playwright:v1.62.1-noble@sha256:dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e";

const workdir = "/src/ciderui";
export const container = `ciderui-pw-${createHash("sha256").update(root).digest("hex").slice(0, 12)}`;

export function containerPathOf(path: string): string {
  return `${workdir}/${relative(root, path)}`;
}

export function git(args: readonly string[], who: string): string {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`${who}: git ${args.join(" ")}: ${result.stderr}`);
  }
  return result.stdout.trim();
}

function docker(args: readonly string[]): { status: number; stdout: string } {
  const result = spawnSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  return { status: result.status ?? 1, stdout: result.stdout.trim() };
}

function ensureContainer(): void {
  const running = docker(["inspect", "--format", "{{.State.Running}} {{.Config.Image}}", container]);
  if (running.status === 0 && running.stdout === `true ${image}`) {
    return;
  }
  if (running.status === 0) {
    docker(["rm", "-f", container]);
  }
  const started = docker([
    "run",
    "--detach",
    "--init",
    "--ipc=host",
    "--name",
    container,
    "--volume",
    `${root}:${workdir}:ro`,
    "--workdir",
    workdir,
    image,
    "sleep",
    "infinity",
  ]);
  // another run of this checkout may have started it first
  if (started.status !== 0 && docker(["inspect", "--format", "{{.State.Running}}", container]).stdout !== "true") {
    throw new Error(`pw: docker run ${image} failed: is Docker (OrbStack) running?`);
  }
}

export function playwrightInContainer(args: readonly string[], env: Readonly<Record<string, string>>): number {
  ensureContainer();
  const envArgs = Object.entries(env).flatMap(([key, value]) => ["--env", `${key}=${value}`]);
  const result = spawnSync("docker", ["exec", ...envArgs, container, "npx", "playwright", "test", ...args], {
    stdio: "inherit",
  });
  return result.status ?? 1;
}

export function copyFromContainer(path: string, to: string): string | undefined {
  const result = spawnSync("docker", ["cp", `${container}:${path}`, to], { encoding: "utf8" });
  return result.status === 0 ? undefined : result.stderr;
}

export function removeInContainer(path: string): void {
  spawnSync("docker", ["exec", container, "rm", "-rf", path]);
}

function writeInContainer(path: string, text: string): string | undefined {
  const dir = path.slice(0, path.lastIndexOf("/"));
  const result = spawnSync("docker", ["exec", "-i", container, "sh", "-c", `mkdir -p ${dir} && cat > ${path}`], {
    input: text,
    encoding: "utf8",
  });
  return result.status === 0 ? undefined : result.stderr;
}

interface Run {
  readonly args: readonly string[];
  readonly firefox: string;
}

// run.json beside the run's output, so a trace there is read without rerunning
export function playwright(run: Run): number {
  const runDir = `/tmp/ciderui-run-${new Date().toISOString().replaceAll(/[:.]/g, "-")}`;
  const head = git(["rev-parse", "HEAD"], "pw");
  const changed = git(["status", "--porcelain"], "pw") !== "";
  const status = playwrightInContainer(run.args, {
    [environment.firefox]: run.firefox,
    [environment.runDir]: runDir,
  });
  const record = { args: run.args, head, changed, firefox: run.firefox === "1", status };
  const unwritten = writeInContainer(`${runDir}/run.json`, JSON.stringify(record, null, 1) + "\n");
  console.log(
    unwritten === undefined
      ? `pw: the run's output is ${container}:${runDir}, its arguments and commit in run.json`
      : `pw: the run's output is ${container}:${runDir}; its run.json was not written: ${unwritten.trim()}`,
  );
  return status;
}

if (import.meta.main) {
  try {
    runDist();
    await buildTestSite();
    process.exit(playwright({ args: process.argv.slice(2), firefox: process.env[environment.firefox] ?? "" }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
