import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { scratchDirectory } from "../../browser/harness/scratch.ts";
import { run } from "./probe.ts";

test.skip(({ browserName }) => browserName !== "chromium", "the mouse's press is read in Chromium");

const html = `<!doctype html><style>
  a { color: rgb(1, 2, 3) }
  a:hover { color: rgb(4, 5, 6) }
  a:active { color: rgb(7, 8, 9) }
</style><a class="b" href="/gone">b</a>`;

test("each button is read at rest, hovered and pressed and the record written, and none of it where a page is not the one asked for", async ({
  browser,
}) => {
  const server = createServer(({ url }, response) => {
    response.writeHead(url === "/gone" ? 503 : 200, { "content-type": "text/html" }).end(html);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  const origin = `http://127.0.0.1:${String(typeof address === "object" ? address?.port : address)}`;
  const endings: (() => void)[] = [];
  const atTheEnd = {
    after: (end: () => void): void => {
      endings.push(end);
    },
  };
  const dir = scratchDirectory(atTheEnd, "ciderui-press-");
  try {
    const targets = [{ probe: "b", select: ".b" }];
    const good = { ident: "ownPress", name: "own", url: `${origin}/own`, targets };
    await expect(run(browser, [good, { ...good, url: `${origin}/gone` }], dir)).rejects.toThrow(
      `press: own: ${origin}/gone answered 503: nothing is read or written`,
    );
    await expect(run(browser, [{ ...good, targets: [{ probe: "c", select: ".c" }] }], dir)).rejects.toThrow(
      "no element for .c",
    );
    expect(readdirSync(dir)).toEqual([]);
    const { pass, lines, reading } = await run(browser, [good], dir);
    expect({ pass, lines }).toEqual({ pass: true, lines: [`press: wrote ${join(dir, "records.ts")}`] });
    const read = {
      styles: { color: "rgb(1, 2, 3)" },
      states: { hover: { color: "rgb(4, 5, 6)" }, press: { color: "rgb(7, 8, 9)" } },
    };
    expect(reading).toMatchObject([{ name: "own", probes: { b: { 390: read, 1600: read } } }]);
    expect(readFileSync(join(dir, "records.ts"), "utf8")).toContain("export const ownPress = {");
  } finally {
    server.close();
    for (const end of endings) {
      end();
    }
  }
});
