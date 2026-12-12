import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { engineProjects } from "./test/harness/page.ts";
import { environment, runDirOf, switchOn } from "./test/harness/environment.ts";

export default defineConfig({
  testDir: ".",
  testMatch: ["test/*/*.spec.ts", "reference/*/*.spec.ts"],
  // other checkouts' specs, from this checkout's root so that a worktree's own run ignores none of its own
  testIgnore: join(import.meta.dirname, ".claude", "worktrees", "**"),
  globalSetup: "./test/harness/setup.ts",
  outputDir: runDirOf(process.env[environment.runDir]),
  fullyParallel: true,
  // a hang's end, deciding no outcome: the slowest test takes 11 s alone (a look table of many cases), which the default
  // 30 s would fail on a machine three times slower or under another checkout's gate
  timeout: 300_000,
  forbidOnly: true,
  reporter: [["./test/harness/reporter.ts"]],
  // a hover waits for its target to take the pointer: one covered fails in seconds, not at the test's timeout
  use: { trace: "retain-on-failure", actionTimeout: 5000 },
  projects: engineProjects(switchOn(environment.firefox, process.env[environment.firefox], "at integration")),
});
