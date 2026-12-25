import assert from "node:assert/strict";
import { test } from "node:test";
import { withoutComments, withoutCommentsAndStrings } from "./css.ts";

// what Tailwind writes for before:content-['a']: a quote in a selector stands behind a backslash and opens no string
const utility = String.raw`.before\:content-\[\'a\'\]:before`;

test("a comment between two escaped quotes is taken out, and an escape stays as it is written", () => {
  assert.equal(
    withoutComments(`${utility}{content:"a"}/* it's */.x{color:red}${utility}{}`),
    `${utility}{content:"a"}.x{color:red}${utility}{}`,
  );
  assert.equal(withoutComments(String.raw`.a\"{}/*"*/.b\"{}`), String.raw`.a\"{}.b\"{}`);
  assert.equal(withoutComments(String.raw`.a\/*{}/*b*/`), String.raw`.a\/*{}`, "an escaped slash opens no comment");
  assert.equal(withoutComments(String.raw`.a\\/*b*/{}`), String.raw`.a\\{}`, "an escaped backslash escapes nothing");
});

test("a rule between two escaped quotes is seen, and a string's own escapes are the string's", () => {
  assert.equal(
    withoutCommentsAndStrings(`${utility}{content:'{'}.x:hover{color:red}/* } */${utility}{content:"a\\"}"}`),
    `${utility}{content:""}.x:hover{color:red}${utility}{content:""}`,
  );
});
