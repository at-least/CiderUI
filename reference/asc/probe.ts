// node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>: read in a Chrome the owner signed
// in to, as no headless browser can sign in. The pages hold the account's data, so the profile, its cookies and
// ids.json stay outside the repository.
//
//	--login              a Chrome window to sign in in; its cookies are kept until it is quit
//	--run <spec>         the spec's page read (pages.ts) and its record written
//	<spec>               the script that reads the spec's page, to paste into its console by hand
//	--save <spec> <file> the record written from what that script handed back (a tokens spec downloads its file)
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BrowserContext, chromium } from "@playwright/test";
import { root } from "../../browser/harness/parts.ts";
import { wrongAnswer } from "../answer.ts";
import { isObject, readsIn } from "../records.ts";
import { askedOf, fillPath, origin, pageCall, recordsDir, save } from "./asc.ts";
import { type Spec, specs } from "./pages.ts";

type Cookie = Parameters<BrowserContext["addCookies"]>[0][number];

const profile = join(homedir(), "Library", "Application Support", "ciderui-signed-in");
const cookiesFile = join(profile, "cookies.json");
const idsFile = join(profile, "ids.json");
// a desktop's window, where the sign-in page fits
const loginWidth = 1920;
const textSettlesMs = 3000;

export function specOf(name: string | undefined): Spec {
  const spec = name !== undefined && Object.hasOwn(specs, name) ? specs[name] : undefined;
  if (name === undefined || spec === undefined) {
    throw new Error(`${name === undefined ? "no spec" : `no spec ${name}`}: one of ${Object.keys(specs).join(", ")}`);
  }
  return spec;
}

function readJSON(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

function readIds(): Record<string, string> {
  const all = readJSON(idsFile);
  const asc = isObject(all) ? all["asc"] : undefined;
  return isObject(asc)
    ? Object.fromEntries(Object.entries(asc).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
    : {};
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
  const cookies = readJSON(cookiesFile);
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

async function login(): Promise<void> {
  const context = await chrome(loginWidth);
  await restoreCookies(context);
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(origin);
  console.log(`sign in to ${origin} in the window, then quit Chrome`);
  const closed = new Promise<void>((resolve) => {
    context.once("close", () => {
      resolve();
    });
  });
  // every 5 s while the window is open: closing a macOS Chrome window leaves the process alive, closing nothing
  const keep = setInterval(() => {
    context.cookies().then(
      (cookies) => {
        writeFileSync(cookiesFile, JSON.stringify(cookies), { mode: 0o600 });
      },
      (error: unknown) => {
        console.error("keep cookies:", error);
      },
    );
  }, 5000);
  await closed;
  clearInterval(keep);
}

async function run(name: string, spec: Spec): Promise<unknown> {
  // said before each step, so a run the page ends names where it was; the path as the spec has it, without the account's ids
  const say = (step: string): void => {
    console.log(`asc: ${name}: ${step}`);
  };
  const path = fillPath(spec.path, readIds(), idsFile);
  say("opening the signed-in Chrome");
  const context = await chrome(spec.width);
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
      await page
        .waitForFunction(
          (selects) =>
            selects.every((select) =>
              [...document.querySelectorAll(select)].some((el) => el.getClientRects().length > 0),
            ),
          shown.map((probe) => probe.select),
          { timeout: 60_000 },
        )
        .catch((error: unknown) => {
          if (!(error instanceof Error && error.name === "TimeoutError")) {
            throw error;
          }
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

function report({ pass, lines }: { readonly pass: boolean; readonly lines: readonly string[] }): boolean {
  for (const line of lines) {
    console.log(line);
  }
  return pass;
}

const usage = "usage: node reference/asc/probe.ts --login | --run <spec> | <spec> | --save <spec> <file>";

type Command =
  | { readonly kind: "login" }
  | { readonly kind: "run"; readonly name: string }
  | { readonly kind: "save"; readonly name: string; readonly file: string }
  | { readonly kind: "script"; readonly name: string };

export function commandOf(args: readonly string[]): Command | undefined {
  const [verb, name, file, ...rest] = args;
  if (rest.length > 0) {
    throw new Error(usage);
  }
  if (verb === "--login" && name === undefined) {
    return { kind: "login" };
  }
  if (verb === "--run" && name !== undefined && file === undefined) {
    return { kind: "run", name };
  }
  if (verb === "--save" && name !== undefined && file !== undefined) {
    return { kind: "save", name, file };
  }
  if (verb !== undefined && !verb.startsWith("--") && name === undefined) {
    return { kind: "script", name: verb };
  }
  return undefined;
}

async function main(args: readonly string[]): Promise<boolean> {
  const command = commandOf(args);
  switch (command?.kind) {
    case "login":
      await login();
      return true;
    case "run": {
      const spec = specOf(command.name);
      return report(save(command.name, spec, await run(command.name, spec), readsIn(root), recordsDir));
    }
    case "save":
      return report(
        save(
          command.name,
          specOf(command.name),
          JSON.parse(readFileSync(command.file, "utf8")),
          readsIn(root),
          recordsDir,
        ),
      );
    case "script":
      console.log(`await ${pageCall(command.name, specOf(command.name))}`);
      return true;
    case undefined:
      console.error(usage);
      process.exit(2);
  }
}

if (import.meta.main) {
  try {
    process.exit((await main(process.argv.slice(2))) ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
