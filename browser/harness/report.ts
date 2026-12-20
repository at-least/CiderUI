// What a run's report.json (Playwright's JSON reporter, playwright.config.ts) says: each failure with the line that
// reruns it alone, the tally with the slowest files, and why the run is refused; npm run pw prints them, by hand and in
// the gate.
import { staleProject } from "./page.ts";

const slowestShown = 3;

export interface Failure {
  readonly file: string;
  readonly line: number;
  readonly project: string;
  readonly title: string;
  readonly messages: readonly string[];
  readonly traces: readonly string[];
}

export interface Tally {
  // the stale project's one test, which passes in any run, is not counted
  readonly passed: number;
  readonly failed: number;
  readonly skipped: number;
  // each file's seconds with the describe titles of its tests, summed over the engines
  readonly files: ReadonlyMap<string, number>;
  readonly ms: number;
}

export interface Report {
  readonly failures: readonly Failure[];
  // an error outside any test (a config's, a setup's import)
  readonly errors: readonly string[];
  readonly tally: Tally;
}

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function list(value: unknown, at: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(
      `report.json: ${at} is not a list: Playwright's JSON reporter changed its form; read it and match it here`,
    );
  }
  return value;
}

function field(value: unknown, key: string, at: string): unknown {
  if (!isObject(value)) {
    throw new Error(
      `report.json: ${at} is not an object: Playwright's JSON reporter changed its form; read it and match it here`,
    );
  }
  return value[key];
}

function text(value: unknown, at: string): string {
  if (typeof value !== "string") {
    throw new Error(
      `report.json: ${at} is not text: Playwright's JSON reporter changed its form; read it and match it here`,
    );
  }
  return value;
}

function count(value: unknown, at: string): number {
  if (typeof value !== "number") {
    throw new Error(
      `report.json: ${at} is not a number: Playwright's JSON reporter changed its form; read it and match it here`,
    );
  }
  return value;
}

function messages(errors: unknown, at: string): string[] {
  return list(errors, at).map((error) => {
    const message = field(error, "message", at);
    return typeof message === "string" ? message : "an error with no message";
  });
}

interface Walked {
  readonly failures: Failure[];
  readonly files: Map<string, number>;
  passed: number;
  failed: number;
  skipped: number;
}

function walk(suite: unknown, file: string, describes: readonly string[], into: Walked): void {
  const title = text(field(suite, "title", "a suite's title"), "a suite's title");
  // a file's suite is titled by its path; a describe's nests in it
  const inFile = file === "" ? title : file;
  const path = file === "" ? describes : [...describes, title];
  const timed = [inFile, ...path].join(" ");
  for (const spec of list(field(suite, "specs", `${inFile}'s specs`), `${inFile}'s specs`)) {
    const specTitle = text(field(spec, "title", `a spec of ${inFile}`), `a spec of ${inFile}`);
    for (const one of list(field(spec, "tests", `${specTitle}'s tests`), `${specTitle}'s tests`)) {
      const status = text(field(one, "status", `${specTitle}'s status`), `${specTitle}'s status`);
      const project = text(field(one, "projectName", `${specTitle}'s project`), `${specTitle}'s project`);
      const results = list(field(one, "results", `${specTitle}'s results`), `${specTitle}'s results`);
      for (const result of results) {
        into.files.set(
          timed,
          (into.files.get(timed) ?? 0) + count(field(result, "duration", "a duration"), "a duration"),
        );
      }
      if (status === "skipped") {
        into.skipped++;
      } else if (status === "expected") {
        into.passed += project === staleProject.name ? 0 : 1;
      } else {
        into.failed++;
        into.failures.push({
          file: inFile,
          line: count(field(spec, "line", `${specTitle}'s line`), `${specTitle}'s line`),
          project,
          title: specTitle,
          messages: results.flatMap((result) =>
            messages(field(result, "errors", "a result's errors"), "a result's errors"),
          ),
          traces: results.flatMap((result) =>
            list(field(result, "attachments", "a result's attachments"), "a result's attachments").flatMap(
              (attachment) => {
                const traced = field(attachment, "path", "an attachment's path");
                return field(attachment, "name", "an attachment's name") === "trace" && typeof traced === "string"
                  ? [traced]
                  : [];
              },
            ),
          ),
        });
      }
    }
  }
  const nested = field(suite, "suites", `${inFile}'s suites`);
  for (const inner of nested === undefined ? [] : list(nested, `${inFile}'s suites`)) {
    walk(inner, inFile, path, into);
  }
}

export function readReport(json: unknown): Report {
  const into: Walked = { failures: [], files: new Map(), passed: 0, failed: 0, skipped: 0 };
  for (const suite of list(field(json, "suites", "the report's suites"), "the report's suites")) {
    walk(suite, "", [], into);
  }
  const stats = field(json, "stats", "the report's stats");
  return {
    failures: into.failures,
    errors: messages(field(json, "errors", "the report's errors"), "the report's errors"),
    tally: {
      passed: into.passed,
      failed: into.failed,
      skipped: into.skipped,
      files: into.files,
      ms: count(field(stats, "duration", "the report's duration"), "the report's duration"),
    },
  };
}

export function summary(tally: Tally): string {
  const slowest = [...tally.files]
    .toSorted(([, a], [, b]) => b - a)
    .slice(0, slowestShown)
    .map(([file, ms]) => `${file} ${(ms / 1000).toFixed(1)}s`)
    .join(", ");
  const skipped = tally.skipped > 0 ? `, ${String(tally.skipped)} skipped` : "";
  return `pw: ${String(tally.passed)} passed, ${String(tally.failed)} failed${skipped} in ${(tally.ms / 1000).toFixed(1)}s; slowest: ${slowest}`;
}

// why the run is refused whatever status Playwright ended with, or undefined
export function refusal(report: Report): string | undefined {
  if (report.errors.length > 0) {
    return `${String(report.errors.length)} errors outside any test`;
  }
  if (report.tally.failed > 0) {
    return `${String(report.tally.failed)} tests failed`;
  }
  return report.tally.passed === 0 ? "no test of an engine's project passed" : undefined;
}

// the mark OneGate shows a failed program's lines by, so that its refusal holds what each failure says
const marked = (said: string): string[] => said.split("\n").map((line) => `↳ ${line}`);

// each failure, with the line that reruns it alone and its trace, the container's; then the tally
export function reportLines(report: Report): string[] {
  const failures = report.failures.flatMap((failure) => [
    "",
    `✘ [${failure.project}] ${failure.title} (${failure.file}:${String(failure.line)})`,
    ...failure.messages.flatMap(marked),
    `↳ rerun: ${rerun(failure.file, failure.project, failure.title)}`,
    ...failure.traces.map((trace) => `↳ trace: ${trace} (the container's; npx playwright show-trace reads it)`),
  ]);
  const errors = report.errors.flatMap((error) => ["", `✘ outside any test: ${error}`]);
  return [...failures, ...errors, "", summary(report.tally)];
}

const shellWord = (word: string): string => (/^[\w./:=@-]+$/.test(word) ? word : `'${word.replaceAll("'", `'\\''`)}'`);

export function rerun(file: string, project: string, title: string): string {
  return `npm run pw -- ${shellWord(file)} --project=${shellWord(project)} -g ${shellWord(alone(title))}`;
}

// anchored at both ends, so neither a title another starts nor one another ends runs too (btn's and console-btn's)
export function alone(title: string): string {
  return ` ${title.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`;
}
