import { expect, test } from "@playwright/test";
import { lines, measure } from "./probe.ts";
import type { Page } from "./spec.ts";

const html = `<!doctype html><html><head><style>
  body { margin: 0 }
  .a { color: rgb(1, 2, 3); width: 100px; height: 20px }
  .a:hover { color: rgb(4, 5, 6) }
  .made { color: rgb(7, 8, 9) }
</style></head><body>
  <p class="a" aria-label="Words">text</p>
  <div id="host"><template shadowrootmode="open"><span style="color: rgb(10, 11, 12)">in</span></template></div>
  <button id="b" onclick="this.dataset.clicks = (Number(this.dataset.clicks ?? 0) + 1)">b</button>
</body></html>`;

test("the probe reads a page's probes at each width, forces a state, and names what matched nothing", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "the probe reads in Chromium, through its DevTools protocol");
  const page: Page = {
    url: `data:text/html,${encodeURIComponent(html)}`,
    widths: [900, 390],
    settleMs: 0,
    probes: [
      { name: "a", select: ".a", props: ["color"], box: true, position: true, states: ["hover"] },
      { name: "shadow", select: "#host >>> span", props: ["color"] },
      { name: "made", inject: '<p class="made">x</p>', props: ["color"] },
      {
        name: "clicked",
        click: "#b",
        afterClickMs: 0,
        select: "#b",
        props: ["display"],
        matches: ["[data-clicks='1']"],
      },
      { name: "gone", select: ".nothing", props: ["color"], widths: [390] },
    ],
  };
  const { raw, nulls } = await measure(browser, page);
  expect(Object.keys(raw)).toEqual(["url", "finalUrl", "browser", "date", "widths"]);
  const widths = raw["widths"];
  expect(typeof widths === "object" && widths !== null ? Object.keys(widths) : []).toEqual(["390", "900"]);
  expect(widths).toMatchObject({
    "900": {
      a: {
        html: '<p class="a" aria-label="…"></p>',
        styles: { color: "rgb(1, 2, 3)" },
        box: { width: 100, height: 20, top: 16, left: 0 },
        states: { hover: { color: "rgb(4, 5, 6)" } },
      },
      shadow: { styles: { color: "rgb(10, 11, 12)" } },
      made: { styles: { color: "rgb(7, 8, 9)" } },
      clicked: { matches: { "[data-clicks='1']": true } },
    },
    "390": { clicked: { matches: { "[data-clicks='1']": true } }, gone: null },
  });
  expect(nulls.map(({ width, probe }) => `${String(width)} ${probe.name}`)).toEqual(["390 gone"]);
  expect(lines("own", page, raw, nulls)).toEqual([
    "NULL 390px gone: .nothing   ",
    `own: 5 probes at 900, 390px, 1 null; ${String(raw["browser"])}; ${String(raw["finalUrl"])}`,
  ]);
});
