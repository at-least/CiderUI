export const environment = {
  firefox: "CIDERUI_FIREFOX",
  runDir: "CIDERUI_RUN_DIR",
  pictures: "CIDERUI_PICTURES",
  picturesOut: "CIDERUI_PICTURES_OUT",
  // the parts that the messages of the commits from the base to HEAD name renamed, as JSON: the base's part, the part
  // HEAD draws it as
  picturesRenamed: "CIDERUI_PICTURES_RENAMED",
  testSite: "CIDERUI_TEST_SITE",
  // "gate" where one-gate.json's browsers step runs npm run pw's script, which run.json then names
  caller: "CIDERUI_CALLER",
  // "1" in the image one-gate.Dockerfile makes, which is Playwright's, so the browsers run where the script does
  inImage: "CIDERUI_IN_IMAGE",
} as const;

// the one place the process's environment is read (OneGate's standard refuses process.env elsewhere): a variable of
// the list above by its name in it
export function readEnvironment(name: keyof typeof environment): string | undefined {
  return process.env[environment[name]];
}

// a child's environment: this process's, with the variables given
export function inheritedEnvironment(extra: Readonly<Record<string, string>>): Record<string, string | undefined> {
  return { ...process.env, ...extra };
}

// Playwright's JSON report, in the run's directory
export const reportFile = "report.json";

export function switchOn(name: string, value: string | undefined, when: string): boolean {
  if (value === undefined || value === "") {
    return false;
  }
  if (value === "1") {
    return true;
  }
  throw new Error(`${name}=${value} is refused: set it to 1 ${when}, or leave it empty`);
}

export function runDirOf(value: string | undefined): string {
  if (value === undefined || value === "") {
    throw new Error(
      `${environment.runDir} is not set: Playwright is launched by npm run pw -- <playwright test's arguments>, which gives each run its own output directory; npx playwright test is refused`,
    );
  }
  return value;
}
