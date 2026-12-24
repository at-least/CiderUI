import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { environment, reportFile, runDirOf, switchOn } from "./browser/harness/environment.ts";
import { engineProjects, staleProject } from "./browser/harness/page.ts";

const runDir = runDirOf(process.env[environment.runDir]);

export default defineConfig({
  testDir: ".",
  testMatch: ["browser/*/*.spec.ts", "reference/*/*.spec.ts"],
  // absolute, so a worktree's own run ignores none of its own specs
  testIgnore: join(import.meta.dirname, ".claude", "worktrees", "**"),
  // a directory of its own, as Playwright empties it when a run starts and run.json is in the run's by then
  outputDir: join(runDir, "output"),
  fullyParallel: true,
  // the slowest test takes 11 s alone, which the default 30 s fails on a slower or busy machine
  timeout: 300_000,
  forbidOnly: true,
  // the JSON report alone: npm run pw prints each failure from it once, with the line that reruns it (browser/harness/report.ts),
  // where a console reporter beside it would print each again
  reporter: [["json", { outputFile: join(runDir, reportFile) }]],
  // a hover waits for its target to take the pointer: one covered fails in seconds, not at the test's timeout
  use: { trace: "retain-on-failure", actionTimeout: 5000 },
  projects: [
    staleProject,
    ...engineProjects(switchOn(environment.firefox, process.env[environment.firefox], "at integration")),
  ],
});
