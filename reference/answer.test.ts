import assert from "node:assert/strict";
import { test } from "node:test";
import { answerOf, endsAtText, place, wrongAnswer } from "./answer.ts";

const mend = (reached: string): string => `write ${reached}`;
const asked = { url: "https://www.apple.com/tw/", mend };

test("an answer that is not ok, and a page at another host or path than the one asked for, are refused", () => {
  const cases: [Parameters<typeof wrongAnswer>[1], number | undefined, string, string | undefined][] = [
    [asked, 200, "https://www.apple.com/tw/", undefined],
    [asked, 200, "https://www.apple.com/tw/?a=1#b", undefined],
    [asked, 503, "https://www.apple.com/tw/", "tw: https://www.apple.com/tw/ answered 503: nothing is read or written"],
    [asked, 404, "https://www.apple.com/", "tw: https://www.apple.com/tw/ answered 404: nothing is read or written"],
    [
      asked,
      200,
      "https://www.apple.com/",
      "tw: https://www.apple.com/tw/ was sent to https://www.apple.com/: nothing is read or written: write https://www.apple.com/",
    ],
    [
      asked,
      200,
      "https://apple.com/tw/",
      "tw: https://www.apple.com/tw/ was sent to https://apple.com/tw/: nothing is read or written: write https://apple.com/tw/",
    ],
    [{ ...asked, endsAt: /^https:\/\/www\.apple\.com\/$/ }, 200, "https://www.apple.com/?a=1", undefined],
    [
      { ...asked, endsAt: /^https:\/\/www\.apple\.com\/$/ },
      200,
      "https://www.apple.com/tw/",
      "tw: https://www.apple.com/tw/ was sent to https://www.apple.com/tw/: nothing is read or written: write https://www.apple.com/tw/",
    ],
    [{ url: "data:text/html,<p>", mend }, undefined, "data:text/html,<p>", undefined],
  ];
  for (const [page, status, url, want] of cases) {
    assert.equal(wrongAnswer("tw", page, { status, url }), want, `${String(status)} ${url}`);
  }
});

test("an address is said without its query, its fragment and what signs in to it, and one of no host as it is written", () => {
  for (const [address, want] of [
    ["https://a.example", "https://a.example/"],
    ["https://a.example:8443/b/?c=1#d", "https://a.example:8443/b/"],
    ["https://user:word@a.example/b", "https://a.example/b"],
    ["about:blank", "about:blank"],
    ["about:blank?a#b", "about:blank"],
    ["data:text/html,<p>", "data:text/html,<p>"],
  ] as const) {
    assert.equal(place(address), want);
  }
});

test("the end of an address, as a spec writes it, is that address alone", () => {
  assert.equal(endsAtText("https://a.example/b"), String.raw`endsAt: /^https:\/\/a\.example\/b$/`);
});

test("a refusal prints an address as its probe may show it", () => {
  const shown = (address: string): string => address.replace(/\d+/, "<app>");
  assert.equal(
    wrongAnswer("apps", { url: "https://a.example/1", mend, shown }, { status: 200, url: "https://b.example/2" }),
    "apps: https://a.example/<app> was sent to https://b.example/<app>: nothing is read or written: write https://b.example/<app>",
  );
});

test("what Safari's page answers of itself is a status and an address, or is refused", () => {
  assert.deepEqual(answerOf({ status: 200, url: "https://a.example/" }, "ios"), {
    status: 200,
    url: "https://a.example/",
  });
  assert.throws(() => answerOf(null, "ios"), { message: "ios: the page's answer is not an object" });
  assert.throws(() => answerOf({ url: "u" }, "ios"), { message: "ios: the answer's status is not a number" });
});
