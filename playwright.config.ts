import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { chromiumArgs } from "./test/harness/page.ts";
import { environment, switchOn } from "./test/harness/environment.ts";

const engines = switchOn(environment.firefox, process.env[environment.firefox], "at integration")
  ? (["chromium", "webkit", "firefox"] as const)
  : (["chromium", "webkit"] as const);

export default defineConfig({
  testDir: ".",
  testMatch: ["test/*/*.spec.ts", "reference/*/*.spec.ts"],
  // other checkouts' specs, from this checkout's root so that a worktree's own run ignores none of its own
  testIgnore: join(import.meta.dirname, ".claude", "worktrees", "**"),
  globalSetup: "./test/harness/setup.ts",
  outputDir: process.env[environment.runDir] ?? "test-results",
  fullyParallel: true,
  forbidOnly: true,
  reporter: [["./test/harness/reporter.ts"]],
  // a hover waits for its target to take the pointer: one covered fails in seconds, not at the test's timeout
  use: { trace: "retain-on-failure", actionTimeout: 5000 },
  projects: engines.map((browserName) => ({
    name: browserName,
    use: browserName === "chromium" ? { browserName, launchOptions: { args: [...chromiumArgs] } } : { browserName },
  })),
});
