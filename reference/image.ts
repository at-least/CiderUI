import { existsSync } from "node:fs";
import { image } from "../scripts/pw.ts";

// where Playwright's image keeps its browsers, and no other machine does
const imageBrowsers = "/ms-playwright";
// where Google's package puts Chrome and Playwright looks for it: in chrome.Dockerfile's image, and not in Playwright's
const chromeProgram = "/opt/google/chrome/chrome";

export function inImage(chrome = false): boolean {
  return existsSync(imageBrowsers) && (!chrome || existsSync(chromeProgram));
}

// What is read in Playwright's image, refused outside it before a browser starts: another machine has another build of
// the browser, or draws system-ui and a form's controls in other fonts, of which a record would tell by its browser's
// line alone. Chrome is in an image of its own, made from that one.
export function imageRefusal(what: string, command: string, isInImage: boolean, chrome = false): string | undefined {
  if (isInImage) {
    return undefined;
  }
  const build = chrome ? "docker build -t ciderui-chrome - <reference/chrome.Dockerfile && " : "";
  const run = `docker run --rm --ipc=host -v "$PWD:/src/ciderui" -w /src/ciderui ${chrome ? "ciderui-chrome" : image} ${command}`;
  const where = chrome
    ? "the image of reference/chrome.Dockerfile, which is Playwright's with Google Chrome"
    : "Playwright's image, whose browsers and fonts the records are of";
  return `${what} is read in ${where}, and this is outside it: ${build}${run}`;
}
