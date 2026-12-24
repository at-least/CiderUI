import assert from "node:assert/strict";
import { test } from "node:test";
import { markupProblems } from "./markup.ts";

const classes = new Set(["cui-pill-button", "cui-skip", "cui-text-link", "cz-title"]);

test("a page of the kit's classes, one main and its references whole passes", () => {
  const page = `<a href="#main" class="cui-pill-button cui-skip">Skip</a><!-- <a class="cui-nope"> --><label for="q">Q <input id="q" aria-invalid="true"></label><main id="main"><p><a class="cui-text-link" href="/">Home</a></p></main>`;
  assert.deepEqual(markupProblems(page, classes), []);
});

test("each rule refuses its planted break, naming the element", () => {
  for (const [page, want] of [
    [
      `<a class="cui-bnt" href="/">x</a>`,
      `<a class="cui-bnt" href="/">: cui-bnt is no class of dist/site.css or zola/static/ciderui-zola.css`,
    ],
    [
      `<p class="cz-title cz-nope">x</p>`,
      `<p class="cz-title cz-nope">: cz-nope is no class of dist/site.css or zola/static/ciderui-zola.css`,
    ],
    [`<svg aria-hidden="ture"></svg>`, `<svg aria-hidden="ture">: aria-hidden="ture" is none of false, true`],
    [`<p aria-atomic="yes"></p>`, `<p aria-atomic="yes">: aria-atomic="yes" is none of false, true`],
    [
      `<input aria-autocomplete="on">`,
      `<input aria-autocomplete="on">: aria-autocomplete="on" is none of both, inline, list, none`,
    ],
    [`<li aria-grabbed="yes"></li>`, `<li aria-grabbed="yes">: aria-grabbed="yes" is none of false, true, undefined`],
    [`<div aria-multiline="1"></div>`, `<div aria-multiline="1">: aria-multiline="1" is none of false, true`],
    [
      `<ul aria-orientation="up"></ul>`,
      `<ul aria-orientation="up">: aria-orientation="up" is none of horizontal, undefined, vertical`,
    ],
    [`<div aria-busy="yes"></div>`, `<div aria-busy="yes">: aria-busy="yes" is none of false, true`],
    [`<dialog aria-modal=""></dialog>`, `<dialog aria-modal="">: aria-modal="" is none of false, true`],
    [`<p aria-live="on"></p>`, `<p aria-live="on">: aria-live="on" is none of assertive, off, polite`],
    [
      `<button aria-haspopup="popup">x</button>`,
      `<button aria-haspopup="popup">: aria-haspopup="popup" is none of dialog, false, grid, listbox, menu, tree, true`,
    ],
    [
      `<ul aria-multiselectable="1"></ul>`,
      `<ul aria-multiselectable="1">: aria-multiselectable="1" is none of false, true`,
    ],
    [
      `<input aria-readonly="readonly">`,
      `<input aria-readonly="readonly">: aria-readonly="readonly" is none of false, true`,
    ],
    [
      `<input aria-required="required">`,
      `<input aria-required="required">: aria-required="required" is none of false, true`,
    ],
    [`<p class="a" class="b">x</p>`, `<p class="a" class="b">: class is written twice`],
    [`<p id="">x</p>`, `<p id="">: id="" is no id: one token, not empty`],
    [`<p id="a b">x</p>`, `<p id="a b">: id="a b" is no id: one token, not empty`],
    [`<p id="a"></p><p id="a"></p>`, `id="a" is written 2 times`],
    [`<a href="#main">x</a>`, `<a href="#main">: names the id main, which the page lacks`],
    [`<label for="q">x</label>`, `<label for="q">: names the id q, which the page lacks`],
    [
      `<button aria-pressed="yes">x</button>`,
      `<button aria-pressed="yes">: aria-pressed="yes" is none of false, mixed, true`,
    ],
    [`<main></main><main></main>`, `2 <main> elements: a page has one`],
    [`<a href="/"><button>x</button></a>`, `<button>: a <button> inside a <a>`],
    [`<label><label>x</label></label>`, `<label>: a <label> inside a <label>`],
  ] as const) {
    assert.deepEqual(markupProblems(page, classes), [want], page);
  }
});

test("a > inside an attribute's value ends no tag, in double quotes or single", () => {
  assert.deepEqual(markupProblems(`<a title="a>b" class="cui-nope" href="/">x</a>`, classes), [
    `<a title="a>b" class="cui-nope" href="/">: cui-nope is no class of dist/site.css or zola/static/ciderui-zola.css`,
  ]);
  assert.deepEqual(markupProblems(`<a title='a>b' class="cui-nope" href="/">x</a>`, classes), [
    `<a title='a>b' class="cui-nope" href="/">: cui-nope is no class of dist/site.css or zola/static/ciderui-zola.css`,
  ]);
});

test("a stateful aria attribute of a value ARIA holds passes, each attribute's own", () => {
  const page = `<a href="/" aria-current="page" aria-disabled="false">a</a><button aria-expanded="true" aria-pressed="mixed">b</button><p role="checkbox" aria-checked="mixed" aria-selected="true" aria-invalid="grammar" aria-sort="none">c</p>`;
  assert.deepEqual(markupProblems(page, classes), []);
});

test("an attribute is read quoted either way, bare, or spaced around its =", () => {
  assert.deepEqual(markupProblems(`<p id = 'a'></p><p id=a></p><p title='x>y' id="b"></p>`, classes), [
    `id="a" is written 2 times`,
  ]);
});

test("each attribute naming an id is held to the page's ids, a bare # naming none", () => {
  const page = `<p id="a"></p><a href="#">top</a><button popovertarget="p1">x</button><button commandfor="c1">y</button><input form="f1"><p aria-describedby="a d1" aria-controls="c2" aria-labelledby="l1"></p>`;
  assert.deepEqual(markupProblems(page, classes), [
    `<button popovertarget="p1">: names the id p1, which the page lacks`,
    `<button commandfor="c1">: names the id c1, which the page lacks`,
    `<input form="f1">: names the id f1, which the page lacks`,
    `<p aria-describedby="a d1" aria-controls="c2" aria-labelledby="l1">: names the id d1, which the page lacks`,
    `<p aria-describedby="a d1" aria-controls="c2" aria-labelledby="l1">: names the id c2, which the page lacks`,
    `<p aria-describedby="a d1" aria-controls="c2" aria-labelledby="l1">: names the id l1, which the page lacks`,
  ]);
});

test("spaces around a list of ids name none, and a list of spaces alone is one id the page lacks", () => {
  const page = `<p id="a"></p><p id="b"></p><p aria-describedby=" a  b " aria-labelledby="\na" aria-controls="b "></p>`;
  assert.deepEqual(markupProblems(page, classes), []);
  assert.deepEqual(markupProblems(`<p aria-describedby="  "></p>`, classes), [
    `<p aria-describedby="  ">: names the id , which the page lacks`,
  ]);
});

test("every interactive element inside a link or a button is refused; a self-closed or a stray closing tag opens and closes nothing", () => {
  for (const inner of ["a", "button", "select", "textarea", "input", "label", "details", "iframe", "embed"]) {
    assert.deepEqual(markupProblems(`<button><${inner}></button>`, classes), [
      `<${inner}>: a <${inner}> inside a <button>`,
    ]);
  }
  for (const [name, attribute] of [
    ["audio", "controls"],
    ["video", "controls"],
    ["img", "usemap"],
  ] as const) {
    assert.deepEqual(markupProblems(`<a href="/"><${name} src="x" ${attribute}></a>`, classes), [
      `<${name} src="x" ${attribute}>: a <${name}> inside a <a>`,
    ]);
    assert.deepEqual(markupProblems(`<a href="/"><${name} src="x"></a>`, classes), []);
  }
  assert.deepEqual(markupProblems(`<a href="/"/><button>x</button>`, classes), []);
  assert.deepEqual(markupProblems(`<a href="/"></div><button>x</button></a>`, classes), [
    `<button>: a <button> inside a <a>`,
  ]);
});
