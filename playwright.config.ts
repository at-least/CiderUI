import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { environment, reportFile, runDirOf, switchOn } from "./test/harness/environment.ts";
import { engineProjects, staleProject } from "./test/harness/page.ts";

const runDir = runDirOf(process.env[environment.runDir]);

export default defineConfig({
  testDir: ".",
  testMatch: ["test/*/*.spec.ts", "reference/*/*.spec.ts"],
  // absolute, so a worktree's own run ignores none of its own specs
  testIgnore: join(import.meta.dirname, ".claude", "worktrees", "**"),
  outputDir: runDir,
  fullyParallel: true,
  // the slowest test takes 11 s alone, which the default 30 s fails on a slower or busy machine
  timeout: 300_000,
  forbidOnly: true,
  // dots as it runs; npm run pw prints each failure and the tally from report.json (test/harness/report.ts), which the gate reads too
  // the JSON report alone: npm run pw prints each failure from it once, with the line that reruns it (report.ts),
  // where a console reporter beside it would print each again
  reporter: [["json", { outputFile: join(runDir, reportFile) }]],
  // a hover waits for its target to take the pointer: one covered fails in seconds, not at the test's timeout
  use: { trace: "retain-on-failure", actionTimeout: 5000 },
  projects: [
    staleProject,
    ...engineProjects(switchOn(environment.firefox, process.env[environment.firefox], "at integration")),
  ],
});
