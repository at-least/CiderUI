import type { FullResult, Reporter, Suite, TestCase, TestResult } from "@playwright/test/reporter";

const slowestShown = 3;

function fileOf(test: TestCase): string {
  let suite: Suite | undefined = test.parent;
  while (suite !== undefined && suite.type !== "file") {
    suite = suite.parent;
  }
  return suite?.title ?? test.location.file;
}

export interface Tally {
  readonly passed: number;
  readonly failed: number;
  readonly skipped: number;
  readonly files: ReadonlyMap<string, number>;
  readonly ms: number;
  readonly status: FullResult["status"];
}

export function summary(tally: Tally): string {
  const slowest = [...tally.files]
    .sort(([, a], [, b]) => b - a)
    .slice(0, slowestShown)
    .map(([file, ms]) => `${file} ${(ms / 1000).toFixed(1)}s`)
    .join(", ");
  const skipped = tally.skipped > 0 ? `, ${String(tally.skipped)} skipped` : "";
  return `\npw: ${String(tally.passed)} passed, ${String(tally.failed)} failed${skipped} in ${(tally.ms / 1000).toFixed(1)}s (${tally.status}); slowest: ${slowest}`;
}

const shellWord = (text: string): string => (/^[\w./:=@-]+$/.test(text) ? text : `'${text.replaceAll("'", `'\\''`)}'`);

export function rerun(file: string, project: string, title: string): string {
  return `npm run pw -- ${shellWord(file)} --project=${shellWord(project)} -g ${shellWord(alone(title))}`;
}

// anchored at both ends, so neither a title another starts nor one another ends runs too (btn's and console-btn's)
export function alone(title: string): string {
  return ` ${title.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`;
}

export default class Quiet implements Reporter {
  private passed = 0;
  private failed = 0;
  private skipped = 0;
  private readonly files = new Map<string, number>();

  onTestEnd(test: TestCase, result: TestResult): void {
    const file = fileOf(test);
    const timed = [file, ...test.titlePath().slice(3, -1)].join(" ");
    this.files.set(timed, (this.files.get(timed) ?? 0) + result.duration);
    if (result.status === "skipped") {
      this.skipped++;
      return;
    }
    if (result.status === test.expectedStatus) {
      this.passed++;
      return;
    }
    this.failed++;
    const project = test.parent.project()?.name ?? "";
    console.log(`\n✘ [${project}] ${test.title} (${file})`);
    for (const error of result.errors) {
      console.log(error.message ?? error.value ?? "");
    }
    console.log(`rerun: ${rerun(file, project, test.title)}`);
    for (const trace of result.attachments.filter((one) => one.name === "trace" && one.path !== undefined)) {
      console.log(`trace: ${trace.path ?? ""} (the container's; npx playwright show-trace reads it)`);
    }
  }

  onError(error: { message?: string }): void {
    this.failed++;
    console.log(error.message ?? "an error outside any test");
  }

  onEnd(result: FullResult): void {
    console.log(
      summary({
        passed: this.passed,
        failed: this.failed,
        skipped: this.skipped,
        files: this.files,
        ms: result.duration,
        status: result.status,
      }),
    );
  }
}
