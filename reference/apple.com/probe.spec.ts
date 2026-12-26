import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { join } from "node:path";
import { type Browser, expect, test } from "@playwright/test";
import { answerInPage, endsAtText } from "../answer.ts";
import { imageRefusal } from "../image.ts";
import { bagAccordion } from "./pages/bag-accordion.ts";
import { specs } from "./pages.ts";
import { lines, measure } from "./probe.ts";
import { at, type Page, type Probe } from "./spec.ts";

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "the probe reads in Chromium, through its DevTools protocol",
);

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
}) => {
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
  const { raw, nulls, clicked } = await measure(browser, "own", page);
  expect(Object.keys(raw)).toEqual(["url", "finalUrl", "browser", "date", "widths"]);
  expect(raw["finalUrl"]).toMatch(/^data:text\/html,/);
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
  expect(nulls.map(({ width, probe }) => `${String(width)} ${probe}`)).toEqual(["390 gone"]);
  expect(lines("own", page, raw, nulls, clicked)).toEqual([
    'NULL 390px gone: no element matches its select, ".nothing"',
    `own: 5 probes at 900, 390px, 1 null; ${String(raw["browser"])}; ${String(raw["finalUrl"])}`,
  ]);
});

// a site of our own: /gone answers 503, /moved is sent to /home, /later goes there by its script and /later-gone to /gone,
// /once answers 200 and then 503, and /slow is a page whose end never comes
async function atSite(work: (origin: string) => Promise<void>): Promise<void> {
  const body = `<!doctype html><main><p>text</p></main>
    <a id="away" href="/other">away</a><a id="slowly" href="/slow">slowly</a>
    <button id="lately" onclick="setTimeout(() => location.assign('/other'), 200)">lately</button>
    <button id="again" onclick="location.reload()">again</button>
    <button id="named" onclick="history.pushState(null, '', '/named')">named</button>`;
  const sentOn = new Map([
    ["/later", "/home"],
    ["/later-gone", "/gone"],
  ]);
  let onceAnswered = false;
  const server = createServer(({ url }, response) => {
    if (url === "/slow") {
      response.writeHead(200, { "content-type": "text/html" }).write(`${body}${" ".repeat(4096)}`);
      return;
    }
    if (url === "/once") {
      response.writeHead(onceAnswered ? 503 : 200, { "content-type": "text/html" }).end(body);
      onceAnswered = true;
      return;
    }
    if (url === "/moved") {
      response.writeHead(302, { location: "/home?from=moved" }).end();
      return;
    }
    const to = sentOn.get(url ?? "");
    response
      .writeHead(url === "/gone" ? 503 : 200, { "content-type": "text/html" })
      .end(to === undefined ? body : `${body}<script>location.replace("${to}")</script>`);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  try {
    await work(`http://127.0.0.1:${String(typeof address === "object" ? address?.port : address)}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test("an error page and a page the site sent the probe to are refused, but where its spec says that it ends there", async ({
  browser,
}) => {
  await atSite(async (origin) => {
    const reads = async (path: string, more: Partial<Page> = {}): Promise<string> => {
      const probes = [{ name: "made", inject: '<p class="made">x</p>', into: "main", props: ["color"] }];
      const page: Page = { url: origin + path, widths: [900], settleMs: 0, probes, ...more };
      return measure(browser, "home", page).then(
        ({ raw, nulls }) => `${String(nulls.length)} null at ${String(raw["finalUrl"])}`,
        (error: unknown) => (error instanceof Error ? error.message : String(error)),
      );
    };
    const sent = (path: string): string =>
      `home: ${origin}${path} was sent to ${origin}/home: nothing is read or written: where that is the page meant, write ${endsAtText(`${origin}/home`)} in reference/apple.com/pages/home.ts`;
    expect(await reads("/home")).toBe(`0 null at ${origin}/home`);
    expect(await reads("/gone")).toBe(`home: ${origin}/gone answered 503: nothing is read or written`);
    expect(await reads("/gone", { colorScheme: "dark" })).toBe(
      `home: ${origin}/gone answered 503: nothing is read or written`,
    );
    expect(await reads("/moved")).toBe(sent("/moved"));
    expect(await reads("/later", { waitMs: 500 })).toBe(sent("/later"));
    // the status is that of the page read, not of the one that sent the probe there
    expect(await reads("/later-gone", { waitMs: 500, endsAt: /\/gone$/ })).toBe(
      `home: ${origin}/later-gone answered 503: nothing is read or written`,
    );
    expect(await reads("/moved", { endsAt: /^http:\/\/127\.0\.0\.1:\d+\/home$/ })).toBe(`0 null at ${origin}/home`);
  });
});

test("a page that answers 200 and then 503, as it is loaded again for its color scheme or its touch screen, is refused", async ({
  browser,
}) => {
  for (const more of [{ colorScheme: "dark" }, { touch: true }] as const) {
    await atSite(async (origin) => {
      const probes = [{ name: "text", select: "p", props: ["color"] }];
      const page: Page = { url: `${origin}/once`, widths: [900], settleMs: 0, probes, ...more };
      await expect(measure(browser, "home", page)).rejects.toThrow(
        `home: ${origin}/once answered 503: nothing is read or written`,
      );
    });
  }
});

test("a page that a probe's click leaves is refused with both addresses, and one whose script changes its address alone is read", async ({
  browser,
}) => {
  await atSite(async (origin) => {
    const clicking = async (path: string, click: string, more: Partial<Probe> = {}, settleMs = 0): Promise<string> => {
      const page: Page = {
        url: origin + path,
        widths: [900, 390],
        settleMs,
        probes: [
          { name: "text", select: "p", props: ["color"] },
          { name: "clicked", click, select: "p", props: ["color"], widths: [390], ...more },
        ],
      };
      return measure(browser, "home", page).then(
        ({ nulls }) => `${String(nulls.length)} null`,
        (error: unknown) => (error instanceof Error ? error.message : String(error)),
      );
    };
    const left = (from: string, to: string, where = ":clicked at 390px"): string =>
      `home${where}: ${origin}${from} was left for ${origin}${to} while it was read, by what a probe up to here did or by a script of the page's own: nothing is read or written: read the other page by a spec of its own`;
    expect(await clicking("/home", "#named")).toBe("0 null");
    expect(await clicking("/home", "#away")).toBe(left("/home", "/other"));
    expect(await clicking("/home", "#slowly")).toBe(left("/home", "/slow"));
    expect(await clicking("/once", "#again")).toBe(left("/once", "/once"));
    // the other page comes while this probe waits for what it clicked, and that wait fails in words of its own
    expect(await clicking("/home", "#lately")).toBe(left("/home", "/other"));
    // or while the next width is waited for
    expect(await clicking("/home", "#lately", { widths: [900], afterClickMs: 0 }, 900)).toBe(
      left("/home", "/other", " at 390px"),
    );
  });
});

// where Playwright runs these tests: its own image, which has no Google Chrome
test("a page that Chrome alone plays is refused in Playwright's image, before a browser is opened", () => {
  const name = "tv-player";
  const ran = spawnSync(process.execPath, [join(import.meta.dirname, "probe.ts"), name], { encoding: "utf8" });
  const refusal = imageRefusal(`apple.com: ${name}`, `node reference/apple.com/probe.ts ${name}`, false, true);
  expect([ran.status, ran.stdout, ran.stderr]).toEqual([1, "", `${refusal ?? ""}\n`]);
});

test("a page asked in itself what its address answers gives the status and the address, as Safari's are asked", async ({
  page,
}) => {
  await atSite(async (origin) => {
    await page.goto(`${origin}/gone`);
    expect(await page.evaluate(answerInPage)).toEqual({ status: 503, url: `${origin}/gone` });
    await page.goto(`${origin}/moved`);
    expect(await page.evaluate(answerInPage)).toEqual({ status: 200, url: `${origin}/home?from=moved` });
  });
});

test("a probe whose element is not all there says which of its selectors matched nothing, or which property is empty", async ({
  browser,
}) => {
  const page: Page = {
    url: `data:text/html,${encodeURIComponent('<!doctype html><style>:root { --there: 4px }</style><p id="p">p</p>')}`,
    widths: [390],
    settleMs: 0,
    probes: [
      { name: "into", inject: "<b>b</b>", into: "main", props: ["color"] },
      { name: "within", inject: "<b>b</b>", select: "i", props: ["color"] },
      { name: "set", set: [{ kind: "addClass", selector: ".s", value: "on" }], select: "#p" },
      { name: "state", select: "#p", stateOn: ".host", states: ["hover"] },
      { name: "shadow", select: "#p >>> span" },
      { name: "nav", select: "#p", vars: ["--there", "--globalnav-backgroud"], props: ["color"] },
    ],
  };
  const { raw, nulls, clicked } = await measure(browser, "own", page);
  expect(lines("own", page, raw, nulls, clicked).slice(0, -1)).toEqual([
    'NULL 390px into: no element matches its into, "main"',
    'NULL 390px within: no element matches its select, "i"',
    'NULL 390px set: no element matches its set, ".s"',
    'NULL 390px state: no element matches its stateOn, ".host"',
    'NULL 390px shadow: no element matches its select, "#p >>> span"',
    "NULL 390px nav: --globalnav-backgroud is empty: the page sets no such property",
  ]);
});

test("an error names the page, the probe and the width it came at, and each width is said as it begins and ends", async ({
  browser,
}) => {
  const page: Page = {
    url: `data:text/html,${encodeURIComponent('<!doctype html><p id="p">p</p><button hidden>b</button>')}`,
    widths: [900, 390],
    settleMs: 0,
    probes: [
      { name: "p", select: "#p" },
      { name: "link", hover: "button", select: "#p", widths: [390] },
    ],
  };
  const said: string[] = [];
  const failed = await measure(browser, "flyout", page, (step) => {
    said.push(step.replace(/[\d.]+s$/, "…s"));
  }).then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(failed).toMatchObject({
    message: "flyout:link at 390px: button has no box to hover",
    cause: { message: "button has no box to hover" },
  });
  expect(said).toEqual([
    `loading ${page.url}`,
    "reading 1 probes at 900px",
    "read 1 probes at 900px in …s",
    "reading 2 probes at 390px",
  ]);
});

async function readAt900(browser: Browser, body: string, probes: readonly Probe[]): Promise<unknown> {
  const url = `data:text/html,${encodeURIComponent(`<!doctype html><html><body>${body}</body></html>`)}`;
  const { raw } = await measure(browser, "own", { url, widths: [900], settleMs: 0, probes });
  const widths = raw["widths"];
  return typeof widths === "object" && widths !== null ? Object.values(widths)[0] : undefined;
}

test("a probe's animations are its own click's, where the probe before it watched others and matched nothing", async ({
  browser,
}) => {
  const body = `<style>
    @keyframes one { from { opacity: 0.2 } to { opacity: 1 } }
    @keyframes two { from { opacity: 0.5 } to { opacity: 1 } }
    #a.go { animation: one 200ms linear }
    #b.go { animation: two 200ms linear }
  </style>
  <p id="a">a</p><p id="b">b</p>
  <button id="first">1</button>
  <button id="second" onclick="for (const p of document.querySelectorAll('p')) p.className = 'go'">2</button>`;
  const read = await readAt900(browser, body, [
    { name: "nothing", click: "#first", afterClickMs: 0, animations: "#a", select: ".nothing" },
    { name: "b", click: "#second", afterClickMs: 100, animations: "#b", select: "#b" },
  ]);
  expect(read).toMatchObject({ nothing: null, b: { animations: [{ what: "two", on: "p#b.go" }] } });
});

test("a hover with no scroll of its own is at the page's top, wherever the probe before it scrolled", async ({
  browser,
}) => {
  const body = `<style>
    body { margin: 0; height: 3000px }
    #top { width: 200px; height: 40px; color: rgb(1, 2, 3) }
    #top:hover { color: rgb(4, 5, 6) }
  </style>
  <p id="top" style="margin: 20px">top</p>`;
  const read = await readAt900(browser, body, [
    { name: "scrolled", scroll: 1500, select: "body" },
    { name: "hovered", hover: "#top", hoveredMs: 0, select: "#top", props: ["color"], matches: [":hover"] },
  ]);
  expect(read).toMatchObject({ hovered: { styles: { color: "rgb(4, 5, 6)" }, matches: { ":hover": true } } });
});

test("a state that the element is not in once it is forced ends the reading", async ({ browser }) => {
  // in a page of no doctype, a bare :hover is a link's alone
  const url = `data:text/html,${encodeURIComponent("<p id=p>p</p><a id=a href=x>a</a>")}`;
  const read = async (select: string): Promise<string> =>
    measure(browser, "own", {
      url,
      widths: [900],
      settleMs: 0,
      probes: [{ name: "one", select, props: ["color"], states: ["focus+focus-visible", "hover"] }],
    }).then(
      () => "read",
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    );
  expect(await read("#a")).toBe("read");
  expect(await read("#p")).toBe(
    "own:one at 900px: forced hover, the element is not in hover: its styles there would be those at rest",
  );
});

test("a state forced on a shadow root's host is read at its end inside that root and the root in it", async ({
  browser,
}) => {
  const body = `<style>#host { color: rgb(1, 2, 3) } #host:hover { color: rgb(4, 5, 6) }</style>
  <div id="host"><template shadowrootmode="open">
    <style>#inner { transition: color 5s linear }</style>
    <div id="inner"><template shadowrootmode="open">
      <style>
        span { background-color: rgb(1, 2, 3); transition: background-color 5s linear }
        :host-context(#host:hover) span { background-color: rgb(4, 5, 6) }
      </style>
      <span>in</span>
    </template></div>
  </template></div>`;
  const read = await readAt900(browser, body, [
    {
      name: "in",
      select: "#host >>> #inner >>> span",
      stateOn: "#host",
      props: ["color", "background-color"],
      states: ["hover"],
    },
  ]);
  expect(read).toMatchObject({
    in: {
      styles: { color: "rgb(1, 2, 3)", "background-color": "rgb(1, 2, 3)" },
      states: { hover: { color: "rgb(4, 5, 6)", "background-color": "rgb(4, 5, 6)" } },
    },
  });
});

test("markup a probe adds is gone before the next probe's click, and before what it sets", async ({ browser }) => {
  const body = `<div id="before"></div>
  <button class="b" id="own" onclick="this.dataset.clicked = ''">own</button>`;
  const made = { inject: '<button class="b">made</button>', into: "#before", props: ["display"] };
  const read = await readAt900(browser, body, [
    { name: "made", ...made },
    { name: "clicked", click: ".b", afterClickMs: 0, select: "#own", matches: ["[data-clicked]"] },
    { name: "made again", ...made },
    {
      name: "set",
      set: [{ kind: "addClass", selector: ".b", value: "set" }],
      select: "#own",
      matches: [".set"],
    },
  ]);
  expect(read).toMatchObject({
    clicked: { matches: { "[data-clicked]": true } },
    set: { matches: { ".set": true } },
  });
});

test("every property a spec reads is one of CSS's, which an attribute is not", async ({ page }) => {
  const named = Object.entries(specs).flatMap(([name, build]) =>
    build().probes.flatMap((probe) => (probe.props ?? []).map((prop) => ({ prop, where: `${name}:${probe.name}` }))),
  );
  const known = await page.evaluate(
    (props) => props.filter((prop) => CSS.supports(prop, "initial")),
    [...new Set(named.map(({ prop }) => prop))],
  );
  expect(named.filter(({ prop }) => !known.includes(prop)).map(({ prop, where }) => `${where} ${prop}`)).toEqual([]);
});

// a button's click opens or closes what is beside it, as the bag's accordion does
const accordion = (title: string, id: string, answer: string): string =>
  `<li class="rc-accordion-item"><h2><button class="rc-accordion-button" aria-expanded="false" onclick="
    const open = this.getAttribute('aria-expanded') !== 'true';
    this.setAttribute('aria-expanded', String(open));
    this.closest('li').querySelector('#${id}').hidden = !open">
    <span class="rc-accordion-title">${title}</span><span class="rc-accordion-chevrondown">v</span></button></h2>
    <div id="${id}" class="r-height-transition-enter-done" hidden>${answer}</div></li>`;

test("the bag's compact questions are read closed at every width, whichever of them was opened", async ({
  browser,
}) => {
  const answer = '<p class="rc-accordion-content" style="height: 80px; margin: 0">yes</p>';
  const compact = ["one", "two", "three"].map((id) => accordion(id, id, answer).replaceAll("h2", "h3")).join("");
  const outer = accordion("Questions", "faq", `<ul class="rc-accordion-compact">${compact}</ul>`);
  const { probes } = bagAccordion();
  const { raw } = await measure(browser, "bag-accordion", {
    url: `data:text/html,${encodeURIComponent(`<!doctype html><html><body><ul>${outer}</ul></body></html>`)}`,
    widths: [1600, 390],
    settleMs: 0,
    probes: probes
      .filter(
        (probe) => probe.name.startsWith("accordion.open") || /^compact\.(item|button|open|panel)$/.test(probe.name),
      )
      .map((probe) => ({ ...probe, afterClickMs: 0 })),
  });
  const read = raw["widths"];
  expect(read).toMatchObject({
    "1600": { "compact.button": { html: expect.stringContaining('aria-expanded="false"') } },
    "390": { "compact.button": { html: expect.stringContaining('aria-expanded="false"') } },
  });
});

test("what a click hit is told where an earlier probe reads it, what is inside it or what is around it, at a later width", async ({
  browser,
}) => {
  const markup = `<!doctype html><html><body>
    <section><button id="b"><span id="in">in</span></button></section><p id="beside">beside</p>
    <div id="host"><template shadowrootmode="open"><i>i</i></template></div>
    <div id="holds"><div id="opened"><template shadowrootmode="open"><b>b</b></template></div></div>
    <div id="pressed" style="position: fixed; top: 400px; left: 0; width: 100px; height: 100px"><u>u</u></div>
  </body></html>`;
  const read = async (probes: readonly Probe[]): Promise<string[]> => {
    const page = {
      url: `data:text/html,${encodeURIComponent(markup)}`,
      widths: [900, 600, 390],
      settleMs: 0,
      probes: probes.map((probe) => ({ ...probe, afterClickMs: 0 })),
    };
    const { raw, nulls, clicked } = await measure(browser, "own", page);
    return lines("own", page, raw, nulls, clicked).slice(0, -1);
  };
  const said = (
    name: string,
    by: string,
    widths = "900",
    what = "what it reads, or what that is inside",
    left: readonly string[] = [by],
  ): string =>
    `CLICKED 390px ${name}: ${by} clicked ${what}, at an earlier width: read ${name} with widths: [${widths}], have ${by} click another like it, or say in ${name} that it is read as the click left it, afterClickOf: [${left.map((one) => JSON.stringify(one)).join(", ")}]`;
  expect(
    await read([
      { name: "itself", select: "button", widths: [900, 390] },
      { name: "inside", select: "#in", widths: [900, 390] },
      { name: "beside", select: "#beside" },
      { name: "around a shadow root", select: "#holds", widths: [900, 390] },
      { name: "a shadow root's host", select: "#opened", widths: [900, 390] },
      { name: "around", select: "section", widths: [900, 390] },
      { name: "around as it was left", select: "section", widths: [900, 390], afterClickOf: ["by selector"] },
      { name: "first width alone", select: "#in", widths: [900] },
      { name: "as it was left", select: "#in", afterClickOf: ["by selector"] },
      { name: "the whole page", select: "body", widths: [900, 390] },
      { name: "in a shadow root", select: "#host >>> i" },
      { name: "under the point", select: "#pressed u" },
      { name: "by selector", click: "#b", select: "#b", widths: [900, 390] },
      { name: "the host", click: "#host", select: "#beside", widths: [600, 390] },
      { name: "in the root", click: "#opened b", select: "#beside", widths: [600, 390] },
      { name: "by point", clickAt: at(50, 490), select: "#beside", widths: [600, 390] },
      { name: "read after its click", select: "#in" },
    ]),
  ).toEqual([
    said("itself", "by selector"),
    said("inside", "by selector"),
    ...["around a shadow root", "a shadow root's host"].map((name) =>
      said(name, "in the root", "900", "something inside what it reads"),
    ),
    said("around", "by selector", "900", "something inside what it reads"),
    ...["by selector", "the host", "in the root", "by point"].map((by, _, all) =>
      said("the whole page", by, "900", "something inside what it reads", all),
    ),
    said("in a shadow root", "the host", "900, 600"),
    said("under the point", "by point", "900, 600"),
  ]);
});

test("the bag's questions as they were read before, the one read being the one clicked, are refused", async ({
  browser,
}) => {
  const item = ".rc-accordion-compact > .rc-accordion-item";
  const questions = ["one", "two"].map((id) => accordion(id, id, "yes")).join("");
  const page: Page = {
    url: `data:text/html,${encodeURIComponent(`<!doctype html><html><body><ul class="rc-accordion-compact">${questions}</ul></body></html>`)}`,
    widths: [1600, 390],
    settleMs: 0,
    probes: [
      { name: "compact.icon", select: ".rc-accordion-compact .rc-accordion-chevrondown", props: ["color"] },
      { name: "compact.open", click: `${item} .rc-accordion-button`, afterClickMs: 0, select: item },
    ],
  };
  const { clicked } = await measure(browser, "own", page);
  expect(clicked).toEqual([{ width: 390, probe: "compact.icon", by: "compact.open", where: "around" }]);
});
