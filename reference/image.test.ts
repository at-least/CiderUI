import assert from "node:assert/strict";
import { test } from "node:test";
import { image } from "../scripts/pw.ts";
import { imageRefusal } from "./image.ts";

test("what is read in Playwright's image is refused outside it, with the command that reads it there", () => {
  const command = "node reference/apple.com/probe.ts home";
  const mounted = '-v "$PWD:/src/ciderui" -w /src/ciderui';
  const refusal =
    "home is read in Playwright's image, whose browsers and fonts the records are of, and this is outside it: ";
  assert.equal(imageRefusal("home", command, true), undefined);
  assert.equal(imageRefusal("home", command, true, true), undefined);
  assert.equal(
    imageRefusal("home", command, false),
    `${refusal}docker run --rm --ipc=host ${mounted} ${image} ${command}`,
  );
  assert.equal(
    imageRefusal("home", command, false, true),
    `home is read in the image of reference/chrome.Dockerfile, which is Playwright's with Google Chrome, and this is outside it: docker build -t ciderui-chrome - <reference/chrome.Dockerfile && docker run --rm --ipc=host ${mounted} ciderui-chrome ${command}`,
  );
});
