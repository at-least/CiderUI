import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { after, test } from "node:test";
import { outputOf } from "../../scripts/programs.ts";
import { fetchZola, get, unpack, verified, zolaAsset, zolaAssets, zolaBuild, zolaVersion } from "../../scripts/zola.ts";
import { root } from "../harness/parts.ts";
import { scratchDirectory } from "../harness/scratch.ts";
import { markupProblems, readSiteClasses } from "./markup.ts";
import { buildSite, buildTestSite, pages, readTestSitePublicDir, sitePages } from "./site.ts";

const scratch = scratchDirectory({ after }, "ciderui-zola-test-");

function read(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

// a blank that is no plain space, and a control character, each by its number: a message shows them as nothing
function visible(text: string): string {
  return text.replaceAll(
    /(?![ \n])[\p{C}\p{Z}]/gu,
    (one) => `\\u${(one.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`,
  );
}

const shownAround = 400;

// what a text has where it holds `part`, and at its start where it does not, with the length of what is left out
function around(text: string, part: string): string {
  const at = Math.max(0, text.indexOf(part));
  const start = Math.max(0, at - shownAround);
  const end = Math.min(text.length, at + part.length + shownAround);
  const cut = (length: number): string => (length === 0 ? "" : `[${String(length)} characters cut]`);
  return visible(`${cut(start)}${text.slice(start, end)}${cut(text.length - end)}`);
}

// the longest piece of `want` that the text holds
function longestHeld(text: string, want: string): string {
  let held = "";
  for (let start = 0; start + held.length < want.length; start += 1) {
    let longer = want.slice(start, start + held.length + 1);
    while (longer.length > held.length && text.includes(longer)) {
      held = longer;
      longer = want.slice(start, start + held.length + 1);
    }
  }
  return held;
}

// `input` names the text and what it was made of
function assertHolds(text: string, want: string, input: string): void {
  if (!text.includes(want)) {
    const held = longestHeld(text, want);
    const wanted = visible(want).replaceAll("\n", String.raw`\n`);
    assert.fail(
      `${input} has, where it is nearest to what is wanted:\n${around(text, held)}\nwant in it ${wanted}\nof which it holds no more than ${JSON.stringify(visible(held))}`,
    );
  }
}

function assertLacks(text: string, unwanted: string, input: string): void {
  assert.ok(!text.includes(unwanted), `${input} has:\n${around(text, unwanted)}\nwant no ${unwanted} in it`);
}

function headOf(html: string): string {
  return html.slice(0, html.indexOf("<body"));
}

function pageOf(found: ReadonlyMap<string, string>, path: string): string {
  const html = found.get(path);
  assert.ok(html !== undefined, `no page ${path} was built, but ${[...found.keys()].join(", ")}`);
  return html;
}

// the files given to a build, each by the lines that the test site's own has not (+) and those it alone has (-)
function givenFiles(extra: Readonly<Record<string, string>>): string {
  const files = Object.entries(extra).flatMap(([path, text]) => {
    const own = join("zola", "test", "site", path);
    const ownLines = existsSync(join(root, own)) ? read(own).split("\n") : [];
    const givenLines = text.split("\n");
    return [
      `${path}:`,
      ...ownLines.filter((line) => !givenLines.includes(line)).map((line) => `- ${line}`),
      ...givenLines.filter((line) => !ownLines.includes(line)).map((line) => `+ ${line}`),
    ];
  });
  return files.length === 0 ? "the test site as it is" : visible(`the test site with\n${files.join("\n")}`);
}

async function builtDir(extra: Readonly<Record<string, string>> = {}): Promise<string> {
  const build = await buildSite(scratch, extra);
  assert.ok(build.ok, `zola build failed with:\n${visible(build.log)}\nwant it to build ${givenFiles(extra)}`);
  return build.publicDir;
}

async function built(extra: Readonly<Record<string, string>> = {}): Promise<Map<string, string>> {
  return pages(await builtDir(extra));
}

// The whole message is wanted: one that only starts with the words names another setting. Gives the build's log.
async function assertRefused(extra: Readonly<Record<string, string>>, message: string): Promise<string> {
  const { ok, log } = await buildSite(scratch, extra);
  const want = `ERROR Reason: error: ciderui-zola: ${message}\n`;
  assert.ok(
    !ok && log.includes(want),
    `zola build ${ok ? "succeeded" : "failed"} with:\n${visible(log)}\nwant the reason ${visible(want)}given ${givenFiles(extra)}`,
  );
  return log;
}

test("a text that lacks what is wanted is told by its input, by what it has nearest to it and by what is wanted, and a long one is cut", () => {
  const cell = (text: string): string => `<td class="aside">${text}</td>`;
  assert.throws(
    () => {
      assertHolds(`${"a".repeat(1000)}${cell("8m")}${"z".repeat(500)}`, cell("9m"), "x.html");
    },
    {
      message: `x.html has, where it is nearest to what is wanted:\n[600 characters cut]${"a".repeat(400)}${cell("8m")}${"z".repeat(393)}[107 characters cut]\nwant in it ${cell("9m")}\nof which it holds no more than "<td class=\\"aside\\">"`,
    },
  );
  assert.throws(
    () => {
      assertHolds("one\u200B\n", "one\n", "x.toml");
    },
    {
      message: String.raw`x.toml has, where it is nearest to what is wanted:
one\u200B

want in it one\n
of which it holds no more than "one"`,
    },
  );
  assert.throws(
    () => {
      assertLacks("<p>one</p>", "<p>", "x.html");
    },
    { message: "x.html has:\n<p>one</p>\nwant no <p> in it" },
  );
});

test("the files given to a build are told by the lines that differ from the test site's, a blank by its number", () => {
  assert.equal(givenFiles({}), "the test site as it is");
  const config = read("zola/test/site/config.toml").replace(`title = "Cider"`, `title = "\u200B"`);
  assert.equal(
    givenFiles({ "config.toml": config, "content/new.md": "+++\n+++" }),
    String.raw`the test site with
config.toml:
- title = "Cider"
+ title = "\u200B"
content/new.md:
+ +++
+ +++`,
  );
});

const title = /<title>[^<]+<\/title>/;
const description = /<meta name="description" content="[^"]+">/;
const stylesheets =
  /<link rel="stylesheet" href="[^"]*\/ciderui\.css\?h=[0-9a-f]+">\n<link rel="stylesheet" href="[^"]*\/ciderui-zola\.css\?h=[0-9a-f]+">/;
const listing = /<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/g;
const tag = /<[^>]+>/g;
const tera = /\{\{|\{%|\{#|%\}|#\}/;
const markdown = /\[\^[^\]]*\]|\]\([^)]*\)|\*\*[^*]+\*\*/;
const htmlTag = /<html[^>]*>/;

test("every page of the test site is whole", async () => {
  const found = await built();
  assert.equal(found.size, sitePages);
  assertLacks(pageOf(found, "index.html"), "cz-header", "index.html, whose title is empty,");
  const classes = readSiteClasses();
  for (const [path, html] of found) {
    const body = html.slice(html.indexOf("<body"));
    const text = body.replaceAll(listing, "").replaceAll(tag, " ");
    for (const [ok, what, got] of [
      [title.test(html), "a title", headOf(html)],
      [description.test(html), "a description", headOf(html)],
      [stylesheets.test(html), "dist/site.css, then the theme's stylesheet", headOf(html)],
      [
        !(htmlTag.exec(html)?.[0] ?? "class").includes("class"),
        "a light page: an <html> with nothing set on it",
        around(html, htmlTag.exec(html)?.[0] ?? ""),
      ],
      [!tera.test(text), "no Tera showing", around(text, tera.exec(text)?.[0] ?? "")],
      [!markdown.test(text), "no markdown showing", around(text, markdown.exec(text)?.[0] ?? "")],
    ] as const) {
      assert.ok(ok, `${path} has:\n${got}\nwant ${what}`);
    }
    for (const [want, what] of [
      [`<html lang="en">`, "the site's language on <html>"],
      [`<meta charset="utf-8">`, "its charset said, UTF-8"],
      [`<meta name="viewport" content="width=device-width, initial-scale=1">`, "a viewport of the device's width"],
      [`<main id="main" tabindex="-1" class="cz-main">`, "a main the skip link lands on, in the theme's column"],
    ] as const) {
      assertHolds(html, want, `${path}, which wants ${what},`);
    }
    assert.deepEqual(markupProblems(html, classes), [], path);
  }
});

test("a page's title is its own then the site's, and the home page's the site's alone", async () => {
  const found = await built();
  for (const [path, want] of [
    ["index.html", "<title>Cider</title>"],
    ["news/index.html", "<title>News - Cider</title>"],
    ["writing/index.html", "<title>Writing - Cider</title>"],
    ["products/book/index.html", "<title>Cider Book 13 - Cider</title>"],
    ["404.html", "<title>The page you’re looking for can’t be found. - Cider</title>"],
  ] as const) {
    assert.equal(title.exec(found.get(path) ?? "")?.[0], want, path);
  }
});

test("README's setup is the test site's", () => {
  const readme = read("README.md");
  for (const line of [
    "git submodule add https://github.com/at-least/cider-ui themes/ciderui\n",
    `theme = "ciderui/zola"\n`,
  ]) {
    assertHolds(readme, line, "README.md");
  }
  assertHolds(read("zola/test/site/config.toml"), `theme = "ciderui/zola"\n`, "zola/test/site/config.toml");
});

test("the stylesheets served are the kit's and the theme's", async () => {
  const publicDir = await builtDir();
  for (const [served, source] of [
    ["ciderui.css", "dist/site.css"],
    ["ciderui-zola.css", "zola/static/ciderui-zola.css"],
    ["fonts/inter-roman-latin.woff2", "fonts/inter-roman-latin.woff2"],
  ] as const) {
    const got = readFileSync(join(publicDir, served));
    const want = readFileSync(join(root, source));
    const same = want.findIndex((byte, index) => got[index] !== byte);
    assert.ok(
      got.equals(want),
      `the site's ${served} has ${String(got.length)} bytes, want the ${String(want.length)} of ${source}: they differ from byte ${String(same === -1 ? want.length : same)} on`,
    );
  }
});

test("a site's head block follows the feeds, and an empty description writes no meta tag", async () => {
  const raw = read("zola/test/site/config.toml");
  const config = raw.replace(
    `description = "The pages ciderui-zola's checks build."\n`,
    `description = ""\ngenerate_feeds = true\nfeed_filenames = ["atom.xml", "rss.xml"]\n`,
  );
  assert.notEqual(config, raw, "zola/test/site/config.toml has no description line to replace");
  const canonical = `<link rel="canonical" href="https://check.test/custom/">`;
  const atom = `<link rel="alternate" type="application/atom+xml" title="Cider" href="https://check.test/atom.xml">`;
  const rss = `<link rel="alternate" type="application/rss+xml" title="Cider" href="https://check.test/rss.xml">`;
  const found = await built({
    "config.toml": config,
    "templates/head.html": `{% extends "page.html" %}\n{% block head %}${canonical}{% endblock head %}\n`,
    "content/custom.md": `+++\ntitle = "Custom"\ndescription = ""\ntemplate = "head.html"\n+++\n\nCustom body.\n`,
    "content/bare.md": `+++\ntitle = "Bare"\ndescription = ""\n+++\n`,
  });
  const custom = pageOf(found, "custom/index.html");
  assertLacks(pageOf(found, "bare/index.html"), "cz-prose", "bare/index.html, which has no body,");
  const wantInHead = (want: string): string => `custom/index.html has the head:\n${headOf(custom)}\nwant in it ${want}`;
  const sheets = stylesheets.exec(custom);
  assert.ok(sheets !== null, wantInHead("dist/site.css, then the theme's stylesheet"));
  const sheetsEnd = sheets.index + sheets[0].length;
  const headEnd = custom.indexOf("</head>");
  const atomAt = custom.indexOf(atom);
  const rssAt = custom.indexOf(rss);
  const canonicalAt = custom.indexOf(canonical);
  assert.ok(atomAt > sheetsEnd && atomAt < headEnd, wantInHead(`${atom} after the stylesheets`));
  assert.ok(rssAt > atomAt && rssAt < headEnd, wantInHead(`${rss} after the atom feed's link`));
  assert.ok(
    canonicalAt > rssAt && canonicalAt < headEnd,
    wantInHead(`${canonical}, {% block head %}'s, after the feeds`),
  );
  for (const empty of ["custom/index.html", "bare/index.html", "products/index.html", "404.html"]) {
    assertLacks(pageOf(found, empty), `<meta name="description"`, `${empty}, which has no description,`);
  }
  const home = pageOf(found, "index.html");
  assert.ok(
    description.test(home),
    `index.html has the head:\n${headOf(home)}\nwant in it the description of its own front matter`,
  );
  const classes = readSiteClasses();
  for (const [path, html] of found) {
    assertHolds(html, atom, path);
    assertHolds(html, rss, path);
    assert.deepEqual(markupProblems(html, classes), [], path);
  }
});

test("an empty word that no page writes does not stop the build", async () => {
  const config = read("zola/test/site/config.toml");
  const [head = "", rest = ""] = config.split(/^nav = \[\n(?:.*\},\n)+\]\n/m);
  assert.notEqual(rest, "", "zola/test/site/config.toml has no nav to replace");
  const found = await built({ "config.toml": `${head}nav = []\n${rest}\n[extra.words]\nskip = ""\n` });
  assert.doesNotMatch(found.get("index.html") ?? "", /cui-skip/);
});

test("a feed of a name whose type the theme does not know is refused, naming the two it knows", async () => {
  const files = {
    "config.toml": `generate_feeds = true\nfeed_filenames = ["atom.xml", "feed.json"]\n${read("zola/test/site/config.toml")}`,
    "templates/feed.json": "{}\n",
  };
  await assertRefused(
    files,
    `feed_filenames in config.toml holds "feed.json", whose type the theme does not know: write atom.xml or rss.xml`,
  );
});

// Zola gives a page's template no section
test("a page with no description takes the site's", async () => {
  const raw = read("zola/test/site/content/writing.md");
  const own = `description = "Every element the markdown writes, in the theme's look."`;
  assertHolds(raw, own, "zola/test/site/content/writing.md");
  const found = await built({ "content/writing.md": raw.replace(own, `description = ""`) });
  assert.equal(
    description.exec(found.get("writing/index.html") ?? "")?.[0],
    `<meta name="description" content="The pages ciderui-zola&#39;s checks build.">`,
  );
});

const nav = `[{"label": "Store", "href": "/store"}, {"label": "Laptops", "href": "/laptops"}, {"label": "Tablets", "href": "/tablets"}, {"label": "Support", "href": "/support"}]`;
const words = `aria_label="Global" skip_label="Skip to Content" open_aria_label="Menu" close_aria_label="Close"`;

test("a component's throw names the word's key and the item's index", async () => {
  const base = read("zola/test/site/config.toml");
  const replaceConfig = (old: string, replacement: string): Record<string, string> => {
    const updated = base.replace(old, replacement);
    assert.notEqual(updated, base, `zola/test/site/config.toml has no ${old}`);
    return { "config.toml": updated };
  };
  const appendWords = (lines: string): Record<string, string> => ({
    "config.toml": `${base}\n[extra.words]\n${lines}\n`,
  });
  const templateCase = (source: string): Record<string, string> => ({
    "content/broken/_index.md": `+++\ntitle = "Broken"\ntemplate = "broken.html"\n+++\n`,
    "templates/broken.html": `${source}\n`,
  });
  // one dated page alone: page.html and section.html throw the same words
  const undated: Record<string, string> = { "content/writing.md": `+++\ntitle = "Writing"\n+++\n` };
  for (const story of ["1", "2", "3", "4", "5"]) {
    undated[`content/news/story-${story}.md`] = `+++\ntitle = "Story ${story}"\n+++\n`;
  }
  const quiet = { "templates/quiet.html": `{% extends "base.html" %}\n` };
  const navLink = `{ label = "Products", href = "/products/" }`;
  const account = `{ title = "Account", links = [{ label = "Writing", href = "/writing/" }] }`;
  const storeLinks = `links = [{ label = "Store", href = "/products/" }, { label = "News", href = "/news/" }]`;
  const copyright = `copyright = { label = "Copyright © 2026 Example Inc. All rights reserved.", href = "/writing/" }`;
  // each gives a text that is empty, written ""
  const emptyTexts: [Record<string, string>, string][] = [
    [replaceConfig(`title = "Cider"`, `title = ""`), "the page's title needs the site's title (title in config.toml)"],
    [appendWords(`nav = ""`), "the global nav needs [extra.words] nav"],
    [appendWords(`skip = ""`), "the global nav needs [extra.words] skip"],
    [appendWords(`open = ""`), "the global nav needs [extra.words] open"],
    [appendWords(`close = ""`), "the global nav needs [extra.words] close"],
    [
      appendWords(`directory = ""`),
      "the footer needs [extra.words] directory when [extra] directory is set, and none without it",
    ],
    [replaceConfig(navLink, `{ label = "", href = "/products/" }`), "nav[1] needs label"],
    [replaceConfig(navLink, `{ label = "Products", href = "" }`), "nav[1] needs href"],
    [
      replaceConfig(account, `{ title = "", links = [{ label = "Writing", href = "/writing/" }] }`),
      "directory[1] needs title",
    ],
    [
      replaceConfig(storeLinks, `links = [{ label = "Store", href = "/products/" }, { label = "", href = "/news/" }]`),
      "directory[0].links[1] needs label",
    ],
    [
      replaceConfig(storeLinks, `links = [{ label = "Store", href = "/products/" }, { label = "News", href = "" }]`),
      "directory[0].links[1] needs href",
    ],
    [
      templateCase(`{% <cui_list> %}{{ <cui_list_row title="" href="/x/" /> }}{% </cui_list> %}`),
      "cui_list_row needs a title",
    ],
    [
      templateCase(`{% <cui_list> %}{{ <cui_list_row title="Row" href="" /> }}{% </cui_list> %}`),
      "cui_list_row needs an href",
    ],
    [
      templateCase(`{{ <cui_globalnav wordmark="" home="/" links={${nav}} ${words} /> }}`),
      "the global nav needs the site's title (title in config.toml)",
    ],
    [
      templateCase(`{{ <cui_globalnav wordmark="Cider" home="" links={${nav}} ${words} /> }}`),
      "cui_globalnav needs home",
    ],
    [templateCase(`{{ <cui_footer copyright="" /> }}`), "the footer needs label in [extra] copyright"],
    [appendWords(`date = ""`), "a page's date needs [extra.words] date"],
    [
      {
        ...appendWords(`date = ""`),
        ...undated,
        ...quiet,
        "content/quiet/_index.md": `+++\ntitle = "Quiet"\ntemplate = "quiet.html"\n+++\n`,
        "content/quiet/dated.md": `+++\ntitle = "Dated"\ndate = 2026-10-11\n+++\n`,
      },
      "a page's date needs [extra.words] date",
    ],
    [
      {
        ...appendWords(`date = ""`),
        ...undated,
        ...quiet,
        "content/news/dated.md": `+++\ntitle = "Dated"\ndate = 2026-10-11\ntemplate = "quiet.html"\n+++\n`,
      },
      "a page's date needs [extra.words] date",
    ],
    [appendWords(`not_found = ""`), "the 404 needs [extra.words] not_found"],
    [appendWords(`not_found_link = ""`), "the 404 needs [extra.words] not_found_link"],
    [
      replaceConfig(copyright, `copyright = { label = "", href = "" }`),
      "the footer's directory needs label in [extra] copyright",
    ],
    [
      { "content/untitled/_index.md": `+++\ntitle = ""\n+++\n\nA body.\n` },
      "untitled/_index.md needs a title in its front matter",
    ],
    [{ "content/untitled.md": `+++\ntitle = ""\n+++\n` }, "untitled.md needs a title in its front matter"],
    [
      { ...quiet, "content/news/untitled.md": `+++\ntitle = ""\ndate = 2026-10-11\ntemplate = "quiet.html"\n+++\n` },
      "news/untitled.md needs a title in its front matter",
    ],
  ];
  const others: [Record<string, string>, string][] = [
    [replaceConfig(account, `{ title = "Account", links = [] }`), "directory[1] needs links"],
    [
      templateCase(`{{ <cui_globalnav wordmark="Cider" home="/" links={[]} ${words} /> }}`),
      "the global nav needs a link in [extra] nav",
    ],
    [
      templateCase(`{{ <cui_footer copyright="Example Inc." directory_aria_label="Directory" /> }}`),
      "the footer needs [extra.words] directory when [extra] directory is set, and none without it",
    ],
    [templateCase(`{% <cui_list> %} {% </cui_list> %}`), "cui_list needs rows"],
    [replaceConfig(navLink, `{ text = "Products", href = "/products/" }`), "nav[1] needs label, not text"],
    [
      replaceConfig(`{ label = "News", href = "/news/" }] },`, `{ text = "News", href = "/news/" }] },`),
      "directory[0].links[1] needs label, not text",
    ],
    [replaceConfig(copyright, copyright.replace("{ label =", "{ text =")), "[extra] copyright needs label, not text"],
    [appendWords(`home = "Go to the home page"`), "[extra.words] needs not_found_link, not home"],
    [appendWords(`menu = "Menu"`), "[extra.words] needs open, not menu"],
    [
      {
        ...quiet,
        "content/quiet/_index.md": `+++\ntitle = "Quiet"\ntemplate = "quiet.html"\n+++\n`,
        "content/quiet/untitled.md": `+++\ntemplate = "quiet.html"\n+++\n\nA body.\n`,
        "content/news/_index.md": `+++\ntitle = "News"\n+++\n`,
        "content/news/untitled.md": `+++\ntemplate = "quiet.html"\n+++\n\nA body.\n`,
      },
      "news/untitled.md needs a title in its front matter",
    ],
    [
      {
        ...quiet,
        "content/quiet/_index.md": `+++\ntitle = "Quiet"\ntemplate = "quiet.html"\n+++\n`,
        "content/quiet/untitled.md": `+++\n+++\n\nA body.\n`,
      },
      "quiet/untitled.md needs a title in its front matter",
    ],
    [{ "content/untitled/_index.md": `+++\n+++\n\nA body.\n` }, "untitled/_index.md needs a title in its front matter"],
    [
      {
        "content/paged/_index.md": `+++\ntitle = "Paged"\npaginate_by = 1\n+++\n`,
        "content/paged/one.md": `+++\ntitle = "One"\n+++\n`,
        "content/paged/two.md": `+++\ntitle = "Two"\n+++\n`,
      },
      "no pager; remove paginate_by from paged/_index.md",
    ],
  ];
  // a text of blanks alone, a space's and Unicode's, is refused in the words an empty one is
  const blankTexts = [" ", "\u3000\u200B"].flatMap((blank) =>
    emptyTexts.map(([extra, want]): (typeof emptyTexts)[number] => {
      const files = Object.entries(extra).map(([path, text]) => [path, text.replaceAll(`""`, `"${blank}"`)] as const);
      assert.ok(
        files.some(([path, text]) => text !== extra[path]),
        `${want}: its case gives no text as "", which is given again as "${visible(blank)}": write "", or move the case to others. It gives ${givenFiles(extra)}`,
      );
      return [Object.fromEntries(files), want];
    }),
  );
  for (const [extra, want] of others) {
    assert.ok(
      !Object.values(extra).some((text) => text.includes(`""`)),
      `${want}: its case gives a text as "": move it to emptyTexts, which gives it again as blanks. It gives ${givenFiles(extra)}`,
    );
  }
  for (const [extra, want] of [...emptyTexts, ...blankTexts, ...others]) {
    await assertRefused(extra, want);
  }
});

test("the home page's title, a section's heading, the copyright's link and its line are none when empty, and refused when of blanks alone", async () => {
  const config = read("zola/test/site/config.toml");
  const copyrightHref = (address: string): Record<string, string> => {
    const updated = config.replace(`reserved.", href = "/writing/"`, `reserved.", href = "${address}"`);
    assert.notEqual(updated, config, "zola/test/site/config.toml has no copyright with an href to replace");
    return { "config.toml": updated };
  };
  // with a directory the label is needed, and refused in other words
  const copyrightLabel = (text: string): Record<string, string> => {
    const updated = config.replace(
      /^directory = \[\n[\s\S]*$/m,
      `copyright = { label = "${text}", href = "/writing/" }\n`,
    );
    assert.notEqual(
      updated,
      config,
      "zola/test/site/config.toml has no directory, with the copyright after it, to replace",
    );
    return { "config.toml": updated };
  };
  const homeTitle = (text: string): Record<string, string> => ({
    "content/_index.md": `+++\ntitle = "${text}"\n+++\n`,
  });
  const heading = (text: string): Record<string, string> => ({
    "content/news/_index.md": `+++\ntitle = "News"\n[extra]\nheading = "${text}"\n+++\n`,
  });
  const empty = await built({ ...homeTitle(""), ...heading(""), ...copyrightHref("") });
  assert.doesNotMatch(empty.get("index.html") ?? "", /<h1/);
  assert.doesNotMatch(empty.get("news/index.html") ?? "", /<h2/);
  assert.match(empty.get("index.html") ?? "", /<p class="cui-global-footer-copyright">Copyright [^<]*<\/p>/);
  assert.doesNotMatch((await built(copyrightLabel(""))).get("index.html") ?? "", /<footer/);
  for (const blank of [" ", "\u3000", "\u200B"]) {
    for (const [extra, want] of [
      [homeTitle(blank), `_index.md needs a title in its front matter, or title = "" for none`],
      [heading(blank), `news/_index.md needs heading in its [extra], or heading = "" for none`],
      [copyrightHref(blank), `[extra] copyright needs href, or href = "" for none`],
      [copyrightLabel(blank), `[extra] copyright needs label, or label = "" for none`],
    ] as const) {
      await assertRefused(extra, want);
    }
  }
});

test("a copyright's label and a section's heading of 0 are given: the footer, its directory and the heading are written", async () => {
  const config = read("zola/test/site/config.toml");
  const label = `copyright = { label = "Copyright © 2026 Example Inc. All rights reserved."`;
  assertHolds(config, label, "zola/test/site/config.toml");
  const found = await built({
    "config.toml": config.replace(label, "copyright = { label = 0"),
    "content/news/_index.md": `+++\ntitle = "News"\n[extra]\nheading = 0\n+++\n`,
  });
  const html = pageOf(found, "news/index.html");
  for (const want of [
    `<h2 class="cz-pages-heading">0</h2>`,
    `<nav class="cui-global-footer-directory" aria-label="Directory">`,
    `<p class="cui-global-footer-copyright"><a href="/writing/">0</a></p>`,
  ]) {
    assertHolds(html, want, "news/index.html, given 0 as its heading and as the copyright's label,");
  }
});

test("an optional text of blanks alone is written as one that is not given: nothing", async () => {
  const raw = read("zola/test/site/config.toml");
  const own = `description = "The pages ciderui-zola's checks build."`;
  assertHolds(raw, own, "zola/test/site/config.toml");
  const row = (blank: string): string =>
    `{{ <cui_list_row title="Row" href="/x/" detail="${blank}" aside="${blank}" /> }}`;
  for (const blank of ["", " ", "\u3000\u200B"]) {
    const files = {
      "content/_index.md": `+++\ntitle = "Home"\ndescription = "${blank}"\n+++\n`,
      "content/news/_index.md": `+++\ntitle = "News"\ndescription = "${blank}"\n+++\n`,
      "content/news/blank.md": `+++\ntitle = "Blank"\ndescription = "${blank}"\n+++\n\n{% <cui_list> %}${row(blank)}{% </cui_list> %}\n`,
    };
    const inheriting = await built(files);
    const none = await built({ ...files, "config.toml": raw.replace(own, `description = "${blank}"`) });
    for (const path of ["index.html", "news/index.html", "news/blank/index.html"]) {
      const given = `${path}, its description ${JSON.stringify(blank)}`;
      assert.equal(
        description.exec(inheriting.get(path) ?? "")?.[0],
        `<meta name="description" content="The pages ciderui-zola&#39;s checks build.">`,
        `${given}: the site's stands in`,
      );
      const html = none.get(path) ?? "";
      assert.match(html, /<h1 class="cz-title">/, path);
      assert.doesNotMatch(html, /<meta name="description"|class="cz-description"/, `${given}, and the site's`);
    }
    const givenBlank = `with ${JSON.stringify(visible(blank))} as each optional text,`;
    assertHolds(
      pageOf(none, "news/blank/index.html"),
      `<li class="cui-list-row"><div><a href="/x/" class="cui-list-title">Row</a></div></li>`,
      `news/blank/index.html, ${givenBlank}`,
    );
    const listed = `<li class="cui-list-row"><div><a href="https://check.test/news/blank/" class="cui-list-title">Blank</a></div></li>`;
    assertHolds(pageOf(none, "news/index.html"), listed, `news/index.html, ${givenBlank}`);
  }
});

const storyTitle = "Story 1: a release with one change worth reading about";
const storyDescription =
  "What story 1 changed, and why it matters to the people who use it every day, in two lines at most before the rest is cut.";

test("a page with a description says its own in its head", async () => {
  const found = await built();
  for (const [path, want] of [
    ["news/story-1/index.html", `<meta name="description" content="${storyDescription}">`],
    ["news/index.html", `<meta name="description" content="What changed, newest first.">`],
  ] as const) {
    assert.equal(description.exec(found.get(path) ?? "")?.[0], want, path);
  }
});

const header = /<header class="cz-header">[\s\S]*?<\/header>/;

// what `pattern` takes out of a page, so that a refusal shows it beside what is wanted
function taken(found: ReadonlyMap<string, string>, path: string, pattern: RegExp): string {
  const html = found.get(path);
  if (html === undefined) {
    return `no page ${path} built`;
  }
  return pattern.exec(html)?.[0] ?? `${path} holds nothing of the form ${String(pattern)}`;
}

test("a page's header is its title, its description and its date in the site's words", async () => {
  const found = await built();
  const want = `<header class="cz-header">\n<h1 class="cz-title">${storyTitle}</h1><p class="cz-description">${storyDescription}</p><time class="cz-date" datetime="2026-10-11">October 11, 2026</time>\n</header>`;
  assert.equal(taken(found, "news/story-1/index.html", header), want);
});

test("a section's header is its title and its description", async () => {
  const found = await built();
  const want = `<header class="cz-header">\n<h1 class="cz-title">News</h1><p class="cz-description">What changed, newest first.</p>\n</header>`;
  assert.equal(taken(found, "news/index.html", header), want);
});

test("a section lists its pages under its heading, each with its link, description and date", async () => {
  const found = await built();
  const html = pageOf(found, "news/index.html");
  for (const want of [
    `<h2 class="cz-pages-heading">Latest News</h2>\n<ul class="cui-list">`,
    `<li class="cui-list-row"><div><a href="https://check.test/news/story-1/" class="cui-list-title">${storyTitle}</a><p class="cui-list-detail">${storyDescription}</p></div><div class="cui-list-aside">October 11, 2026</div></li>`,
  ]) {
    assertHolds(html, want, "news/index.html");
  }
  // laid out as the list's example is, a row on a line of its own
  const rows = taken(found, "news/index.html", /<ul class="cui-list">[\s\S]*?<\/ul>/);
  assert.match(rows, /^<ul class="cui-list">(\n {2}<li class="cui-list-row">.*<\/li>){5}\n<\/ul>$/);
});

test("a page's and a section's markdown is written as HTML in the kit's prose", async () => {
  const found = await built();
  for (const [path, want] of [
    ["news/story-1/index.html", `<div class="cui-prose cz-prose"><p>The change in story 1, in one paragraph.</p>`],
    [
      "index.html",
      `<div class="cui-prose cz-prose"><p>Cider makes small tools that stay out of the way. Read the <a href="/news/">news</a>`,
    ],
  ] as const) {
    assertHolds(pageOf(found, path), want, path);
  }
});

test("the 404 is the site's words as its title over a link home in its words", async () => {
  const found = await built();
  const want = `<header class="cz-header">\n<h1 class="cz-title">The page you’re looking for can’t be found.</h1>\n</header>\n<p><a class="cui-text-link" href="https://check.test/">Go to the home page</a></p>`;
  assert.equal(taken(found, "404.html", /<header class="cz-header">[\s\S]*?<\/header>\n<p>.*?<\/p>/), want);
});

test("the nav's wordmark links the home page, and the footer's line where the site says", async () => {
  const found = await built();
  assert.ok(found.size > 0, "zola built 0 pages of the test site as it is, want one at least");
  for (const [path, html] of found) {
    for (const want of [
      `<li><a href="https://check.test/" class="cui-global-nav-wordmark">Cider</a></li>`,
      `<p class="cui-global-footer-copyright"><a href="/writing/">Copyright © 2026 Example Inc. All rights reserved.</a></p>`,
    ]) {
      assertHolds(html, want, path);
    }
  }
});

// decisions 78 and 116
const markupCases: readonly (readonly [string, string])[] = [
  [
    "components/site/global-nav/examples/globalnav.html",
    `{{ <cui_globalnav wordmark="Cider" home="/" links={${nav}} ${words} /> }}`,
  ],
  [
    "components/site/global-footer/examples/footer.html",
    `{{ <cui_footer copyright="Example Inc." href="/company/" /> }}`,
  ],
  [
    "browser/zola/directory/examples/directory.html",
    `{{ <cui_footer copyright="Example Inc." href="/company/" directory_aria_label="Directory" directory={[{"title": "Products", "links": [{"label": "Store", "href": "/store/"}, {"label": "Laptops", "href": "/laptops/"}, {"label": "Phones", "href": "/phones/"}]}, {"title": "Account", "links": [{"label": "Your Account", "href": "/account/"}, {"label": "Order History", "href": "/orders/"}]}]} /> }}`,
  ],
  [
    "browser/zola/list/examples/list.html",
    `{% <cui_list> %}\n${[
      `  {{ <cui_list_row title="Software keyboard fails to appear in a playground app" href="#keyboard" detail="The on-screen keyboard does not appear when editing a text field in an app made and run in Acme Playgrounds. It happens in a new, empty app too, with no code of its own." aside="3 replies · 8m" /> }}`,
      `  {{ <cui_list_row title="Enrollment still pending after ten days" href="#enrollment" detail="Payment went through and the ID was sent the same day." aside="12 replies · 2h" /> }}`,
      `  {{ <cui_list_row title="Widgets stop refreshing after an update" href="#widgets" /> }}`,
    ].join("\n")}\n{% </cui_list> %}`,
  ],
];

// The Swift kit writes a part's example with no line end between its elements, and the theme's component writes each
// element on a line: the two are compared with their lines joined, and an example of the theme's own part whole.
function linesJoined(html: string): string {
  return html
    .split("\n")
    .map((line) => line.trim())
    .join("");
}

// every case on one page: one build for all
test("the components write the bytes of the theme's own examples, and the elements of the sets'", async () => {
  const page = markupCases.map(([example, source]) => `<!--begin ${example}-->\n${source}\n<!--end ${example}-->\n`);
  const found = await built({
    "content/parity/_index.md": `+++\ntitle = "Parity"\ntemplate = "parity.html"\n+++\n`,
    "templates/parity.html": page.join(""),
  });
  const html = pageOf(found, "parity/index.html");
  for (const [example] of markupCases) {
    const begin = `<!--begin ${example}-->`;
    assertHolds(html, begin, "parity/index.html");
    const [, begun = ""] = html.split(begin);
    const [markup] = begun.split(`<!--end ${example}-->`);
    if (example.startsWith("browser/zola/")) {
      assert.equal(markup, `\n${read(example)}`, example);
    } else {
      assert.equal(linesJoined(markup ?? ""), linesJoined(read(example)), example);
    }
  }
});

// a text with each character that HTML escapes, as Tera's source writes it and as every page writes it
const odd = `"<b>\\"&'x"`;
const oddEscaped = "&lt;b&gt;&quot;&amp;&#39;x";
// what a page holds where one character of it, or each, is not escaped
const oddRaw = /<b>|gt;"|&&|&'|'x/;

// each component called with the odd text for each argument where it writes it, and once more without the argument that
// it writes another way when it is not given (the footer's line is no link with no href)
const oddCalls: Readonly<Record<string, string>> = {
  cui_text: `{{ <cui_text text=${odd} /> }}`,
  cui_given: `{{ <cui_given text=${odd} /> }}`,
  cui_needs: `<p>{{ <cui_needs text="a text" message="a message" /> }}</p>`,
  cui_href: `{{ <cui_href href=${odd} of="a link" /> }}`,
  cui_globalnav: `{{ <cui_globalnav wordmark=${odd} home=${odd} links={[{"label": ${odd}, "href": ${odd}}]} aria_label=${odd} skip_label=${odd} open_aria_label=${odd} close_aria_label=${odd} /> }}`,
  cui_footer: `{{ <cui_footer copyright=${odd} href=${odd} directory_aria_label=${odd} directory={[{"title": ${odd}, "links": [{"label": ${odd}, "href": ${odd}}]}]} /> }}{{ <cui_footer copyright=${odd} /> }}`,
  cui_list_row: `{% <cui_list> %}{{ <cui_list_row title=${odd} href=${odd} detail=${odd} aside=${odd} /> }}{% </cui_list> %}`,
};

test("a component escapes its values itself: a page's Markdown and a template get the same bytes", async () => {
  for (const [, name = "", parameters = ""] of read("zola/templates/cui.html").matchAll(
    /\{% component (\w+)\(([^)]*)\)/g,
  )) {
    for (const [, parameter = ""] of parameters.matchAll(/(\w+)(?:=[^,]*)?(?:,|$)/g)) {
      assertHolds(oddCalls[name] ?? "", ` ${parameter}=`, `oddCalls' call of ${name}, which takes ${parameter},`);
    }
  }
  const source = Object.entries(oddCalls)
    .map(([name, call]) => `<div><!--begin ${name}-->\n${call}\n<!--end ${name}--></div>\n`)
    .join("\n");
  const found = await built({
    "content/odd-markdown.md": `+++\ntitle = "Odd"\n+++\n\n${source}`,
    "content/odd-template/_index.md": `+++\ntitle = "Odd"\ntemplate = "odd.html"\n+++\n`,
    "templates/odd.html": source,
  });
  const written = (path: string, name: string): string => {
    const html = pageOf(found, path);
    const begin = `<!--begin ${name}-->`;
    assertHolds(html, begin, path);
    const [, begun = ""] = html.split(begin);
    const [markup = ""] = begun.split(`<!--end ${name}-->`);
    return markup;
  };
  for (const [name, call] of Object.entries(oddCalls)) {
    const fromTemplate = written("odd-template/index.html", name);
    assert.equal(
      written("odd-markdown/index.html", name),
      fromTemplate,
      `${name}: Markdown's bytes, then a template's`,
    );
    assert.doesNotMatch(fromTemplate, oddRaw, name);
    assert.equal(fromTemplate.split(oddEscaped).length, call.split(odd).length, `${name} writes each text it is given`);
  }
});

test("a number is written as its digits, a text escaped once, and markup marked safe as given, in Markdown and a template", async () => {
  const rows = `{% <cui_list> %}{{ <cui_list_row title={2026} href="/" detail="Q & A" aside="Q &amp; A" /> }}{{ <cui_list_row title={0} href="/" /> }}{{ <cui_list_row title={"<i>S</i>" | safe} href="/" /> }}{% </cui_list> %}\n`;
  const found = await built({
    "content/kinds-markdown.md": `+++\ntitle = "Kinds"\n+++\n\n${rows}`,
    "content/kinds/_index.md": `+++\ntitle = "Kinds"\ntemplate = "kinds.html"\n+++\n`,
    "templates/kinds.html": rows,
  });
  for (const path of ["kinds-markdown/index.html", "kinds/index.html"]) {
    for (const want of [
      `class="cui-list-title">2026</a>`,
      `class="cui-list-title">0</a>`,
      `<p class="cui-list-detail">Q &amp; A</p>`,
      `<div class="cui-list-aside">Q &amp;amp; A</div>`,
      `class="cui-list-title"><i>S</i></a>`,
    ]) {
      assertHolds(pageOf(found, path), want, path);
    }
  }
});

test("each setting and each text of a front matter is written escaped, on every page", async () => {
  const text = (name: string): string => `"${name}<b>\\"&'x"`;
  const link = (name: string): string => `{ label = ${text(`${name}-label`)}, href = ${text(`${name}-href`)} }`;
  const wordNames = ["skip", "nav", "open", "close", "directory", "date", "not_found", "not_found_link"];
  const found = await built({
    "config.toml": `base_url = ${text("https://check.test/site-base")}
title = ${text("site-title")}
description = ${text("site-description")}
theme = "ciderui/zola"
generate_feeds = true
[extra]
nav = [${link("nav-link")}]
directory = [{ title = ${text("directory-title")}, links = [${link("directory-link")}] }]
copyright = ${link("copyright")}
[extra.words]
${wordNames.map((word) => `${word} = ${text(`${word}-word`)}`).join("\n")}
`,
    "content/odd/_index.md": `+++\ntitle = ${text("section-title")}\ndescription = ${text("section-description")}\n[extra]\nheading = ${text("section-heading")}\n+++\n`,
    "content/odd/page.md": `+++\ntitle = ${text("page-title")}\ndescription = ${text("page-description")}\ndate = 2026-10-11\n+++\n`,
  });
  const classes = readSiteClasses();
  for (const [path, html] of found) {
    assert.doesNotMatch(html, oddRaw, path);
    assert.deepEqual(markupProblems(html, classes), [], path);
    const base = `href="https://check.test/site-base${oddEscaped}/`;
    for (const made of ["ciderui.css?h=", "ciderui-zola.css?h=", `atom.xml"`, `" class="cui-global-nav-wordmark"`]) {
      assertHolds(html, `${base}${made}`, path);
    }
  }
  const everyPage = [...found.values()].join("");
  const wordsTable = read("zola/theme.toml").split("[extra.words]\n")[1] ?? "";
  const themeWords = [...wordsTable.matchAll(/^(\w+) = /gm)].map(([, word]) => word);
  assert.deepEqual(wordNames, themeWords, "the words given here, then zola/theme.toml's: give each word its text here");
  for (const name of [
    "site-title",
    "site-description",
    "nav-link-label",
    "nav-link-href",
    "directory-title",
    "directory-link-label",
    "directory-link-href",
    "copyright-label",
    "copyright-href",
    "section-title",
    "section-description",
    "section-heading",
    "page-title",
    "page-description",
    ...wordNames.map((word) => `${word}-word`),
  ]) {
    assertHolds(everyPage, `${name}${oddEscaped}`, "every page, one after another,");
  }
});

// markup by its nature: rows, and what Zola made of a page's Markdown
const markedSafe = new Set(["{{ body | safe }}", "{{ page.content | safe }}", "{{ section.content | safe }}"]);

function safeProblems(path: string, template: string): string[] {
  const code = template.replaceAll(/\{#[\s\S]*?#\}/g, (comment) => comment.replaceAll(/[^\n]/g, " "));
  return [...code.matchAll(/\{\{[^{}]*\}\}|\bsafe\b/g)]
    .filter(([found]) => /\bsafe\b/.test(found) && !markedSafe.has(found))
    .map(
      ({ 0: found, index }) =>
        `${path}:${String(code.slice(0, index).split("\n").length)}: ${found} is written unescaped: take out safe; ${[...markedSafe].join(", ")} alone are markup`,
    );
}

test("the theme marks safe a list's rows and a page's and a section's content alone", () => {
  for (const name of readdirSync(join(root, "zola", "templates"))) {
    assert.deepEqual(safeProblems(name, read(`zola/templates/${name}`)), []);
  }
  for (const planted of [
    "{{ page.title | safe }}",
    "{{page.title|safe}}",
    "{{ page.content ~ page.title | safe }}",
    "{% filter safe %}{{ page.title }}{% endfilter %}",
    "{{ <cui_list_row title={page.title | safe} href={page.permalink} /> }}",
  ]) {
    const problems = safeProblems("planted.html", `{# safe #}\n{{ body | safe }}\n${planted}`);
    assert.equal(problems.length, 1, planted);
    assert.match(problems[0] ?? "", /^planted\.html:3: /);
  }
});

const hrefRule =
  "write one of http:, https:, mailto: or tel:, or one with no scheme (/x/, news/, #x, ./a:b), with no space before it and no tab, line end or other control character in it";

test("an address of a scheme the theme does not know is refused with its page, its item and what to write", async () => {
  const base = read("zola/test/site/config.toml");
  const replaced = (old: string, replacement: string): Record<string, string> => {
    const updated = base.replace(old, replacement);
    assert.notEqual(updated, base, `zola/test/site/config.toml has no ${old}`);
    return { "config.toml": updated };
  };
  const row = `{% <cui_list> %}{{ <cui_list_row title="A \\"row\\"" href="javascript:alert(1)" /> }}{% </cui_list> %}\n`;
  const products = replaced(
    `label = "Products", href = "/products/"`,
    `label = "Products", href = "javascript:alert(1)"`,
  );
  // every page writes the setting; Zola renders them side by side and names one: the 404, or a page that failed before
  // the 404 was begun
  const anyPage = /Failed to render (?:404\.html|(?:page|section) '[^']*')\n/;
  const cases: [Record<string, string>, string, RegExp][] = [
    [products, "nav[1]", anyPage],
    [{ ...products, "templates/404.html": "A 404 of the site's own, with no nav.\n" }, "nav[1]", anyPage],
    [
      replaced(`label = "News", href = "/news/" }] }`, `label = "News", href = "javascript:alert(1)" }] }`),
      "directory[0].links[1]",
      anyPage,
    ],
    [
      replaced(`reserved.", href = "/writing/"`, `reserved.", href = "javascript:alert(1)"`),
      "[extra] copyright",
      anyPage,
    ],
    [
      { "content/rows.md": `+++\ntitle = "Rows"\n+++\n\n${row}` },
      `cui_list_row "A \\"row\\""`,
      /Failed to render page content of '[^']*\/content\/rows\.md'\n/,
    ],
    [
      { "content/rows.md": `+++\ntitle = "Rows"\ntemplate = "rows.html"\n+++\n`, "templates/rows.html": row },
      `cui_list_row "A \\"row\\""`,
      /Failed to render page '[^']*\/content\/rows\.md'\n/,
    ],
    [
      { "content/rows/_index.md": `+++\ntitle = "Rows"\n+++\n\n${row}` },
      `cui_list_row "A \\"row\\""`,
      /Failed to render section content of '[^']*\/content\/rows\/_index\.md'\n/,
    ],
    [
      {
        "content/own.md": `+++\ntitle = "Own"\ntemplate = "own.html"\n+++\n`,
        "templates/own.html": `{{ <cui_globalnav wordmark="Cider" home="javascript:alert(1)" links={${nav}} ${words} /> }}\n`,
      },
      "cui_globalnav home",
      /Failed to render page '[^']*\/content\/own\.md'\n/,
    ],
  ];
  for (const [extra, item, page] of cases) {
    const log = await assertRefused(extra, `${item} needs another href than "javascript:alert(1)": ${hrefRule}`);
    assert.match(log, page);
  }
});

// TOML's basic string and JSON's have one spelling, but for U+007F, which TOML takes escaped alone
function tomlString(text: string): string {
  return JSON.stringify(text).replaceAll("\u007F", "\\u007F");
}

test("a base_url begins with http:// or https:// and a host, or with /, and another is refused as config.toml has it", async () => {
  const base = read("zola/test/site/config.toml");
  const baseURL = (address: string): Record<string, string> => ({
    "config.toml": base.replace(`base_url = "https://check.test"`, `base_url = ${tomlString(address)}`),
  });
  for (const [address, home] of [
    ["http://check.test", "http://check.test/"],
    ["HTTPS://check.test/docs/", "HTTPS://check.test/docs/"],
    ["/", "/"],
    ["/docs", "/docs/"],
    ["//check.test", "//check.test/"],
  ] as const) {
    const found = await built(baseURL(address));
    const want = `<li><a href="${home}" class="cui-global-nav-wordmark">Cider</a></li>`;
    const site = `of a site whose base_url is ${tomlString(address)}`;
    assertHolds(pageOf(found, "index.html"), want, `index.html ${site}`);
    const link = `<a class="cui-text-link" href="${home}">Go to the home page</a>`;
    assertHolds(pageOf(found, "404.html"), link, `404.html ${site}`);
  }
  for (const address of [
    "ftp://check.test",
    "javascript:x//",
    "mailto:a@check.test",
    "check.test",
    "https:check.test",
    "http\u017F://check.test",
    " https://check.test",
    "https://check.test\n",
    "https://check\t.test",
    "https://check.test/\u0001",
    "https://check.test/\u007F",
    "https://",
    "https:///docs",
    "https://?x",
    "https://#x",
    "https:// check.test",
    "https://\u0001check.test",
    "https://\u007Fcheck.test",
    "https://check.test ",
    "https://check.test/a b",
    "/ docs",
    "https://check.test?x=1",
    "https://check.test#x",
  ]) {
    await assertRefused(
      baseURL(address),
      `base_url (in config.toml, or given by --base-url) needs another address than ${tomlString(address)}: write one that begins with http:// or https:// and a host, or with /, and holds no space, ?, # or control character`,
    );
  }
});

test("the theme takes an address with no scheme and four schemes in either case, and no other as a browser reads it", async () => {
  const base = read("zola/test/site/config.toml");
  const navOf = (address: string): Record<string, string> => ({
    "config.toml": base.replace(`label = "News", href = "/news/"`, `label = "News", href = ${tomlString(address)}`),
  });
  for (const address of [
    "/x",
    "news/",
    "#x",
    "?q=1",
    "/a:b",
    "#a:b",
    "?a:b",
    "./a:b",
    "//check.test/x",
    "a b",

    "http://check.test/",
    "https://check.test/",
    "HTTPS://check.test/",
    "mailto:a@check.test",
    "MailTo:a@check.test",
    "tel:+15550100",
    "Tel:+15550100",
  ]) {
    const found = await built(navOf(address));
    const want = `<li><a href="${address}" class="cui-global-nav-link">News</a></li>`;
    assertHolds(
      pageOf(found, "index.html"),
      want,
      `index.html of a site whose nav[0] has the href ${tomlString(address)}`,
    );
  }
  for (const address of [
    "javascript:x",
    "JavaScript:x",
    "vbscript:x",
    "data:text/html,x",
    "ftp://check.test/",
    "a:b",
    ":x",
    " javascript:x",
    "\tjavascript:x",
    "\u0001javascript:x",
    "java\tscript:x",
    "java\nscript:x",
    "java\rscript:x",
    "javascript\n:x",
    " /x",
    "\u0001/x",
    "/x\ty",
    "/x\n",
    "/x\u007F",
    "\u00A0javascript:x",
    "http\u017F://check.test/",
  ]) {
    await assertRefused(navOf(address), `nav[0] needs another href than ${tomlString(address)}: ${hrefRule}`);
  }
});

test("an address is escaped where a site marks it safe too", async () => {
  const found = await built({
    "content/marked/_index.md": `+++\ntitle = "Marked"\ntemplate = "marked.html"\n+++\n`,
    "templates/marked.html": `{{ <cui_list_row title="Row" href={"a&colon;b" | safe} /> }}\n`,
  });
  assert.match(found.get("marked/index.html") ?? "", /<a href="a&amp;colon;b" /);
});

// href={…}, of one brace, and href="" are a component's argument and its default, which the component's own markup
// writes; two braces, or a brace before % or #, are Tera's inside an attribute with no quotes
function hrefProblems(path: string, template: string): string[] {
  return [
    ...template.matchAll(
      /\bhref\s*=(?!\s*(?:\{(?![{%#])|""|"#main"|"\{\{ <cui_href |"\{\{ get_url\([^)]*\) \| str \| escape \}\}"))/g,
    ),
  ].map(
    ({ index }) =>
      `${path}:${String(template.slice(0, index).split("\n").length)}: an href goes by no cui_href: write href="{{ <cui_href href={…} of="…" /> }}", or href="{{ get_url(…) | str | escape }}" for an address that Zola makes of base_url`,
  );
}

test("every href of the theme is written by cui_href, or is Zola's of base_url, escaped", () => {
  for (const name of readdirSync(join(root, "zola", "templates"))) {
    assert.deepEqual(hrefProblems(name, read(`zola/templates/${name}`)), []);
  }
  for (const planted of [
    `<a href="{{ page.permalink }}">`,
    `<a\nhref = '/x'>`,
    "<a href={{ section.permalink }}>",
    `<a href="{{ get_url(path='/', trailing_slash=true) }}">`,
    "<a href = {% if page %}/x{% endif %}>",
    "<a href={# a comment #}{{ page.permalink }}>",
  ]) {
    assert.equal(hrefProblems("planted.html", planted).length, 1, planted);
  }
  for (const kept of [`{{ <cui_list_row href={p.permalink} /> }}`, `write href = "" for none`]) {
    assert.deepEqual(hrefProblems("kept.html", kept), []);
  }
});

test("the pinned Zola is the theme's min_version, fetched at its sha256 alone", async () => {
  assert.equal(
    read("zola/theme.toml").match(/^min_version = "([^"]*)"$/m)?.[1],
    zolaVersion,
    "zola/theme.toml's min_version is another Zola than scripts/zola.ts's zolaVersion: write one version in both",
  );
  for (const asset of Object.values(zolaAssets)) {
    assert.match(asset.sha256, /^[0-9a-f]{64}$/);
    assert.ok(asset.bytes > 0, `${asset.url} has the size ${String(asset.bytes)}, want one above 0`);
  }
  assert.throws(() => zolaAsset("win32-x64"), /no Zola [\d.]+ is pinned for win32-x64: add its release archive's/);
  const asset = zolaAsset("darwin-arm64");
  assert.throws(() => verified(asset, new Uint8Array([1])), /has sha256 [0-9a-f]{64}, not the pinned cbffbd29/);
  const cache = mkdtempSync(join(scratch, "cache-"));
  await assert.rejects(
    fetchZola("darwin-arm64", cache, async () => Promise.resolve(new Uint8Array([1]))),
    /not the pinned/,
    "a download of other bytes is refused",
  );
  assert.deepEqual(readdirSync(cache), [], "a refused download left its work directory");
});

test("a download is given up at its bound where its answer never ends, and refused at a byte more or less than is pinned", async (context) => {
  const server = createServer((request, response) => {
    response.writeHead(200).write("four");
    if (request.url === "/whole") {
      response.end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  assert.ok(
    typeof address === "object" && address !== null,
    `the server listening on 127.0.0.1 has the address ${JSON.stringify(address)}, want one with a port`,
  );
  const from = `http://127.0.0.1:${String(address.port)}`;
  assert.equal(Buffer.from(await get({ url: `${from}/whole`, bytes: 4 })).toString(), "four");
  await assert.rejects(get({ url: `${from}/whole`, bytes: 5 }), /answered 4 bytes, not the 5 pinned$/);
  // refused as the byte past the size comes, which the answer that never ends shows
  await assert.rejects(get({ url: `${from}/stalled`, bytes: 3 }), /answered more than the 3 bytes pinned$/);
  // of a real answer the bound alone is sure to come, which a busy machine may reach before the first byte
  await assert.rejects(
    get({ url: `${from}/stalled`, bytes: 5 }, 200),
    /\/stalled had answered [04] of 5 bytes after 0\.2s and was given up: look at this machine's network/,
  );
});

test("a download given up at its bound says how much of it had come", async (context) => {
  // an answer read before any timer runs, and then nothing until it is given up
  context.mock.method(globalThis, "fetch", async (_url: string, { signal }: { readonly signal: AbortSignal }) => {
    const body = new ReadableStream({
      start(answer) {
        answer.enqueue(Buffer.from("four"));
        signal.addEventListener("abort", () => {
          answer.error(signal.reason);
        });
      },
    });
    return Promise.resolve(new Response(body));
  });
  await assert.rejects(
    get({ url: "https://zola.test/stalled", bytes: 5 }, 20),
    /\/stalled had answered 4 of 5 bytes after 0\.02s and was given up: /,
  );
});

test("tar and zola build are each ended at their bound", async (context) => {
  const folder = scratchDirectory(context, "ciderui-zola-bound-");
  // an archive whose bytes do not come, and which ends, as the program below does, where no bound ends its reader
  const archive = join(folder, "zola.tar.gz");
  outputOf("test", "mkfifo", [archive]);
  const writer = spawn("sh", ["-c", 'exec sleep 20 > "$1"', "writer", archive], { stdio: "ignore" });
  context.after(() => writer.kill("SIGKILL"));
  assert.throws(() => {
    unpack(archive, folder, 50);
  }, /^Error: zola: tar -xzf .* had not ended after 0\.05s and was ended, /);
  const zola = join(folder, "zola");
  writeFileSync(zola, "#!/bin/sh\nexec sleep 20\n", { mode: 0o755 });
  await assert.rejects(
    zolaBuild(folder, join(folder, "public"), { zola, bound: 50 }),
    /^Error: zola: .*\/zola --root .* build .* had not ended after 0\.05s and was ended, /,
  );
});

test("the test site a run reads is built in a directory of the run's own, under the tree the image mounts", async (context) => {
  const publicDir = await buildTestSite();
  const own = join("node_modules", ".cache", "ciderui-zola-site", String(process.pid));
  context.after(() => {
    rmSync(join(root, own), { recursive: true, force: true });
  });
  assert.ok(publicDir.startsWith(`${own}/`), `${publicDir} is not under ${own}`);
  const names = readdirSync(join(root, publicDir));
  assert.ok(names.includes("index.html"), `${publicDir} holds ${names.join(", ")}: want index.html in it`);
});

test("a run handed no test site is refused naming npm run pw, and one handed it reads it under the checkout", () => {
  for (const unset of [undefined, ""]) {
    assert.throws(
      () => readTestSitePublicDir(unset),
      /^Error: CIDERUI_TEST_SITE is not set: npm run pw builds the Zola test site and sets it$/,
    );
  }
  assert.equal(readTestSitePublicDir("site/public"), join(root, "site/public"));
});
