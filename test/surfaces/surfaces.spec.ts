// every example on every surface, not listed cases: six times a site built on ciderui found a failing pair the cases
// had not listed (decision 64)
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readShipped, sweepDocument } from "../harness/document.ts";
import { settle } from "../harness/input.ts";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { on, readExamples, surfaces } from "../harness/parts.ts";
import { defaultHeight } from "../harness/plan.ts";

const chromiumAlone = "the rules layout answers: one engine reads every example once";

// axe puts 1:1 contrast in incomplete rather than violations
const rules = ["color-contrast", "link-in-text-block"];

for (const example of readExamples()) {
  test(`${example.part}/${example.id}: its text stands its contrast and its links stand out on each surface of its set`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", chromiumAlone);
    const page = await openDocument(browser, sweepDocument(readShipped(example.set), ""), {
      width: 1200,
      height: defaultHeight,
      touch: false,
      forcedColors: false,
      reducedMotion: false,
    });
    const found: string[] = [];
    for (const surface of surfaces[example.set]) {
      await page.evaluate(
        (markup) => {
          document.body.innerHTML = markup;
        },
        on(surface, example),
      );
      await settle(playwrightDriver(page));
      const { violations } = await new AxeBuilder({ page }).withRules(rules).analyze();
      found.push(
        ...violations.flatMap((violation) =>
          violation.nodes.map(
            (node) =>
              `on the ${surface.name}: ${violation.id} ${node.target.join(" ")}: ${(node.failureSummary ?? "").replaceAll(/\s+/g, " ")}`,
          ),
        ),
      );
    }
    await page.context().close();
    expect(found).toEqual([]);
  });
}
