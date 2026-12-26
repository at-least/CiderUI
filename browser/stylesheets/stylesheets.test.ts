import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";
import { withoutCommentsAndStrings } from "../harness/css.ts";
import { drawnNames, kitNames, kitNamesPath, kitNamesSwift, readKitSources } from "../harness/lint.ts";
import { readExamples, readParts, readThemeParts, root, sets } from "../harness/parts.ts";
import { slotTablePath, slotTableSwift, slotUtilities, themeColors } from "../harness/slots.ts";
import { consoleSteps } from "../harness/want.ts";

function read(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

function partStylesheets(): string[] {
  const paths = globSync("components/*/*/*.css", { cwd: root });
  assert.ok(paths.length > 0, "the repository holds no part's stylesheet");
  return paths;
}

// the Zola theme's own, whose parts are the site set's look too (decision 116)
function themeStylesheets(): string[] {
  const paths = globSync("zola/css/*.css", { cwd: root });
  assert.ok(paths.length > 0, "zola/css holds no stylesheet");
  return paths;
}

// what a page links: each set's sheet, and the theme's beside the site set's
const shippedSheets = [...sets.map((set) => `dist/${set}.css`), "zola/static/ciderui-zola.css"];

// rule 5: a touch screen never matches (hover: hover), but may match a query that negates it or offers another beside it
function needsHover(prelude: string): boolean {
  return (
    prelude.startsWith("@media") &&
    prelude.split(",").every((query) => /\(\s*hover\s*:\s*hover\s*\)/.test(query) && !/\b(not|or)\b/.test(query))
  );
}

function hoverOutsideItsQuery(sheet: string): string[] {
  const css = withoutCommentsAndStrings(sheet);
  const enclosing: string[] = [];
  const found: string[] = [];
  let start = 0;
  for (let at = 0; at < css.length; at += 1) {
    const char = css[at];
    if (char === "{") {
      const prelude = css.slice(start, at).trim();
      enclosing.push(prelude);
      const gated = enclosing.some(needsHover);
      if (!prelude.startsWith("@") && prelude.includes(":hover") && !gated) {
        found.push(prelude);
      }
      start = at + 1;
    } else if (char === "}") {
      enclosing.pop();
      start = at + 1;
    } else if (char === ";") {
      start = at + 1;
    }
  }
  return found;
}

test("a :hover outside (hover: hover) is found, minified or nested, and one inside it is not", () => {
  assert.deepEqual(hoverOutsideItsQuery("a:hover{color:red}"), ["a:hover"]);
  assert.deepEqual(hoverOutsideItsQuery("@media (hover:hover){a:hover{color:red}}"), []);
  assert.deepEqual(hoverOutsideItsQuery(".x {\n  @media (hover: hover) {\n    &:hover { color: red; }\n  }\n}"), []);
  assert.deepEqual(hoverOutsideItsQuery("@media (hover:hover){a{color:red}}b:hover{color:red}"), ["b:hover"]);
  assert.deepEqual(hoverOutsideItsQuery("@media (hover:hover){.x{&:hover{color:red}}}"), [], "a query two rules out");
  assert.deepEqual(
    hoverOutsideItsQuery("a{color:red;&:hover{color:blue}}"),
    ["&:hover"],
    "a prelude after a declaration",
  );
  assert.deepEqual(hoverOutsideItsQuery("@supports selector(:hover){a{color:red}}"), [], "an at-rule's condition");
});

test("a query a touch screen may match holds no :hover, and a brace in a string or a comment opens and closes nothing", () => {
  for (const query of [
    "not (hover: hover)",
    "not all and (hover:hover)",
    "(hover: hover), (pointer: coarse)",
    "(hover: hover) or (pointer: coarse)",
  ]) {
    assert.deepEqual(hoverOutsideItsQuery(`@media ${query}{a:hover{color:red}}`), ["a:hover"], query);
  }
  for (const query of ["(hover: hover) and (width >= 834px)", "screen and (hover:hover)", "( hover : hover )"]) {
    assert.deepEqual(hoverOutsideItsQuery(`@media ${query}{a:hover{color:red}}`), [], query);
  }
  for (const inside of [`a::before{content:"{"}`, `a::before{content:'\\'{'}`, "/* { */a{color:red}"]) {
    assert.deepEqual(hoverOutsideItsQuery(`@media (hover:hover){${inside}}b:hover{color:red}`), ["b:hover"], inside);
  }
  assert.deepEqual(hoverOutsideItsQuery(`@media (hover:hover){a::before{content:"}"}b:hover{color:red}}`), []);
});

test("every :hover a set or the Zola theme ships sits inside (hover: hover) (rule 5)", () => {
  for (const path of shippedSheets) {
    assert.deepEqual(hoverOutsideItsQuery(read(path)), [], path);
  }
});

// What a sheet gives a page past the layers a utility wins over: a rule in no cascade layer, and a declaration marked
// !important, each as its selector, at-rule or declaration is written. Tailwind puts an @utility in its utilities layer.
function pastTheLayers(sheet: string): string[] {
  const css = withoutCommentsAndStrings(sheet);
  const found = [...css.matchAll(/[^{};]*!\s*important/gi)].map(([declaration]) => declaration.trim());
  let depth = 0;
  let start = 0;
  for (const { 0: mark, index } of css.matchAll(/[{};]/g)) {
    const prelude = css.slice(start, index).trim();
    if (depth === 0 && prelude !== "" && !/^@(layer|utility|import)\b/.test(prelude)) {
      found.push(prelude);
    }
    if (mark === "{") {
      depth += 1;
    } else if (mark === "}") {
      depth -= 1;
    }
    start = index + 1;
  }
  return found;
}

test("a rule in no layer and an !important are found, in a query or a layer, and a rule in a layer is not", () => {
  assert.deepEqual(pastTheLayers(".x { color: red; }"), [".x"]);
  assert.deepEqual(pastTheLayers("@layer components{.x{color:red}}@media print{.x{color:red}}"), ["@media print"]);
  assert.deepEqual(pastTheLayers("@layer components { .x { color: red !important; } }"), ["color: red !important"]);
  assert.deepEqual(pastTheLayers("@layer components{.x{&:hover{color:red! IMPORTANT}}}"), ["color:red! IMPORTANT"]);
  assert.deepEqual(pastTheLayers('@layer components{.x{content:"!important}"}/* !important } */.y{color:red}}'), []);
  assert.deepEqual(pastTheLayers('@import "./x.css";@utility cui-x{color:red}'), []);
});

test("nothing of a part, or of the Zola theme's own sheets, is unlayered or !important (rule 1)", () => {
  for (const path of [...partStylesheets(), ...themeStylesheets()]) {
    assert.deepEqual(pastTheLayers(read(path)), [], path);
  }
});

test("no part's stylesheet, nor one of the Zola theme's, opens with a comment", () => {
  for (const path of [...partStylesheets(), ...themeStylesheets()]) {
    assert.ok(!read(path).trimStart().startsWith("/*"), `${path} opens with a comment`);
  }
});

// each query of a width in other words than one of `allowed` whole, a container's, in inline-size too, and a variant of
// Tailwind's (@variant md) among them: one form alone, so that no step is written past the reader of its number
function otherWidthQueries(sheet: string, allowed: readonly string[]): string[] {
  const forms = new Set(allowed.map((query) => `@media (${query})`));
  return [
    ...withoutCommentsAndStrings(sheet).matchAll(
      /@(?:media|container)[^{};]*(?:width|inline-size)[^{};]*|@(?:custom-)?variant[^{};]*/gi,
    ),
  ]
    .map(([at]) => at.trim())
    .filter((at) => !forms.has(at));
}

test("a query of a width in another form than the ones allowed is found, joined to another, on its other side or min-width", () => {
  const other = [
    "@media (min-width: 735px)",
    "@media (735px <= width)",
    "@media screen and (width >= 735px)",
    "@media (hover: hover) and (width >= 735px)",
    "@media (width >= 700px)",
    "@media (width>=735px)",
    "@container (width >= 735px)",
    "@container (inline-size >= 700px)",
    "@variant md",
  ];
  const sheet = other.map((at) => `a{${at}{color:red}}`).join("");
  assert.deepEqual(
    otherWidthQueries(`@media (width >= 735px){a{width:1px}}/*@media (width > 1px)*/${sheet}`, ["width >= 735px"]),
    other,
  );
});

test("the type steps at the md breakpoint", () => {
  const md = /--breakpoint-md: (\d+px);/.exec(read("styles/theme.css"))?.[1];
  assert.ok(md !== undefined, "theme.css declares no --breakpoint-md");
  const type = read("styles/type.css");
  const step = `width >= ${md}`;
  assert.ok(type.includes(`@media (${step})`), `type.css has no step @media (${step})`);
  assert.deepEqual(otherWidthQueries(type, [step]), [], `type.css: write each as @media (${step}), theme.css's md`);
});

// decision 20
function consoleWidthQueries(): string[] {
  return consoleSteps.flatMap((step) => [
    `width <= ${String(step)}px`,
    `width > ${String(step)}px`,
    `width < ${String(step + 1)}px`,
    `width >= ${String(step + 1)}px`,
  ]);
}

test("a console part steps at the console's steps alone, each written as a side of one", () => {
  const allowed = consoleWidthQueries();
  for (const path of partStylesheets().filter((one) => one.startsWith("components/console/"))) {
    assert.deepEqual(
      otherWidthQueries(read(path), allowed),
      [],
      `${path}: no side of a console step: write @media ( ) with one of ${allowed.join(", ")} and nothing beside it (decision 20), or add the step to browser/harness/want.ts's consoleSteps with its record`,
    );
  }
});

function schemeQueries(sheet: string): string[] {
  return [...withoutCommentsAndStrings(sheet).matchAll(/@[^{};]*prefers-color-scheme[^{};]*/gi)].map(([at]) =>
    at.trim(),
  );
}

// the look tables draw the console's dark by the root's color-scheme, which no such query follows (browser/harness/document.ts);
// theme.css's dark variant has one, for a site's own utilities (browser/page/)
test("no rule of the console's sheet is under the system's scheme, where no dark look case would draw it", () => {
  assert.deepEqual(
    schemeQueries("a{}@media screen and (Prefers-Color-Scheme:dark){a{color:red}}/* prefers-color-scheme */"),
    ["@media screen and (Prefers-Color-Scheme:dark)"],
  );
  assert.deepEqual(
    schemeQueries(read("dist/console.css")),
    [],
    "dist/console.css: no dark look case draws a rule under this query: take it out of the sheet it is built from (styles/, components/console/), or the dark: utility out of the example that has it, and write the value as light-dark(<light>, <dark>), or read a --cui-c-console-* slot (styles/tokens.css), which is one",
  );
});

// the element with the class `name`, in any state and wherever it stands: nothing inside it, and no pseudo-element
function isBlock(selector: string, name: string): boolean {
  const last = cutOutsideBrackets(selector, /[\s>+~]/).at(-1) ?? "";
  const element = /^:where\((.*)\)$/.exec(last)?.[1] ?? last;
  return !element.includes("::") && (element.startsWith("&") || classesOf(element)[0] === name);
}

// auto, or a length that says itself it is not zero: a zero has many spellings (0px, calc(0px), unset, a var()'s fallback)
const isSpace = (value: string | undefined): boolean =>
  value === "auto" || (/^[+-]?[\d.]+(px|rem|em|%)$/.test(value ?? "") && Number.parseFloat(value ?? "") !== 0);

// whether a declaration may put zero above or below the block; an @apply is read whole, as a variant's ":" is no
// property's end
function resetsMargin(declaration: string): boolean {
  if (declaration.startsWith("@apply")) {
    return /[\s:]-?m(?:[ytb]|bs|be)?-/.test(declaration);
  }
  const [property = "", ...rest] = declaration.split(":");
  const value = rest.join(":").trim();
  const [first, second, third] = cutOutsideBrackets(value.replace(/!\s*important$/i, ""), /\s/);
  switch (property.trim().toLowerCase()) {
    case "all":
      return true;
    case "margin":
      return !isSpace(first) || !isSpace(third ?? first);
    case "margin-block":
      return !isSpace(first) || !isSpace(second ?? first);
    case "margin-top":
    case "margin-bottom":
    case "margin-block-start":
    case "margin-block-end":
      return !isSpace(first);
    default:
      return false;
  }
}

function marginResets(sheet: string, name: string): string[] {
  const enclosing: string[] = [];
  const found: string[] = [];
  let text = "";
  for (const char of withoutCommentsAndStrings(sheet)) {
    if (char === "{") {
      enclosing.push(text.trim());
    } else if (char === "}" || char === ";") {
      const rules = enclosing.filter((prelude) => !prelude.startsWith("@"));
      const own =
        rules.length > 0 && rules.every((list) => selectorsWithIsExpanded(list).some((one) => isBlock(one, name)));
      if (own && resetsMargin(text.trim())) {
        found.push(text.trim().replaceAll(/\s+/g, " "));
      }
      if (char === "}") {
        enclosing.pop();
      }
    } else {
      text += char;
      continue;
    }
    text = "";
  }
  return found;
}

test("a margin of zero above or below a part's own block is found in any property and unit, and one inside the part is not", () => {
  const resets = [
    "margin: 0",
    "margin: 0px",
    "margin: 0 auto",
    "margin: 8px 0 0",
    "margin: unset",
    "margin-block: 0",
    "margin-block: 8px 0",
    "margin-block-start: 0.0rem",
    "margin-top: 0 !important",
    "margin-bottom: 0",
    "margin-top: calc(0px)",
    "margin: var(--space, 0)",
    "all: unset",
    "@apply my-0",
    "@apply md:my-0",
    "@apply hover:underline my-0",
    "@apply mbs-0",
  ];
  for (const reset of resets) {
    assert.deepEqual(marginResets(`@layer components{.cui-a{color:red;${reset};}}`, "cui-a"), [reset]);
    assert.deepEqual(marginResets(`.cui-b, .cui-a{&:hover{@media (width > 1px){${reset}}}}`, "cui-a"), [reset]);
    assert.deepEqual(marginResets(`.cui-b .cui-a{:where(&){${reset}}}`, "cui-a"), [reset]);
    assert.deepEqual(marginResets(`.cui-a .cui-a-b,.cui-a::before{${reset}}`, "cui-a"), []);
    assert.deepEqual(
      marginResets(`.cui-a{> p{${reset}}& p{${reset}}}.cui-a-b{${reset}}/*.cui-a{${reset}}*/`, "cui-a"),
      [],
    );
  }
  for (const kept of [
    "margin: auto",
    "margin: 8px 0",
    "margin-inline: 0",
    "margin-left: 0",
    "margin-top: 0.5rem",
    "@apply md:flex hover:mx-0",
  ]) {
    assert.deepEqual(marginResets(`.cui-a{${kept}}`, "cui-a"), []);
  }
});

// the class of the part's own block: cui- and the part's name, before which a part of the Zola theme that stands in one
// of the kit's names that one too (cui-global-footer-directory)
function blockOf(path: string): string {
  const part = basename(path, ".css");
  if (path.startsWith("components/")) {
    return `cui-${part}`;
  }
  const block = classesOf(read(path)).find((name) => name === `cui-${part}` || name.endsWith(`-${part}`));
  assert.ok(block !== undefined, `${path} draws no class cui-${part}, nor one that ends in -${part}, for its block`);
  return block;
}

test("no part, of a set or of the Zola theme, resets its own block's margin, which a container's spacing sets", () => {
  assert.equal(blockOf("zola/css/directory.css"), "cui-global-footer-directory");
  assert.equal(blockOf("zola/css/list.css"), "cui-list");
  const theme = readThemeParts().map((part) => `zola/css/${part}.css`);
  for (const path of [...partStylesheets(), ...theme]) {
    const name = blockOf(path);
    assert.deepEqual(
      marginResets(read(path), name),
      [],
      `${path}: .${name}'s margin above and below is its container's to set: take it out, or write a length in px, rem, em or % that is not zero, or auto, as no other value says itself that it is not zero`,
    );
  }
});

interface OffLook {
  readonly classes: readonly string[];
  // each attribute the rule asks for, as [name, value]
  readonly attributes: readonly (readonly [string, string])[];
}

// The looks a sheet gives an element that is off, by its data-* values: a rule that names one beside :disabled or an ARIA
// state, or that gives one a --cui-<part>-…-disabled, which the part's own disabled rule reads
function offLooks(sheet: string): { readonly rule: string; readonly look: OffLook }[] {
  // an attribute's value is a string too, and is kept without its quotes
  const css = withoutCommentsAndStrings(sheet.replaceAll(/=(["'])([\w-]+)\1\]/g, "=$2]"));
  return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap(([, list = "", declarations = ""]) =>
    selectorsWithIsExpanded(list).flatMap((rule) => {
      const setsOff = /(?:^|;)\s*--cui-[\w-]+-disabled\s*:/.test(declarations);
      const isOff = rule.includes(":disabled") || rule.includes("[aria-");
      if (!rule.includes("[data-") || !(setsOff || isOff)) {
        return [];
      }
      const parsed = /^((?:\.cui-[\w-]+)+)((?:\[[\w-]+=[\w-]+\]|:disabled)+)$/.exec(rule);
      if (parsed === null) {
        throw new Error(`${rule}: a form of an off element's rule that offLooks does not read: read it there`);
      }
      const [, classes = "", states = ""] = parsed;
      const attributes = [...states.matchAll(/\[([\w-]+)=([\w-]+)\]/g)].map(
        ([, name = "", value = ""]) => [name, value] as const,
      );
      return [{ rule, look: { classes: classes.split(".").filter((name) => name !== ""), attributes } }];
    }),
  );
}

// whether the element of the tag is off, by HTML's disabled or an ARIA state the rule asks for, and has the look
function hasLook(tag: string, { classes, attributes }: OffLook): boolean {
  const words = (/\sclass="([^"]*)"/.exec(tag)?.[1] ?? "").split(" ");
  const asks = attributes.some(([name]) => name.startsWith("aria-"));
  return (
    (asks || /\sdisabled[\s>]/.test(tag) || tag.includes(' aria-disabled="true"')) &&
    classes.every((name) => words.includes(name)) &&
    attributes.every(([name, value]) => tag.includes(` ${name}="${value}"`))
  );
}

// The rules of the sheet whose look no element of the markup has by itself: one that has another rule's look too, for an
// attribute that this rule does not ask for, may be drawn by that one in this one's place
function undrawnOff(sheet: string, markup: string): string[] {
  const looks = offLooks(sheet);
  const drawn = [...markup.matchAll(/<[a-z][^>]*>/g)].map(([tag]) => looks.filter(({ look }) => hasLook(tag, look)));
  const asksForAll = (one: OffLook, other: OffLook): boolean =>
    other.attributes.every(([name, value]) => one.attributes.some(([has, is]) => has === name && is === value));
  return looks
    .filter((one) => !drawn.some((had) => had.includes(one) && had.every((other) => asksForAll(one.look, other.look))))
    .map(({ rule }) => rule);
}

test("a data-* value whose look is off by a rule of its own is found where no example is off with it", () => {
  const sheet = `.cui-a[data-color=error]{--cui-a-label-disabled:red}.cui-a[data-color=info]{--cui-a-label:red}@media (width > 1px){.cui-b[data-size=sm][aria-current=page]{color:red}}`;
  const both = [".cui-a[data-color=error]", ".cui-b[data-size=sm][aria-current=page]"];
  assert.deepEqual(undrawnOff(sheet, `<a class="cui-a" data-color="error"><b class="cui-b" data-size="sm">`), both);
  assert.deepEqual(undrawnOff(sheet, `<a class="cui-a"><i disabled class="cui-a">`), both);
  const drawn = `<a disabled class="x cui-a" data-color="error"><b aria-current="page" class="cui-b" data-size="sm">`;
  assert.deepEqual(undrawnOff(sheet, drawn), []);
  for (const form of [".cui-a[data-size=sm]:not(:disabled)", '.cui-a[data-size="a b"]:disabled']) {
    assert.throws(() => offLooks(`${form}{color:red}`), /that offLooks does not read/, form);
  }
});

test("an example that is off with two data-* values stands for the rule of both and not for the rule of one", () => {
  const off = (...asked: string[]): string => asked.map((one) => `.cui-a${one}{--cui-a-label-disabled:red}`).join("");
  const [red, filled] = ["[data-color=error]", "[data-variant=filled]"];
  const markup = (...attributes: string[]): string =>
    attributes.map((one) => `<a disabled class="cui-a" ${one}>`).join("");
  const [isRed, isFilled] = ['data-color="error"', 'data-variant="filled"'];
  const three = off(red, filled, filled + red);
  assert.deepEqual(undrawnOff(three, markup(`${isRed} ${isFilled}`)), [`.cui-a${red}`, `.cui-a${filled}`]);
  assert.deepEqual(undrawnOff(three, markup(isRed, isFilled)), [`.cui-a${filled}${red}`]);
  assert.deepEqual(undrawnOff(three, markup(isRed, isFilled, `${isRed} ${isFilled}`)), []);
  // with no rule of both, one of the two still draws over the other
  assert.deepEqual(undrawnOff(off(red, filled), markup(isRed, `${isRed} ${isFilled}`)), [`.cui-a${filled}`]);
  // a value that no such rule asks for changes nothing
  assert.deepEqual(undrawnOff(off(red), markup(`${isRed} data-size="sm"`)), []);
});

test("a comment, a brace in a string and a quoted value leave an off look read as it is", () => {
  const sheet = `/*! a{} */.cui-a[data-color="error"]:disabled{color:red}.cui-a::before{content:"}"}/* .cui-b[data-size=sm]:disabled{} */.cui-a[data-color='info']:disabled{color:red}`;
  assert.deepEqual(
    offLooks(sheet).map(({ look }) => look.attributes),
    [[["data-color", "error"]], [["data-color", "info"]]],
  );
});

test("each data-* value that a rule draws otherwise off stands off in an example", () => {
  for (const set of sets) {
    const markup = readExamples()
      .filter((example) => example.set === set)
      .map((example) => example.markup)
      .join("");
    assert.deepEqual(
      undrawnOff(read(`dist/${set}.css`), markup),
      [],
      `dist/${set}.css draws these otherwise where they are off, and no example is, with the data-* values of the rule and none that another of these rules asks for: add one to Sources/examples, and its look case`,
    );
  }
});

test("pill-button's child fallback adds no specificity (rule 4)", () => {
  assert.ok(
    read("components/site/pill-button/pill-button.css").includes(":where(.cui-pill-button) > :where(*)"),
    "components/site/pill-button/pill-button.css: .cui-pill-button's child fallback must sit behind :where(.cui-pill-button) > :where(*) (rule 4)",
  );
});

function firstOuterGroup(text: string, opening: string): { before: string; inside: string; after: string } | undefined {
  let depth = 0;
  let start: number | undefined;
  for (let at = 0; at < text.length; at += 1) {
    if (depth === 0 && start === undefined && text.startsWith(opening, at)) {
      start = at;
      at += opening.length - 1;
    }
    const char = text[at] ?? "";
    if ("([".includes(char)) {
      depth += 1;
    } else if (")]".includes(char)) {
      depth -= 1;
      if (depth === 0 && start !== undefined) {
        return {
          before: text.slice(0, start),
          inside: text.slice(start + opening.length, at),
          after: text.slice(at + 1),
        };
      }
    }
  }
  return undefined;
}

function withoutGroups(text: string, opening: string, left: string): string {
  const found = firstOuterGroup(text, opening);
  return found === undefined ? text : found.before + left + withoutGroups(found.after, opening, left);
}

function cutOutsideBrackets(text: string, separator: RegExp): string[] {
  const pieces: string[] = [];
  let depth = 0;
  let piece = "";
  for (const char of text) {
    if ("([".includes(char)) {
      depth += 1;
    } else if (")]".includes(char)) {
      depth -= 1;
    }
    if (depth === 0 && separator.test(char)) {
      pieces.push(piece);
      piece = "";
    } else {
      piece += char;
    }
  }
  return [...pieces, piece].map((one) => one.trim()).filter((one) => one !== "");
}

function selectorsWithIsExpanded(list: string): string[] {
  return cutOutsideBrackets(list, /,/).flatMap((selector) => {
    const either = firstOuterGroup(selector, ":is(");
    return either === undefined
      ? [selector]
      : selectorsWithIsExpanded(either.inside).flatMap((one) =>
          selectorsWithIsExpanded(either.before + one + either.after),
        );
  });
}

function partOf(name: string): string {
  const parts = [
    ...readParts().map((part) => ({ name: part.name, sheet: `${part.dir}/${part.name}.css` })),
    ...readThemeParts().map((part) => ({ name: part, sheet: `zola/css/${part}.css` })),
  ];
  const [named] = parts
    .filter((part) => name === `cui-${part.name}` || name.startsWith(`cui-${part.name}-`))
    .toSorted((a, b) => b.name.length - a.name.length);
  const drawn = named ?? parts.find((part) => read(part.sheet).includes(`.${name} {`));
  return drawn?.name ?? name;
}

const classesOf = (selector: string): string[] =>
  [...selector.matchAll(/\.(cui-[\w-]+)/g)].map(([, name = ""]) => name);

function withoutWhereOrAttributes(compound: string): string {
  const bare = withoutGroups(withoutGroups(compound, ":where(", ""), "[", "[]");
  const inner = firstOuterGroup(bare, "(");
  return inner === undefined
    ? bare
    : `${inner.before}(${withoutWhereOrAttributes(inner.inside)})${withoutWhereOrAttributes(inner.after)}`;
}

// rule 4: past a selector's first element, what weighs outside :where() is a class of the same part, with its state and
// its attributes. Another part's class, a class of no part and an id are found, beside that class and in its :not(),
// :has() or :is() too, where an element's name alone is let through. A pseudo-element can stand in no :where(), and *
// weighs nothing
function insideWithWeight(css: string, of: (name: string) => string): string[] {
  const preludes = [...withoutCommentsAndStrings(css).matchAll(/[^{};]+(?=\{)/g)].map((match) => match[0].trim());
  return preludes.filter(
    (prelude) =>
      !prelude.startsWith("@") &&
      selectorsWithIsExpanded(prelude).some((selector) => {
        const [first] = classesOf(selector);
        if (first === undefined) {
          return false;
        }
        const isOfThePart = ([, mark, name = ""]: RegExpExecArray): boolean =>
          mark === "." && name.startsWith("cui-") && of(name) === of(first);
        return cutOutsideBrackets(selector, /[\s>+~]/)
          .slice(1)
          .map(withoutWhereOrAttributes)
          .some(
            (weighs) =>
              !/^\**(::.*|:before|:after)?$/.test(weighs) &&
              !(
                weighs.startsWith(".cui-") &&
                [...weighs.matchAll(/([.#])((?:\\.|[\w-]|\P{ASCII})+)/gu)].every(isOfThePart)
              ),
          );
      }),
  );
}

test("an element inside a part matched outside :where() is found, and an id or another class beside the part's own, which is not, nor its state or a pseudo-element", () => {
  // .cui-a and .cui-a-b are of the part a, .cui-b and .cui-b-c of b
  const of = (name: string): string => name.split("-")[1] ?? "";
  for (const found of [
    ".cui-a>svg",
    ".cui-a svg",
    ".cui-a :where(th,td):first-child",
    ":where(.cui-a) :where(.cui-a-b):focus-visible",
    ".cui-a [data-b]",
    ".cui-a>:not(.cui-a-b)",
    ".cui-b,.cui-a>svg",
    ":is(.cui-a>svg,.cui-b>svg)",
    ":is(.cui-a,.cui-b) svg",
    ".cui-a :is(:is(svg),:where(td))",
    ".cui-a .cui-b",
    ".cui-a>.cui-b-c:hover",
    ":where(.cui-a) .cui-b",
    ":is(.cui-a>.cui-b .cui-b-c,.cui-a)",
    ".cui-a .cui-a-b.cui-b",
    ".cui-a .cui-a-b.other",
    ".cui-a .cui-a-b.x-a",
    ".cui-a .cui-a-b.\\[x\\]",
    ".cui-a .cui-a-b.é",
    ".cui-a .cui-a-b#id",
    ".cui-a .cui-a-b:not(.cui-b)",
    ".cui-a .cui-a-b:has(.cui-b)",
    ".cui-a .cui-a-b:is(.cui-b,.cui-a-c)",
    ".cui-a .cui-a-b:not(.other)",
    ".cui-a .cui-a-b:has(>#id)",
    ".cui-a .cui-a-b:is(#id)",
    ".cui-a .cui-a-b:not(:hover):not(:where(.cui-b),:has(.cui-b))",
  ]) {
    assert.deepEqual(insideWithWeight(`@layer components{${found}{color:red}}`, of), [found]);
  }
  for (const passed of [
    ".cui-a>:where(svg)",
    ".cui-a :where(:is(th,td):first-child)",
    ".cui-a>*",
    ".cui-a+.cui-a::before",
    ".cui-a .cui-a-b:hover",
    ".cui-a .cui-a-b:focus-visible",
    ".cui-a .cui-a-b:not(:hover)",
    ".cui-a .cui-a-b.cui-a-c:not(.cui-a-d):has(>.cui-a-e)",
    ".cui-a .cui-a-b[data-c='.cui-b #id']:not([href=x.y])",
    ".cui-a .cui-a-b:not(svg):has(>svg)",
    ".cui-a .cui-a-b:where(.cui-b,.other,#id)",
    ".cui-a .cui-a-b:not(:where(.cui-b,.other,#id))",
    ".cui-a :where(td)::before",
    ".cui-a :where(td):before",
    ".cui-a[data-b='c d']:hover",
    ".cui-a:has(>.cui-b svg)",
    ":where(.cui-a:not(:popover-open)) .cui-a-b",
    ".cui-a>:where(.cui-b)",
    ":is(.cui-a,.cui-b):hover",
    ":is(.cui-a .cui-a-b,.cui-b>:where(svg))",
    "table td",
  ]) {
    assert.deepEqual(insideWithWeight(`${passed}{color:red}`, of), [], passed);
  }
});

test("a class is of the part whose name it begins with, the longest of them, or of the one whose stylesheet draws it", () => {
  assert.equal(partOf("cui-console-sidebar-menu-item"), "console-sidebar");
  assert.equal(partOf("cui-prose"), "prose");
  assert.equal(partOf("cui-console-tab"), "console-tabs");
  assert.equal(
    partOf("cui-global-footer-directory"),
    "global-footer",
    "the theme's directory stands in the kit's footer",
  );
  assert.equal(partOf("cui-list-row"), "list");
  assert.equal(partOf("cui-headline"), "cui-headline", "a type's class is of no part");
});

test("each set and the Zola theme match what is inside a part, another part's class too, behind :where() (rule 4)", () => {
  for (const path of shippedSheets) {
    assert.deepEqual(insideWithWeight(read(path), partOf), [], path);
  }
});

const theme = "@theme inline{--text-color-secondary:var(--cui-set-text-secondary);--font-sans:var(--cui-font)}";
const binding = ":root{--cui-set-text-secondary:var(--cui-c-text-2)}";

function refusals(themeCSS: string, ...built: string[]): string[] {
  const sheets = built.map((css, i) => ({ name: ["site.css", "console.css"][i] ?? "", css }));
  return slotUtilities(themeColors(themeCSS), ...sheets).refusals;
}

test("a theme color a set binds to no slot is refused, a fallback no binding", () => {
  const unbound =
    "no --cui-c-* slot is bound to --cui-set-text-secondary, which theme.css's --text-color-secondary reads: bind one in site.css, or take the variable out of theme.css";
  assert.deepEqual(refusals(theme, ""), [unbound]);
  assert.deepEqual(refusals(theme, ":root{--cui-set-text-secondary:var(--mine)}"), [unbound]);
  assert.deepEqual(refusals(theme, ":root{--cui-set-text-secondary:var(--cui-c-text-2, red)}"), [unbound]);
  assert.deepEqual(refusals(theme, ".a{--not--cui-set-text-secondary:var(--cui-c-text-2)}"), [unbound]);
  assert.deepEqual(refusals(theme, binding), []);
  assert.deepEqual(refusals(theme, ":root{--cui-set-text-secondary :var(--cui-c-text-2)}"), []);
});

test("a theme color is read off an @theme rule naming a set's variable alone, and a rule inside @theme is refused", () => {
  for (const themeCSS of [
    ":root{--color-a:var(--cui-set-a)}",
    "@theme inline{--color-b:var(--mine)}",
    "@theme inline{--color-:var(--cui-set-c)}",
  ]) {
    assert.deepEqual(themeColors(themeCSS), [], themeCSS);
  }
  assert.deepEqual(
    themeColors(theme).map((color) => color.utility),
    ["text-secondary"],
  );
  assert.throws(
    () => themeColors("@theme inline{--animate-x:x 1s;@keyframes x{to{opacity:0}}--color-link:var(--cui-set-link)}"),
    /an @theme rule holds a rule of its own \(@keyframes x\)/,
  );
});

test("a theme color is read through spaces and comments, a commented declaration none, an unclosed @theme to its end", () => {
  const utilities = (themeCSS: string): string[] => themeColors(themeCSS).map((color) => color.utility);
  assert.deepEqual(
    utilities(
      "@theme inline{ --text-color-a : var(--cui-set-a) ; /* --text-color-z:var(--cui-set-z) */ --text-color-b:var(--cui-set-b) /* b */}",
    ),
    ["text-a", "text-b"],
  );
  assert.deepEqual(utilities("@theme inline{--text-color-a:var(--cui-set-a)"), ["text-a"]);
  for (const value of ["x var(--cui-set-a)", "var(--cui-set-a) x", "calc(var(--cui-set-a))"]) {
    assert.deepEqual(utilities(`@theme inline{--text-color-a:${value}}`), [], value);
  }
  assert.throws(
    () => themeColors("@theme inline{--animate-x:x 1s; @keyframes x {to{opacity:0}}}"),
    /an @theme rule holds a rule of its own \(@keyframes x\):/,
  );
});

test("a set's binding is read through the spaces around its value", () => {
  const { utilities, refusals: refused } = slotUtilities(
    themeColors("@theme inline{--text-color-a:var(--cui-set-a);--text-color-b:var(--cui-set-b)}"),
    { name: "site.css", css: ":root{--cui-set-a: var(--cui-c-x) ;--cui-set-b:var(--cui-c-y)}" },
  );
  assert.deepEqual(refused, []);
  assert.deepEqual(
    utilities,
    new Map([
      ["text-(--cui-c-x)", "text-a"],
      ["text-(--cui-c-y)", "text-b"],
    ]),
  );
});

test("two utilities for one prefix and slot are refused, in a set or between the two, and a set's variable bound to two slots", () => {
  const two = "@theme inline{--text-color-a:var(--cui-set-a);--color-b:var(--cui-set-b)}";
  const twice = "text-(--cui-c-x) has two utilities, text-a and text-b: give the two variables different slots";
  assert.deepEqual(refusals(two, ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-x)}"), [
    `site.css: ${twice}`,
  ]);
  assert.deepEqual(
    refusals(
      two,
      ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-y)}",
      ":root{--cui-set-a:var(--cui-c-z);--cui-set-b:var(--cui-c-x)}",
    ),
    [`site.css and console.css: ${twice}`],
  );
  assert.deepEqual(
    refusals(
      two,
      ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-y)}",
      ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-z)}",
    ),
    [],
  );
  assert.deepEqual(
    refusals(two, ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-y)}.cui-dark{--cui-set-a:var(--cui-c-x)}"),
    [],
  );
  assert.deepEqual(
    refusals(two, ":root{--cui-set-a:var(--cui-c-x);--cui-set-b:var(--cui-c-y)}.cui-dark{--cui-set-a:var(--cui-c-z)}"),
    [
      "site.css: --cui-set-a is bound to two slots, --cui-c-x and --cui-c-z: give one of them the value of both places and leave --cui-set-a bound to it alone",
    ],
  );
});

test("a set's variable bound to a slot and to anything else is refused, whichever comes first", () => {
  const and = (value: string): string[] => [
    `site.css: --cui-set-text-secondary is bound to --cui-c-text-2 and to ${value}, which is no --cui-c-* slot: give the slot that value and leave --cui-set-text-secondary bound to it alone`,
  ];
  assert.deepEqual(refusals(theme, `${binding}.cui-dark{--cui-set-text-secondary:red}`), and("red"));
  assert.deepEqual(refusals(theme, `.a{--cui-set-text-secondary:var(--mine)}${binding}`), and("var(--mine)"));
  assert.deepEqual(refusals(theme, `${binding}/*;--cui-set-text-secondary:red*/`), []);
});

const builtSheets = (): { name: string; css: string }[] =>
  sets.map((set) => ({ name: `${set}.css`, css: read(`dist/${set}.css`) }));

test("each set binds every theme color theme.css reads to one slot, and no slot has two utilities, in a set or both", () => {
  const colors = themeColors(read("styles/theme.css"));
  assert.ok(colors.length > 0, "theme.css names no color utility reading a --cui-set-* variable");
  const both = slotUtilities(colors, ...builtSheets());
  assert.deepEqual(both.refusals, []);
  assert.equal(both.utilities.get("text-(--cui-c-text)"), "text-body");
  assert.equal(both.utilities.get("border-(--cui-c-console-field-border)"), "border-border");
  assert.equal(both.utilities.get("bg-(--cui-c-console-card)"), "bg-alt");
});

test("CiderLint's table of each slot's utility is the one the built sheets give", () => {
  const { utilities } = slotUtilities(themeColors(read("styles/theme.css")), ...builtSheets());
  assert.equal(
    read(slotTablePath),
    slotTableSwift(utilities),
    `${slotTablePath} is not the sets' table: npm run dist writes it`,
  );
});

test("the kit's names are each class a sheet draws and each cui- name a Kit.swift writes, an interpolated one as its prefix", () => {
  const names = kitNames(drawnNames(".cui-a,.cui-a-b:hover{color:var(--cui-c-text)}.cui-a{}", "site.css"), [
    { path: "a/Kit.swift", swift: 'static let a = "cui-x"' },
    { path: "b/Kit.swift", swift: 'static func b(_ p: String) -> String { "cui-y-\\(p)" }' },
  ]);
  assert.deepEqual(names, ["cui-a", "cui-a-b", "cui-x", "cui-y-"]);
  assert.match(kitNamesSwift(names), /^ {2}"cui-y-",$/m, "a prefix is a row of the table");
});

test("a cui- class or name of another spelling than the kit's is refused whole, with the one to write", () => {
  const rule =
    "a name of the kit's is lower-case letters, digits and hyphens and ends in a letter or a digit, as one that ends in - is a prefix to CiderLint";
  const drawn = (css: string) => (): string[] => drawnNames(css, "dist/site.css");
  for (const [name, written] of [
    ["cui-a_c", "cui-a-c"],
    ["cui-a-", "cui-a"],
    ["cui-aBar", "cui-a-bar"],
    [String.raw`cui-badge-\[2px\]`, "cui-badge-2px"],
    [String.raw`cui-w-1\/2`, "cui-w-1-2"],
    [String.raw`cui-w\31 0`, "cui-w0"],
    ["cui-é", "cui-<name>"],
    ["cui-", "cui-<name>"],
  ] as const) {
    assert.throws(drawn(`.cui-a.${name}:hover,.cui-b{color:red}`), {
      message: `dist/site.css draws .${name} (write .${written}): ${rule}; change it in the stylesheet that draws it and wherever else it is named`,
    });
  }
  assert.throws(drawn(".cui-a_c{}.cui-B{}"), /draws \.cui-a_c \(write \.cui-a-c\), \.cui-B \(write \.cui-b\): /);
  assert.deepEqual(
    drawn(String.raw`.group-\[\.cui-a_c\]\:x,.md\:cui-a_c{content:".cui-a_c"}/*.cui-a_c*/.cui-a>.cui-b{}`)(),
    ["cui-a", "cui-b"],
    "a dot behind a backslash, a string's and a comment's begin no class",
  );
  for (const [name, written] of [
    ["cui-x-", '"cui-x"'],
    ["cui-x_y", '"cui-x-y"'],
    ["cui-x cui-y", "each name in a string of its own"],
  ] as const) {
    assert.throws(() => kitNames([], [{ path: "a/Kit.swift", swift: `static let a = "${name}"` }]), {
      message: `a/Kit.swift writes "${name}" (write ${written}): ${rule}`,
    });
  }
  assert.throws(() => kitNames([], [{ path: "a/Kit.swift", swift: String.raw`"cui-a\nb" "cui-c\u{e9}d\"_e"` }]), {
    message: String.raw`a/Kit.swift writes "cui-a\nb" (write "cui-a-b"), "cui-c\u{e9}d\"_e" (write "cui-c-d-e"): ${rule}`,
  });
});

test("what a Kit.swift writes before an interpolation is refused where CiderLint would read it as no prefix", () => {
  for (const [prefix, written] of [
    ["cui-a_b-", "cui-a-b-"],
    ["cui-aBar-", "cui-a-bar-"],
    ["cui-a", "cui-a-"],
    [String.raw`cui-a\tb-`, "cui-a-b-"],
    ["cui-", "cui-<name>-"],
  ] as const) {
    const swift = String.raw`"cui-x" "cui-y-\(p)" "${prefix}\(p.map { "\($0)" })-b"`;
    assert.throws(() => kitNames([], [{ path: "a/Kit.swift", swift }]), {
      message: String.raw`a/Kit.swift writes "${prefix}\(…)" (write "${written}\(…)"): a name of the kit's is lower-case letters, digits and hyphens, and what stands before an interpolation ends in -, as CiderLint reads it as a prefix`,
    });
  }
});

test("CiderLint's table of the kit's names is the one the built sheets and Kit.swift give", () => {
  assert.equal(
    read(kitNamesPath),
    kitNamesSwift(
      kitNames(
        sets.flatMap((set) => drawnNames(read(`dist/${set}.css`), `dist/${set}.css`)),
        readKitSources(),
      ),
    ),
    `${kitNamesPath} is not the kit's names: npm run dist writes it`,
  );
});
