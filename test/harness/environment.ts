export const environment = {
  firefox: "CIDERUI_FIREFOX",
  runDir: "CIDERUI_RUN_DIR",
  pictures: "CIDERUI_PICTURES",
  picturesOut: "CIDERUI_PICTURES_OUT",
  // the Zola test site's public directory, relative to the checkout, built for the run
  testSite: "CIDERUI_TEST_SITE",
} as const;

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
