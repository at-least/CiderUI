import assert from "node:assert/strict";
import { test } from "node:test";
import { readSweptExamples } from "./parts.ts";

// a host after "//", or after the "@" of a mail address or of a URL's user; an xmlns is a name and no address
const host = /(?:(?<!xmlns=(?:"|%22)https?:)\/\/|@)([a-z\d-]+(?:\.[a-z\d-]+)+)/gi;

// example.com and example.test are kept for examples, so neither is anyone's site (RFC 2606)
function hostsOfOthers(markup: string): string[] {
  return [...markup.matchAll(host)]
    .map(([, name = ""]) => name)
    .filter((name) => !/(?:^|\.)example\.(?:com|test)$/i.test(name));
}

test("each address an example writes is of example.com, example.test or the page's own", () => {
  const found = readSweptExamples().flatMap(({ sheet, part, id, markup }) =>
    hostsOfOthers(markup).map(
      (name) => `${sheet} ${part}/${id}: ${name}: write an address of example.com in its place`,
    ),
  );
  assert.deepEqual(found, []);
});

test("an address of another site is found wherever an example writes it", () => {
  for (const markup of [
    `<a href="https://acme.dev/docs">Docs</a>`,
    `<img src="//acme.dev/a.png" alt="">`,
    `<p>http://acme.dev</p>`,
    `<input value="https://key@acme.dev/1">`,
    `<dd>ops@acme.dev</dd>`,
    `<a href="https://notexample.com.acme.dev/">Docs</a>`,
  ]) {
    assert.equal(hostsOfOthers(markup).length, 1, markup);
  }
  assert.deepEqual(hostsOfOthers(`<svg xmlns="http://www.w3.org/2000/svg"></svg><a href="/docs">Docs</a>`), []);
  assert.deepEqual(hostsOfOthers(`<p>https://key@example.com/1, ops@mail.example.test</p>`), []);
});
