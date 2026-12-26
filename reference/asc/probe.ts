// node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>: read in a Chrome the owner signed
// in to, as no headless browser can sign in. The pages hold the account's data, so the profile, its cookies and
// ids.json stay outside the repository.
//
//	--login              a Chrome window to sign in in; its cookies are kept until it is quit
//	--run <spec>         the spec's page read (pages.ts), printed in JSON on stdout, and its record written
//	<spec>               the script that reads the spec's page, to paste into its console by hand
//	--save <spec> <file> the record written from what that script handed back (a tokens spec downloads its file)
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BrowserContext, chromium } from "@playwright/test";
import { root } from "../../browser/harness/parts.ts";
import { macRefusal } from "../../scripts/mac.ts";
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
async function restoreCookies(context: BrowserContext): Promise<void> {
  const text = textOf(cookiesFile);
  const cookies = text === undefined ? undefined : privateJSON(text, cookiesFile);
  if (Array.isArray(cookies)) {
    await context.addCookies(cookies.map(cookieOf));
  }
}

// Chrome hands back an unpartitioned cookie's partitionKey as null, which addCookies refuses
export function cookieOf(entry: unknown): Cookie {
  const field = (key: string): unknown => (isObject(entry) ? entry[key] : undefined);
  const name = field("name");
  const value = field("value");
  const domain = field("domain");
  const path = field("path");
  if (typeof name !== "string" || typeof value !== "string" || typeof domain !== "string" || typeof path !== "string") {
    throw new Error(`${cookiesFile}: a cookie with no name, value, domain or path: sign in again (--login)`);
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

async function login(): Promise<Ended> {
  const context = await chrome(loginWidth);
  await restoreCookies(context);
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(origin);
  console.error(`asc: sign in to ${origin} in the window, then quit Chrome`);
  const closed = new Promise<void>((resolve) => {
    context.once("close", () => {
      resolve();
    });
  });
  let last: Kept | undefined;
  // while the window is open: closing a macOS Chrome window leaves the process alive, closing nothing
  const keep = setInterval(() => {
    context.cookies().then(
      (cookies) => {
        writeFileSync(cookiesFile, JSON.stringify(cookies), { mode: 0o600 });
        last = {
          cookies: cookies.length,
          domains: new Set(cookies.map(({ domain }) => domain)).size,
          at: new Date().toISOString(),
          signedIn: stillSignedIn(
            context.pages().map((one) => one.url()),
            last?.signedIn ?? false,
          ),
        };
      },
      (error: unknown) => {
        console.error(`asc: the cookies were not kept: ${error instanceof Error ? error.message : String(error)}`);
      },
    );
  }, keepsEveryMs);
  await closed;
  clearInterval(keep);
  return loginEnd(last, cookiesFile, keepsEveryMs);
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
    await restoreCookies(context);
    const page = context.pages()[0] ?? (await context.newPage());
    say(`loading ${origin}${spec.path}`);
    const answer = await page.goto(origin + path, { waitUntil: "load", timeout: 120_000 });
    // App Store Connect renders its body by script about 2 s after load
    await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, { timeout: 60_000 });
    await page.waitForTimeout(textSettlesMs);
    // a part the page fetches after its text (the analytics page's crash list); one still missing fails the check
    if ("probes" in spec) {
      const shown = spec.probes.filter((probe) => probe.shadow === undefined && probe.unseen !== true);
      say(waitLine(name, spec, probesWaitMs));
      await page
        .waitForFunction(
          (selects) =>
            selects.every((select) =>
              [...document.querySelectorAll(select)].some((el) => el.getClientRects().length > 0),
            ),
          shown.map((probe) => probe.select),
          { timeout: probesWaitMs },
        )
        .catch((error: unknown) => {
          if (!(error instanceof Error && error.name === "TimeoutError")) {
            throw error;
          }
          say(notCome(name, spec, probesWaitMs));
        });
    }
    // after the load and what is waited for, as the sign-in's redirect can come after it
    const wrong = wrongAnswer(name, askedOf(path), { status: answer?.status(), url: page.url() });
    if (wrong !== undefined) {
      throw new Error(wrong);
    }
    say("reading the page");
    if ("tokens" in spec) {
      const [download] = await Promise.all([page.waitForEvent("download"), page.evaluate(pageCall(name, spec))]);
      return JSON.parse(readFileSync(await download.path(), "utf8"));
    }
    return JSON.parse(String(await page.evaluate(`${pageCall(name, spec)}.then((v) => JSON.stringify(v))`)));
  } finally {
    await context.close();
  }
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
      return login();
    }
    case "run": {
      const { name } = command;
      const spec = specOf(name);
      refuseOffMac(`--run ${name}`);
      // the window takes the Mac's screen, as Safari's does, and the pointer is a hand's
      const owner = `node reference/asc/probe.ts in ${root}, pid ${String(process.pid)}`;
      const screen = { ...macScreen(owner, "as it is"), driven: signedInChrome };
      const read = await onScreen(screen, stopSignals, async (held) => {
        if (macScreenLocked()) {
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
    console.error(maskAddresses(error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
