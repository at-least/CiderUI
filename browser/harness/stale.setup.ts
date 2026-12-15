import { test } from "@playwright/test";
import { refuseStale } from "./built.ts";
import { environment } from "./environment.ts";

// the project every engine's depends on, so a run of any project, file or -g refuses stylesheets npm run dist did not
// build from the tree as it is; npm run pictures reads each side's dist/ from git, none of the tree's
test("the stylesheets are what npm run dist builds from the tree", () => {
  if (process.env[environment.pictures] === undefined) {
    refuseStale();
  }
});
