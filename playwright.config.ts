import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { engineProjects } from "./test/harness/page.ts";
import { environment, runDirOf, switchOn } from "./test/harness/environment.ts";

export default defineConfig({
  testDir: ".",
  testMatch: ["test/*/*.spec.ts", "reference/*/*.spec.ts"],
  // absolute, so a worktree's own run ignores none of its own specs
  testIgnore: join(import.meta.dirname, ".claude", "worktrees", "**"),
  globalSetup: "./test/harness/setup.ts",
  outputDir: runDirOf(process.env[environment.runDir]),
  fullyParallel: true,
  // the slowest test takes 11 s alone, which the default 30 s fails on a slower or busy machine
  timeout: 300_000,
  forbidOnly: true,
  reporter: [["./test/harness/reporter.ts"]],
  // a hover waits for its target to take the pointer: one covered fails in seconds, not at the test's timeout
  use: { trace: "retain-on-failure", actionTimeout: 5000 },
  projects: engineProjects(switchOn(environment.firefox, process.env[environment.firefox], "at integration")),
});
