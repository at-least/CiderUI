// node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>: read in a Chrome the owner signed
// in to, as no headless browser can sign in. The pages hold the account's data, so the profile, its cookies and
// ids.json stay outside the repository.
//
//	--login              a Chrome window to sign in in; its cookies are kept until it is quit
//	--run <spec>         the spec's page read (pages.ts), printed in JSON on stdout, and its record written
//	<spec>               the script that reads the spec's page, to paste into its console by hand
//	--save <spec> <file> the record written from what that script handed back (a tokens spec downloads its file)
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { type BrowserContext, chromium, type Page } from "@playwright/test";
import { root } from "../../browser/harness/parts.ts";
import { macRefusal } from "../../scripts/mac.ts";
import { messageOf } from "../../scripts/programs.ts";
import {
  type Driven,
  type HeldScreen,
  lockedFor,
  macScreen,
  macScreenLocked,
  onScreen,
  stopSignals,
} from "../../scripts/safari.ts";
import { noCommand } from "../../scripts/words.ts";
import { wrongAnswer } from "../answer.ts";
import { type Ended, isObject, readsIn, tell } from "../records.ts";
import {
  askedOf,
  atSignIn,
  fillPath,
  idsOf,
  type Kept,
  loginEnd,
  maskAddresses,
  notCome,
  origin,
  pageCall,
  printed,
  privateJSON,
  recordsDir,
  save,
  signInAgain,
  stillSignedIn,
  waitLine,
} from "./asc.ts";
import { type Spec, specs } from "./pages.ts";

type Cookie = Parameters<BrowserContext["addCookies"]>[0][number];

const profile = join(homedir(), "Library", "Application Support", "ciderui-signed-in");
const cookiesFile = join(profile, "cookies.json");
const idsFile = join(profile, "ids.json");
// a desktop's window, where the sign-in page fits
const loginWidth = 1920;
const textSettlesMs = 3000;
const keepsEveryMs = 5000;
// what the page draws last, or a hand puts there
const probesWaitMs = 60_000;

// what a page sent on is given to say its new address, once a script of it has ended
const newAddressMs = 10_000;

const signedInChrome: Driven = {
  run: "asc",
  program: "Google Chrome",
  left: "the Google Chrome it opened may run on, and hold its profile from the next run: quit it, or look with pgrep -fl ciderui-signed-in",
};

export function specOf(name: string): Spec {
  const spec = Object.hasOwn(specs, name) ? specs[name] : undefined;
  if (spec === undefined) {
    throw new Error(`no spec ${name}: one of ${Object.keys(specs).join(", ")}`);
  }
  return spec;
}

function textOf(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

async function chrome(width: number): Promise<BrowserContext> {
  return chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless: false,
    viewport: { width, height: 907 },
    deviceScaleFactor: 2,
  });
}

// Apple's session cookies have no expiry and Chrome drops them on quit, so --login keeps them and each launch restores
// them
async function restoreCookies(context: BrowserContext, file: string): Promise<void> {
  const text = textOf(file);
  await context.addCookies(text === undefined ? [] : cookiesOf(text, file));
}

export function cookiesOf(text: string, file: string): Cookie[] {
  const cookies = privateJSON(text, file);
  if (!Array.isArray(cookies)) {
    throw new Error(`${file} is not a list of cookies`);
  }
  return cookies.map((entry) => cookieOf(entry, file));
}

// whole or not at all: a run ended as it writes leaves the file that was there
function keepCookies(cookies: readonly Cookie[], file: string): void {
  const next = `${file}.next`;
  writeFileSync(next, JSON.stringify(cookies), { mode: 0o600 });
  renameSync(next, file);
}

// Chrome hands back an unpartitioned cookie's partitionKey as null, which addCookies refuses
export function cookieOf(entry: unknown, file: string): Cookie {
  const field = (key: string): unknown => (isObject(entry) ? entry[key] : undefined);
  const name = field("name");
  const value = field("value");
  const domain = field("domain");
  const path = field("path");
  if (typeof name !== "string" || typeof value !== "string" || typeof domain !== "string" || typeof path !== "string") {
    throw new Error(`${file} holds a cookie with no name, value, domain or path`);
  }
  const expires = field("expires");
  const httpOnly = field("httpOnly");
  const secure = field("secure");
  const sameSite = field("sameSite");
  const partitionKey = field("partitionKey");
  return {
    name,
    value,
    domain,
    path,
    ...(typeof expires === "number" ? { expires } : {}),
    ...(typeof httpOnly === "boolean" ? { httpOnly } : {}),
    ...(typeof secure === "boolean" ? { secure } : {}),
    ...(sameSite === "Strict" || sameSite === "Lax" || sameSite === "None" ? { sameSite } : {}),
    ...(typeof partitionKey === "string" ? { partitionKey } : {}),
  };
}

// the sign-in a person makes in the window, its cookies kept in the file every few ms until Chrome is quit
export async function login(context: BrowserContext, file: string, everyMs: number): Promise<Ended> {
  const closed = new Promise<"closed">((resolve) => {
    context.once("close", () => {
      resolve("closed");
    });
  });
  try {
    await restoreCookies(context, file).catch((error: unknown) => {
      console.error(
        `asc: ${maskAddresses(messageOf(error))}: it is left out, and the sign-in begins with no cookie of it: signing in writes the file anew`,
      );
    });
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(origin);
    console.error(`asc: sign in to ${origin} in the window, then quit Chrome`);
    let last: Kept | undefined;
    // while the window is open: closing a macOS Chrome window leaves the process alive, closing nothing
    for (;;) {
      if ((await Promise.race([closed, setTimeout(everyMs, "open")])) === "closed") {
        return loginEnd(last, file, everyMs);
      }
      try {
        const cookies = await context.cookies();
        keepCookies(cookies, file);
        last = {
          cookies: cookies.length,
          domains: new Set(cookies.map(({ domain }) => domain)).size,
          at: new Date().toISOString(),
          signedIn: stillSignedIn(
            context.pages().map((one) => one.url()),
            last?.signedIn ?? false,
          ),
        };
      } catch (error) {
        console.error(`asc: the cookies were not kept: ${maskAddresses(messageOf(error))}`);
      }
    }
  } finally {
    await context.close();
  }
}

async function run(held: HeldScreen, name: string, spec: Spec): Promise<unknown> {
  // said before each step, so a run the page ends names where it was; the path as the spec has it, without the account's ids
  const say = (step: string): void => {
    console.error(`asc: ${name}: ${step}`);
  };
  const path = fillPath(spec.path, idsOf(textOf(idsFile), idsFile), idsFile);
  say("opening the signed-in Chrome");
  const context = await held.session(
    async () => chrome(spec.width),
    async (opened) => opened.close(),
  );
  try {
    await restoreCookies(context, cookiesFile).catch((error: unknown) => {
      throw new Error(`${messageOf(error)}: ${signInAgain}`, { cause: error });
    });
    return await readPage(context.pages()[0] ?? (await context.newPage()), name, spec, path, say);
  } finally {
    await context.close();
  }
}

// what the spec reads of the page at the path, or a refusal of a page that is another one: signed out, App Store Connect
// sends the page to the sign-in's after its load, as it is waited for or read, and the error of that is not the reason
export async function readPage(
  page: Page,
  name: string,
  spec: Spec,
  path: string,
  say: (step: string) => void,
): Promise<unknown> {
  const asked = askedOf(path);
  say(`loading ${origin}${spec.path}`);
  const answer = await page.goto(origin + path, { waitUntil: "load", timeout: 120_000 });
  const wrongAt = (url: string): string | undefined => wrongAnswer(name, asked, { status: answer?.status(), url });
  // the server's status, which no wait changes; where the page ends is asked below
  const unanswered = wrongAt(asked.url);
  if (unanswered !== undefined) {
    throw new Error(unanswered);
  }
  try {
    return await readShown(page, name, spec, say, () => {
      const wrong = wrongAt(page.url());
      if (wrong !== undefined) {
        throw new Error(wrong);
      }
    });
  } catch (error) {
    // the end of a script of a page sent on is heard before the page's new address, which is waited for: one that has it
    // already, or is closed, is not waited for, and one that stays where it was fails by its own error
    await page
      .waitForURL((url) => wrongAt(url.href) !== undefined, { waitUntil: "commit", timeout: newAddressMs })
      .catch(() => undefined);
    const wrong = wrongAt(page.url());
    throw wrong === undefined ? error : new Error(wrong, { cause: error });
  }
}

async function readShown(
  page: Page,
  name: string,
  spec: Spec,
  say: (step: string) => void,
  refuseWrong: () => void,
): Promise<unknown> {
  // App Store Connect renders its body by script about 2 s after load
  await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, { timeout: 60_000 });
  await page.waitForTimeout(textSettlesMs);
  if (atSignIn(page.url())) {
    refuseWrong();
  }
  // a part the page fetches after its text (the analytics page's crash list); one still missing fails the check
  if ("probes" in spec) {
    const shown = spec.probes.filter((probe) => probe.shadow === undefined && probe.unseen !== true);
    say(waitLine(name, spec, probesWaitMs));
    const come = page.waitForFunction(
      (selects) =>
        selects.every((select) => [...document.querySelectorAll(select)].some((el) => el.getClientRects().length > 0)),
      shown.map((probe) => probe.select),
      { timeout: probesWaitMs },
    );
    // no element of the spec comes there
    const signedOut = page.waitForURL((url) => atSignIn(url.href), { waitUntil: "commit", timeout: probesWaitMs });
    await Promise.race([come, signedOut]).catch((error: unknown) => {
      if (!(error instanceof Error && error.name === "TimeoutError")) {
        throw error;
      }
      say(notCome(name, spec, probesWaitMs));
    });
  }
  refuseWrong();
  say("reading the page");
  if ("tokens" in spec) {
    const [download] = await Promise.all([page.waitForEvent("download"), page.evaluate(pageCall(name, spec))]);
    return privateJSON(readFileSync(await download.path(), "utf8"), `${name}: the file the page downloaded`);
  }
  const given = await page.evaluate(`${pageCall(name, spec)}.then((v) => JSON.stringify(v))`);
  return privateJSON(String(given), `${name}: what the page gave`);
}

const usage = "usage: node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>";

type Command =
  | { readonly kind: "login" }
  | { readonly kind: "run"; readonly name: string }
  | { readonly kind: "save"; readonly name: string; readonly file: string }
  | { readonly kind: "script"; readonly name: string };

export function commandOf(args: readonly string[]): Command {
  const [verb, name, file] = args;
  if (verb === "--login" && args.length === 1) {
    return { kind: "login" };
  }
  if (verb === "--run" && name !== undefined && args.length === 2) {
    return { kind: "run", name };
  }
  if (verb === "--save" && name !== undefined && file !== undefined && args.length === 3) {
    return { kind: "save", name, file };
  }
  if (verb !== undefined && !verb.startsWith("--") && args.length === 1) {
    return { kind: "script", name: verb };
  }
  throw noCommand(args, usage);
}

function refuseOffMac(words: string): void {
  const refusal = macRefusal(
    "asc: App Store Connect is read on macOS alone, in the Chrome that its owner signed in to",
    `node reference/asc/probe.ts ${words}`,
    process.platform,
  );
  if (refusal !== undefined) {
    throw new Error(refusal);
  }
}

async function main(args: readonly string[]): Promise<Ended> {
  const command = commandOf(args);
  switch (command.kind) {
    case "login": {
      refuseOffMac("--login");
      return login(await chrome(loginWidth), cookiesFile, keepsEveryMs);
    }
    case "run": {
      const { name } = command;
      const spec = specOf(name);
      refuseOffMac(`--run ${name}`);
      // the window takes the Mac's screen, as Safari's does, and the pointer is a hand's
      const owner = `node reference/asc/probe.ts in ${root}, pid ${String(process.pid)}`;
      const screen = macScreen(signedInChrome, owner, "as it is");
      const read = await onScreen(screen, stopSignals, async (held) => {
        if (macScreenLocked(signedInChrome.run)) {
          throw new Error(`asc: ${lockedFor(signedInChrome.program)}`);
        }
        return run(held, name, spec);
      });
      const { pass, lines } = save(name, spec, read, readsIn(root), recordsDir);
      const reading = isObject(read) ? printed(read) : undefined;
      const unprinted = `asc: ${name}: what was read is not printed: it holds what may be an id or an address`;
      return reading === undefined ? { pass, lines: [unprinted, ...lines] } : { pass, lines, reading };
    }
    case "save":
      return save(
        command.name,
        specOf(command.name),
        privateJSON(readFileSync(command.file, "utf8"), command.file),
        readsIn(root),
        recordsDir,
      );
    case "script":
      console.log(`await ${pageCall(command.name, specOf(command.name))}`);
      return { pass: true, lines: [] };
  }
}

if (import.meta.main) {
  try {
    process.exit((await tell(await main(process.argv.slice(2)))) ? 0 : 1);
  } catch (error) {
    console.error(maskAddresses(messageOf(error)));
    process.exit(1);
  }
}
