// node reference/tracking/probe.ts <step>, one step a run:
//
//	run <browser> <mode>      the mode's script (<mode>.js, after widths.js) in https://www.apple.com/ in the browser, its result written
//	                          to results/<browser>-<mode>.json, then analyzed; run by hand, as it changes the record
//	analyze <browser> <mode>  that analysis of the result written before
//	derive                    table.ts, ciderui's letter-spacing, from the Safari and Chrome measurements
//	tables                    MEASURED.md's tables, from results/, table.ts and tokens.css's --cui-font
//
// safari, ios and chrome run on the Mac, safari and ios with Safari's "Allow remote automation" on; chromium and firefox
// run in Playwright's image, by the command that a run outside it is refused with.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, firefox } from "@playwright/test";
import { chromiumArgs } from "../../browser/harness/page.ts";
import { root } from "../../browser/harness/parts.ts";
import { endSession, macStands, openSafari } from "../../browser/safari/safari.ts";
import {
  deviceFlag,
  givenDevice,
  lockedScreen,
  macReaders,
  macScreen,
  macScreenLocked,
  onNewSimulator,
  onScreen,
  prepareDevice,
  safariDriven,
  stopSignals,
} from "../../scripts/safari.ts";
import { noCommand } from "../../scripts/words.ts";
import { type Answer, answerInPage, answerOf, wrongAnswer } from "../answer.ts";
import { inImage } from "../image.ts";
import { writeRecord } from "../records.ts";
import { tracking } from "./table.ts";
import {
  analysis,
  type BrowserName,
  browserOf,
  deriveReads,
  deriveTable,
  fontStack,
  here,
  interFont,
  load,
  type Mode,
  modeOf,
  ofRecord,
  type Reading,
  type RecordName,
  readAgain,
  recordedTables,
  recordNameOfRun,
  refuseSpacing,
  resultsDir,
  sample,
  saveRun,
  scale,
  scaleArgument,
  systemRefusal,
  tableArgument,
  tablePath,
  tableText,
  weights,
} from "./tracking.ts";

function readFont(): { stack: string; families: string[] } {
  return fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
}

function readExpression(mode: Mode): string {
  const sizes = scale.map(({ size }) => size);
  const args: Record<Mode, () => unknown[]> = {
    measure: () => [sizes, weights, sample],
    verify: () => [scaleArgument(), tableArgument(tracking), weights, sample, readFont().families],
    inter: () => [
      scaleArgument(),
      tableArgument(tracking),
      weights,
      sample,
      readFileSync(join(root, interFont)).toString("base64"),
    ],
  };
  const source = ["widths.js", `${mode}.js`].map((file) => readFileSync(join(here, file), "utf8")).join("\n");
  return `(async () => {\n${source}\nreturn ${mode}(...${JSON.stringify(args[mode]())});\n})()`;
}

interface Read {
  readonly label: string;
  readonly json: string;
}

const page = "https://www.apple.com/";

function refuseAnswer(name: BrowserName, answer: Answer): void {
  const mend = (reached: string): string =>
    `the records are of that page alone, whose webfonts are measured: where it is at ${reached} now, write that in reference/tracking/probe.ts`;
  const wrong = wrongAnswer(`tracking: ${name}`, { url: page, mend }, answer);
  if (wrong !== undefined) {
    throw new Error(wrong);
  }
}

async function viaPlaywright(name: "chrome" | "chromium" | "firefox", expr: string): Promise<Read> {
  const engine = name === "firefox" ? firefox : chromium;
  const browser = await engine.launch(
    { chrome: { channel: "chrome" }, chromium: { args: [...chromiumArgs] }, firefox: {} }[name],
  );
  try {
    const opened = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const answer = await opened.goto(page, { waitUntil: "load", timeout: 120_000 });
    refuseAnswer(name, { status: answer?.status(), url: opened.url() });
    const json = await opened.evaluate(`${expr}.then((v) => JSON.stringify(v))`);
    if (typeof json !== "string") {
      throw new Error(`${name}: the page gave no JSON text`);
    }
    return { label: `${name} ${browser.version()} on ${process.platform}`, json };
  } finally {
    await browser.close();
  }
}

const driven = { ...safariDriven, run: "tracking" };

// ios's iPhone is the one `one-gate simulator` made for the run
type SafariReader = { readonly name: "safari" } | { readonly name: "ios"; readonly device: string };
type Reader = SafariReader | { readonly name: Exclude<BrowserName, "safari" | "ios"> };

async function viaSafari(reader: SafariReader, expr: string): Promise<Read> {
  const { name } = reader;
  const screen = macScreen(
    driven,
    `node reference/tracking/probe.ts in ${root}, pid ${String(process.pid)}`,
    "as it is",
  );
  return onScreen(screen, stopSignals, async (held) => {
    if (macScreenLocked(driven.run)) {
      throw new Error(`tracking: ${lockedScreen}`);
    }
    const read = async (target: Parameters<typeof openSafari>[2]): Promise<{ label: string; json: string }> => {
      // a command is given up past the page's own longest wait, the 180 s its load is given, once
      const browser = await openSafari(driven.run, held, target, {
        connectionRetryTimeout: 200_000,
        connectionRetryCount: 0,
      });
      try {
        // implicit (left as it is), page load, script
        await browser.setTimeouts(undefined, 180_000, 120_000);
        await browser.navigateTo(page);
        refuseAnswer(name, answerOf(await browser.executeScript(`return ${answerInPage}`, []), `tracking: ${name}`));
        const capabilities = browser.capabilities;
        const platform = "safari:platformVersion" in capabilities ? String(capabilities["safari:platformVersion"]) : "";
        const label =
          `safari ${capabilities.browserVersion ?? ""} on ${capabilities.platformName ?? ""} ${platform}`.trim();
        // Safari's Error.stack names its functions and never its message: a message the stack lacks is put before it
        const reply: unknown = await browser.executeScript(
          `return (${expr}).then((v) => ({ json: JSON.stringify(v) }), (e) => ({ error: e instanceof Error && e.stack && !e.stack.includes(e.message) ? String(e) + "\\n" + e.stack : String((e && e.stack) || e) }));`,
          [],
        );
        if (typeof reply !== "object" || reply === null) {
          throw new Error(`${name}: the page gave no reply`);
        }
        if ("error" in reply) {
          throw new Error(`${name}: ${String(reply.error)}`);
        }
        if (!("json" in reply) || typeof reply.json !== "string") {
          throw new Error(`${name}: the page gave no JSON text`);
        }
        return { label, json: reply.json };
      } finally {
        await endSession(driven.run, browser);
      }
    };
    if (reader.name === "safari") {
      const readers = macReaders(driven.run, new Date());
      return read({ target: "mac", mac: { readers, before: macStands(readers) } });
    }
    prepareDevice(driven.run, reader.device);
    return read({ target: "ios", device: reader.device });
  });
}

function readFontOf(mode: Mode): { stack: string; families: string[] } {
  return mode === "verify" ? readFont() : { stack: "", families: [] };
}

async function run(reader: Reader, mode: Mode): Promise<boolean> {
  const { name } = reader;
  const record = recordNameOfRun(name, mode);
  const expr = readExpression(mode);
  const began = performance.now();
  // what a run says of itself is on stderr, its analysis on stdout
  console.error(`tracking: ${name} ${mode}: opening ${page}, to read the widths of ${String(scale.length)} sizes`);
  const read =
    reader.name === "safari" || reader.name === "ios"
      ? await viaSafari(reader, expr)
      : await viaPlaywright(reader.name, expr);
  const got: unknown = JSON.parse(read.json);
  const { file, measured } = saveRun(record, read.label, new Date().toISOString(), got, tracking, resultsDir);
  const seconds = ((performance.now() - began) / 1000).toFixed(1);
  console.error(
    `tracking: ${name} ${mode}: wrote ${file}, ${String(measured.rows.length)} rows read by ${read.label} in ${seconds}s`,
  );
  return analyzed(mode, measured);
}

function analyzed(mode: Mode, measured: Reading): boolean {
  const { pass, report } = analysis(mode, measured.browser, measured, readFontOf(mode));
  process.stdout.write(report);
  return pass;
}

function reanalyze(name: BrowserName, mode: Mode): boolean {
  const record = recordNameOfRun(name, mode);
  const measured = load(resultsDir, record.name);
  if (mode === "inter") {
    refuseSpacing(measured, record, tracking, ofRecord(record, readAgain(record)));
  }
  return analyzed(mode, measured);
}

function derive(): boolean {
  const safari = load(resultsDir, deriveReads.safari);
  const chrome = load(resultsDir, deriveReads.chrome);
  const derived = deriveTable(safari, chrome);
  console.log(`${safari.browser} | ${chrome.browser}`);
  console.log(`max |Δ safari − Δ chrome| over all sizes and weights: ${derived.maxGap.toFixed(5)} em`);
  console.log(`letter-spacing for system-ui (em): ${JSON.stringify(tableArgument(derived.rows))}`);
  writeRecord(tablePath, tableText(derived.rows));
  return true;
}

function tables(): boolean {
  process.stdout.write(recordedTables(resultsDir, tracking, readFont()));
  return true;
}

const usage = "usage: node reference/tracking/probe.ts run|analyze <browser> <mode> | derive | tables";

export type Command =
  // device: the iPhone one-gate simulator made for a run of ios's
  | { readonly kind: "run"; readonly record: RecordName; readonly device?: string }
  | { readonly kind: "analyze"; readonly record: RecordName }
  | { readonly kind: "derive" | "tables" };

export function commandOf(args: readonly string[]): Command {
  const words = args.filter((arg) => !arg.startsWith(deviceFlag));
  const [step, browser, mode, ...rest] = words;
  const flagged = args.length > words.length;
  if (
    (step === "run" || step === "analyze") &&
    rest.length === 0 &&
    (!flagged || (step === "run" && browser === "ios"))
  ) {
    const record = recordNameOfRun(browserOf(browser), modeOf(mode ?? ""));
    const device = givenDevice(driven.run, args);
    return step === "run" && device !== undefined ? { kind: step, record, device } : { kind: step, record };
  }
  if ((step === "derive" || step === "tables") && args.length === 1) {
    return { kind: step };
  }
  throw noCommand(args, usage);
}

async function main(args: readonly string[]): Promise<boolean> {
  const command = commandOf(args);
  switch (command.kind) {
    case "run": {
      const { browser: name, mode } = command.record;
      const refusal = systemRefusal(name, mode, process.platform, inImage());
      if (refusal !== undefined) {
        throw new Error(refusal);
      }
      if (name !== "ios") {
        return run({ name }, mode);
      }
      // the program again, on an iPhone `one-gate simulator` makes for it
      const { device } = command;
      return device === undefined
        ? onNewSimulator(driven.run, import.meta.filename, args)
        : run({ name, device }, mode);
    }
    case "analyze":
      return reanalyze(command.record.browser, command.record.mode);
    case "derive":
      return derive();
    case "tables":
      return tables();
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
