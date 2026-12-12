// soft assertions, so one test reports every failing check at every width
import { expect as base, test } from "@playwright/test";
import type { Verdict } from "../harness/judge.ts";
import { open, playwrightDriver } from "../harness/page.ts";
import { runCase } from "../harness/run.ts";
import { select } from "../harness/select.ts";
import { caseTitle, tables } from "../harness/tables.ts";

const expect = base.extend({
  toBeItsWant(verdict: Verdict) {
    return { pass: verdict.pass, name: "toBeItsWant", message: () => verdict.message };
  },
});

for (const table of await tables("every part")) {
  // a describe per part, so the run's slowest names a part (reporter.ts)
  test.describe(table.part, () => {
    for (const testCase of table.cases) {
      test(caseTitle(table, testCase), async ({ browser, browserName }) => {
        const selection = select(testCase, browserName);
        if ("skip" in selection) {
          test.skip(true, selection.skip);
          return;
        }
        for (const { width, target, reason } of selection.unread) {
          test.info().annotations.push({ type: "not read", description: `${target} at ${String(width)}px: ${reason}` });
        }
        const page = await open(
          browser,
          table.set,
          { example: testCase.markup, dark: testCase.dark, lang: testCase.lang },
          {
            width: selection.first,
            height: testCase.height,
            touch: testCase.touch,
            forcedColors: testCase.forcedColors,
            reducedMotion: testCase.reducedMotion,
          },
        );
        await runCase(playwrightDriver(page), table, testCase, selection.first, selection.steps, (verdict) => {
          expect.soft(verdict).toBeItsWant();
        });
        await page.context().close();
      });
    }
  });
}
