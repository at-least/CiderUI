import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

// the .js under reference/ are scripts a probe puts into a page
export default defineConfig(
  {
    ignores: ["node_modules/", "swift/", ".build/", "test-results/", "dist/", "zola/", "reference/**/*.js"],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: { allowDefaultProject: ["eslint.config.js"] } } },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "a named export, so each importer uses the one name and a search finds every use",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          property: "newCDPSession",
          message: "a state is put on by real input (decision 102), not forced through the DevTools protocol",
        },
      ],
    },
  },
  { files: ["eslint.config.js"], extends: [tseslint.configs.disableTypeChecked] },
  // Playwright and ESLint read these as a module's default export
  {
    files: ["playwright.config.ts", "test/harness/reporter.ts", "test/harness/setup.ts", "eslint.config.js"],
    rules: { "no-restricted-syntax": "off" },
  },
  // so the tables, the planning and the judge load in node with no browser, and Safari's run loads no Playwright
  {
    files: [
      "test/harness/*.ts",
      "test/safari/*.ts",
      "test/look/*.ts",
      "scripts/*.ts",
      "components/*/*/*.look.ts",
      "test/zola/*/*.look.ts",
    ],
    ignores: [
      "test/harness/page.ts",
      "test/harness/sweep.ts",
      "test/harness/reporter.ts",
      "test/safari/safari.ts",
      "**/*.spec.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@playwright/*", "playwright", "playwright-core", "playwright/*", "webdriverio", "webdriverio/*"],
              message:
                "a browser package is imported by a driver alone (test/harness/page.ts, test/safari/safari.ts): take a Driver (test/harness/driver.ts), or move the code to a driver",
            },
          ],
        },
      ],
    },
  },
  // the probe forces states on apple.com's page that no real input reaches (a :focus-visible with no keyboard path)
  { files: ["reference/apple.com/probe.ts"], rules: { "no-restricted-properties": "off" } },
  // node:test's test() returns a promise its runner awaits
  { files: ["**/*.test.ts"], rules: { "@typescript-eslint/no-floating-promises": "off" } },
);
