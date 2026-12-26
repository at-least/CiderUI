import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../../browser/harness/parts.ts";
import { scratchDirectory } from "../../browser/harness/scratch.ts";
import { image } from "../../scripts/pw.ts";
import { inImage } from "../image.ts";
import { commandOf } from "./probe.ts";
import { tracking } from "./table.ts";
import {
  analysis,
  analyze,
  analyzeInter,
  analyzeVerify,
  type BrowserName,
  browserOf,
  deriveReads,
  deriveTable,
  fontStack,
  formatTables,
  load,
  type Mode,
  modeOf,
  ofRecord,
  parseReading,
  type Reading,
  type Row,
  readAgain,
  recordedTables,
  recordNameOfFile,
  recordNameOfRun,
  recordNames,
  recordText,
  refuseSpacing,
  resultsDir,
  saveRun,
  scale,
  scaleArgument,
  systemRefusal,
  tableArgument,
  tablePath,
  tablesReads,
  tableText,
  verifyRecords,
  verifyTable,
  weights,
  worstVerifyDelta,
} from "./tracking.ts";

const characters = 58;

function row(values: Partial<Row> & Pick<Row, "size" | "weight">): Row {
  return { text: 0, display: 0, sys: 0, fams: {}, web: 0, inter: 0, inter0: 0, web0: 0, ...values };
}

function measured(browser: string, deltaEm: number): Reading {
  const rows = scale.flatMap(({ size, cut }) =>
    weights.map((weight) => {
      const offset = deltaEm * characters * size;
      return row({ size, weight, text: 500, display: 520, sys: (cut === "Text" ? 500 : 520) + offset });
    }),
  );
  return { browser, ua: `${browser}/1.0`, rows };
}

function interResult(deltaEm: number, inter0DeltaEm: number): Reading {
  const rows = scale.flatMap(({ size }) =>
    weights.map((weight) =>
      row({
        size,
        weight,
        web: 500,
        inter: 500 + deltaEm * characters * size,
        inter0: 510 + inter0DeltaEm * characters * size,
        web0: 510,
      }),
    ),
  );
  return { browser: "Safari", ua: "Safari/1.0", rows };
}

test("derive takes the browsers' mean delta from apple.com's letter-spacing", () => {
  const got = deriveTable(measured("Safari", 0.004), measured("Chrome", 0.002));
  const turned = deriveTable(measured("Safari", 0.002), measured("Chrome", 0.004));
  assert.equal(got.maxGap.toFixed(12), "0.002000000000");
  assert.equal(turned.maxGap.toFixed(12), "0.002000000000");
  // apple.com's letter-spacing at each size less the 0.003em the two browsers average
  const want = [
    -0.013, -0.019, -0.025, 0.009, 0.008, 0.006, 0.004, 0.001, -0.003, -0.006, -0.008, -0.012, -0.018, -0.018,
  ];
  assert.deepEqual(
    got.rows,
    scale.map(({ size }, i) => ({ size, em: want[i] })),
  );
  assert.match(tableText(got.rows), / {2}\{ size: 12, em: -0\.013 \},\n {2}\{ size: 14, em: -0\.019 \},\n/);
});

test("table.ts is what derive writes from the recorded Safari and Chrome measurements", () => {
  const derived = deriveTable(load(resultsDir, deriveReads.safari), load(resultsDir, deriveReads.chrome));
  assert.equal(tableText(derived.rows), readFileSync(tablePath, "utf8"), "node reference/tracking/probe.ts derive");
  assert.deepEqual(derived.rows, tracking);
});

test("MEASURED.md holds the tables of the recorded results", () => {
  const font = fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
  const document = readFileSync(join(import.meta.dirname, "MEASURED.md"), "utf8");
  for (const table of recordedTables(resultsDir, tracking, font).trim().split("\n\n")) {
    assert.ok(
      document.includes(`\n\n${table}\n\n`),
      `reference/tracking/MEASURED.md does not hold this table with no row more or less, as node reference/tracking/probe.ts tables gives it: write it so, a blank line before and after:\n${table}`,
    );
  }
});

for (const record of recordNames(resultsDir).filter(({ mode }) => mode === "inter")) {
  test(`results/${record.name}.json was read at the letter-spacing of table.ts and of apple.com's scale`, () => {
    refuseSpacing(load(resultsDir, record.name), record, tracking, ofRecord(record, readAgain(record)));
  });
}

test("the tables are refused of an inter record read at another letter-spacing than table.ts or the scale has", (context) => {
  const font = fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
  const moved = tracking.map(({ size, em }) => ({ size, em: size === 21 ? em + 0.002 : em }));
  assert.throws(() => recordedTables(resultsDir, moved, font), {
    message:
      "reference/tracking/results/safari-inter.json was read with Inter's 21px and 400 at -0.0049em, where table.ts has -0.0029em; Inter's 21px and 600 at -0.0049em, where table.ts has -0.0029em: read it again (node reference/tracking/probe.ts run safari inter)",
  });
  const dir = scratchDirectory(context, "ciderui-tracking-");
  const { browser, date, ua, rows } = load(resultsDir, "safari-inter");
  const wider = rows.map((one) =>
    one.size === 17 && one.weight === 600 ? { ...one, web: one.web + 0.001 * characters * 17 } : one,
  );
  writeFileSync(join(dir, "safari-inter.json"), recordText(browser, date, { ua, rows: wider }));
  assert.throws(
    () => {
      const record = recordNameOfRun("safari", "inter");
      refuseSpacing(load(dir, "safari-inter"), record, tracking, ofRecord(record, readAgain(record)));
    },
    {
      message:
        "reference/tracking/results/safari-inter.json was read with apple.com's 17px and 600 at -0.0210em, where tracking.ts's scale has -0.0220em: read it again (node reference/tracking/probe.ts run safari inter)",
    },
  );
});

test("the documents say the verify records' worst, rounded as the table rounds it", () => {
  const { stack: kit } = fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
  const worst = verifyRecords(resultsDir).flatMap((record) =>
    ["system-ui", kit].map((family) => worstVerifyDelta(`results/${record.name}.json`, record, family)),
  );
  const said = `${Math.max(...worst).toFixed(4)}em a character off apple.com's text at worst, to the fourth decimal`;
  for (const file of ["DESIGN.md", "reference/tracking/MEASURED.md"]) {
    assert.ok(
      readFileSync(join(root, file), "utf8").includes(said),
      `${file} does not say what the verify records of reference/tracking/results/ give, the worst of system-ui and of the stack: write "${said}"`,
    );
  }
});

test("MEASURED.md's set of dates is its records', in UTC", () => {
  // the probe's port to TypeScript, and the CoreText reading, which kept no record
  const ofNoRecord = ["2026-12-11", "2026-12-12"];
  const recorded = recordNames(resultsDir).map(({ name }) => load(resultsDir, name).date.slice(0, 10));
  const written = readFileSync(join(import.meta.dirname, "MEASURED.md"), "utf8").match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  assert.deepEqual(
    [...new Set(written)].toSorted(),
    [...new Set([...recorded, ...ofNoRecord])].toSorted(),
    `reference/tracking/MEASURED.md's dates are not its records': it writes ${[...new Set(written)].toSorted().join(", ")}, where results/ has ${[...new Set(recorded)].toSorted().join(", ")} (UTC) and ${ofNoRecord.join(" and ")} are of no record. Write each run's date as its record's "date" has it (which run a date stands beside is not looked at here); a date of no record is added to ofNoRecord in this test, with what it is`,
  );
});

interface Command {
  // as probe.ts takes it: "run safari measure", "derive"
  readonly step: string;
  readonly comment: string;
}

// the commands of "Running it", every line of its block read as one: a line of another form is refused, never left out
function runningCommands(): Command[] {
  const [, running] = readFileSync(join(import.meta.dirname, "MEASURED.md"), "utf8").split("\n## Running it\n");
  assert.ok(running !== undefined, 'reference/tracking/MEASURED.md has no heading "## Running it", over the commands');
  const blocks = [...running.matchAll(/^```sh\n(.*?)^```$/gms)].map(([, block = ""]) => block);
  const [block] = blocks;
  assert.ok(
    block !== undefined && blocks.length === 1,
    `reference/tracking/MEASURED.md's "Running it" has ${String(blocks.length)} blocks of commands, from \`\`\`sh to \`\`\`: write all of them in one`,
  );
  const commands: Command[] = [];
  const unread: string[] = [];
  for (const line of block.trimEnd().split("\n")) {
    const [, step, comment] =
      /^node reference\/tracking\/probe\.ts ((?:run|analyze) [a-z]+ [a-z]+|derive|tables)( +# \S.*)$/.exec(line) ?? [];
    if (step === undefined || comment === undefined) {
      unread.push(`"${line}"`);
    } else {
      commands.push({ step, comment });
    }
  }
  assert.deepEqual(
    unread,
    [],
    `reference/tracking/MEASURED.md's "Running it": no command is read of ${unread.join(", ")}: write each as "node reference/tracking/probe.ts <step>  # <what it is>" from the line's start, one space between its words, <step> being run <browser> <mode>, analyze <browser> <mode>, derive or tables, or take the line out`,
  );
  return commands;
}

const systemOfRun = (browser: BrowserName, mode: Mode): string =>
  systemRefusal(browser, mode, "darwin", false) === undefined ? "the Mac" : "Linux";

test("MEASURED.md's commands run each record of results/ once, and no other", () => {
  const runs = runningCommands().flatMap(({ step }) => (step.startsWith("run ") ? [step] : []));
  const records = recordNames(resultsDir).map(({ browser, mode }) => ({
    run: `run ${browser} ${mode}`,
    system: systemOfRun(browser, mode),
  }));
  const wrong = [
    ...records
      .filter(({ run }) => !runs.includes(run))
      .map(({ run, system }) => `write the line "node reference/tracking/probe.ts ${run}  # ${system}"`),
    ...[...new Set(runs)]
      .filter((run) => !records.some((record) => record.run === run))
      .map((run) => `take out the line of ${run}, which has no record in reference/tracking/results/`),
    ...[...new Set(runs.filter((run, at) => runs.indexOf(run) !== at))].map(
      (run) => `take out all but one of the lines of ${run}`,
    ),
  ];
  assert.deepEqual(wrong, [], `reference/tracking/MEASURED.md's "Running it": ${wrong.join("; ")}`);
});

test("MEASURED.md's commands stand in order: derive after the measurements it reads and before every verify and inter, tables after derive and each run whose record it reads, and each run names the system it is read on", () => {
  const commands = runningCommands();
  const steps = commands.map(({ step }) => step);
  const runOf = (name: string): string => `run ${name.replace("-", " ")}`;
  const runsOf = (mode: string): string[] =>
    steps.filter((step) => step.startsWith("run ") && step.endsWith(` ${mode}`));
  // tables reads each verify record, so the commands have one at least
  const verifies = [...new Set(["run safari verify", ...runsOf("verify")])];
  const order: readonly { readonly before: string; readonly after: string; readonly why: string }[] = [
    ...Object.values(deriveReads).map((name) => ({
      before: runOf(name),
      after: "derive",
      why: "derive reads its record",
    })),
    ...[...verifies, ...runsOf("inter")].map((run) => ({
      before: "derive",
      after: run,
      why: "that run reads widths at the letter-spacing derive writes in table.ts",
    })),
    { before: "derive", after: "tables", why: "tables gives the letter-spacing derive writes in table.ts" },
    ...[...Object.values(tablesReads).map(runOf), ...verifies].map((run) => ({
      before: run,
      after: "tables",
      why: "tables reads its record",
    })),
  ];
  const missing = [...new Set(order.flatMap(({ before, after }) => [before, after]))].filter(
    (step) => !steps.includes(step),
  );
  assert.deepEqual(
    missing,
    [],
    `reference/tracking/MEASURED.md's "Running it" has no ${missing.join(", no ")}, only ${steps.join(", ")}`,
  );
  const late = order.filter(({ before, after }) => steps.lastIndexOf(before) > steps.indexOf(after));
  assert.deepEqual(
    late,
    [],
    `reference/tracking/MEASURED.md's "Running it": ${late.map(({ before, after, why }) => `put each ${before} before the first ${after}, as ${why}`).join("; ")}`,
  );
  const misnamed = commands.flatMap(({ step, comment }) => {
    const [verb, browser, mode = ""] = step.split(" ");
    if (verb !== "run") {
      return [];
    }
    const named = /^ +# (the Mac|Linux)(?=:|$)/.exec(comment)?.[1];
    const wanted = systemOfRun(browserOf(browser), modeOf(mode));
    return named === wanted
      ? []
      : [
          `${step} ${named === undefined ? "names no system" : `says ${named}`}, where systemRefusal has it read on ${wanted}: write "# ${wanted}" after the command, and ": " before any more`,
        ];
  });
  assert.deepEqual(misnamed, [], `reference/tracking/MEASURED.md's "Running it": ${misnamed.join("; ")}`);
});

test("the tables write each size's deltas per weight and browser", () => {
  // Safari 0.002em wide at 400 and 0.003em at 600, so a weight's cell is told from the other's
  const base = measured("Safari", 0.002);
  const safari = {
    ...base,
    rows: base.rows.map((one) => (one.weight === 600 ? { ...one, sys: one.sys + 0.001 * 58 * one.size } : one)),
  };
  // ciderui's letter-spacing 0.001em over apple.com's, so its column is told from apple.com's
  const ours = scale.map(({ size, letterSpacing }) => ({ size, em: letterSpacing + 0.001 }));
  const got = formatTables(
    { safari, chrome: measured("Chrome", -0.001), ios: measured("iOS", 0), inter: interResult(-0.005, 0.001) },
    ours,
  );
  assert.ok(
    got.startsWith(
      "| size | apple.com cut | apple.com letter-spacing | Δ at 400 (Safari / Chrome / iOS) | Δ at 600 (Safari / Chrome / iOS) | ciderui letter-spacing |\n" +
        "| ---: | --- | ---: | ---: | ---: | ---: |\n" +
        "| 12px | Text | −0.0100 | +0.0020 / −0.0010 / +0.0000 | +0.0030 / −0.0010 / +0.0000 | −0.0090 |\n",
    ),
    got,
  );
  assert.ok(
    got.includes(
      "| 19px | Display | +0.0120 | +0.0020 / −0.0010 / +0.0000 | +0.0030 / −0.0010 / +0.0000 | +0.0130 |\n",
    ),
    got,
  );
  assert.ok(
    got.includes(
      "\n\n| size | Δ at 400 | Δ at 600 | Inter alone at 400 | Inter alone at 600 |\n| ---: | ---: | ---: | ---: | ---: |\n| 12px | −0.0050 | −0.0050 | −0.0110 | −0.0110 |\n",
    ),
    got,
  );
});

test("the verify runs' table writes each record's browser, its date in UTC and each name's worst", () => {
  const families = ["-apple-system", "BlinkMacSystemFont", stack];
  const at = (size: number, apple: number, blink: number, kit: number): Row =>
    row({
      size,
      weight: 400,
      web: 500,
      fams: {
        "-apple-system": 500 + apple * characters * size,
        BlinkMacSystemFont: 500 + blink * characters * size,
        [stack]: 500 + kit * characters * size,
      },
    });
  // each name's worst at another size than the next one's, the fallback's under apple.com's width
  const rows = [at(12, 0.0002, -0.0638, 0.0003), at(56, 0.0006, -0.01, 0.0001)];
  const record = {
    browser: "safari 27.2 on iOS 27.2",
    ua: "",
    name: "ios-verify",
    date: "2026-12-22T16:12:50.703Z",
    rows,
  };
  assert.equal(
    verifyTable([record], { stack, families }),
    "| browser | read (UTC) | `-apple-system`, worst \\|Δ\\| | `BlinkMacSystemFont`, worst \\|Δ\\| | the stack, worst \\|Δ\\| |\n" +
      "| --- | --- | ---: | ---: | ---: |\n" +
      "| safari 27.2 on iOS 27.2 | 2026-12-22 | 0.0006em | 0.0638em | 0.0003em |\n",
  );
});

test("the verify runs' table refuses a record of another stack by its file's name, and a folder of no verify record", (context) => {
  const rows = [row({ size: 12, weight: 400, web: 500, fams: { "system-ui": 500 } })];
  const record = {
    browser: "safari 27.2 on iOS 27.2",
    ua: "",
    name: "ios-verify",
    date: "2026-12-22T16:12:50.703Z",
    rows,
  };
  assert.throws(
    () => verifyTable([record], { stack, families: [stack] }),
    /^Error: tracking: results\/ios-verify\.json measured no width in /,
  );
  const dir = scratchDirectory(context, "ciderui-tracking-");
  const refusal = {
    message: `${dir}: no verify record in it: node reference/tracking/probe.ts run <browser> verify writes one`,
  };
  assert.throws(() => verifyRecords(dir), refusal);
  writeFileSync(join(dir, "ios-measure.json"), "{}");
  assert.throws(() => verifyRecords(dir), refusal);
});

test("a record whose date is not as a run writes it is refused", (context) => {
  const dir = scratchDirectory(context, "ciderui-tracking-");
  for (const [name, date, found] of [
    ["ios-measure", undefined, "not there"],
    ["ios-verify", "Dec 3 2026", '"Dec 3 2026"'],
  ] as const) {
    writeFileSync(join(dir, `${name}.json`), JSON.stringify({ browser: "Safari", date, rows: [] }));
    assert.throws(() => load(dir, name), {
      message: `reference/tracking/results/${name}.json: its "date" is ${found}, where a run writes one as 2026-12-22T16:12:50.703Z: git checkout reference/tracking/results/${name}.json, or read it again (node reference/tracking/probe.ts run ${name.replace("-", " ")})`,
    });
  }
});

test("a record cut short is refused by its name, with what mends it", (context) => {
  const dir = scratchDirectory(context, "ciderui-tracking-");
  writeFileSync(join(dir, "ios-measure.json"), '{\n "browser": "Safari",\n "da');
  assert.throws(
    () => load(dir, "ios-measure"),
    (error: Error) => {
      assert.match(
        error.message,
        /^reference\/tracking\/results\/ios-measure\.json is not whole JSON \(.+ in JSON at .+\): /,
      );
      assert.ok(
        error.message.endsWith(
          "): git checkout reference/tracking/results/ios-measure.json, or read it again (node reference/tracking/probe.ts run ios measure)",
        ),
        error.message,
      );
      return true;
    },
  );
});

test("a record of any mode without one row at each size and weight is refused where it is read", (context) => {
  const dir = scratchDirectory(context, "ciderui-tracking-");
  // every mode's widths, so that a row is whole in each
  const widths = {
    text: 500,
    display: 500,
    sys: 500,
    fams: { [stack]: 500 },
    web: 500,
    web0: 500,
    inter: 500,
    inter0: 500,
  };
  const whole = scale.flatMap(({ size }) => weights.map((weight) => ({ ...widths, size, weight })));
  const [first] = whole;
  const without17 = whole.filter(({ size }) => size !== 17);
  const cases = [
    {
      rows: [],
      faults: `no row at ${whole.map(({ size, weight }) => `${String(size)}px and ${String(weight)}`).join(", ")}`,
    },
    { rows: without17, faults: "no row at 17px and 400, 17px and 600" },
    { rows: [...whole, first], faults: "more than one row at 12px and 400" },
    { rows: [...whole, { ...first, size: 18 }], faults: "a row that is none of theirs at 18px and 400" },
    {
      rows: [...without17, first, { ...first, size: 18 }, { ...first, size: 18 }],
      faults:
        "no row at 17px and 400, 17px and 600; more than one row at 12px and 400; a row that is none of theirs at 18px and 400",
    },
  ];
  for (const mode of ["measure", "verify", "inter"] as const) {
    const { name } = recordNameOfRun("safari", mode);
    const written = (rows: readonly unknown[]): Reading => {
      writeFileSync(join(dir, `${name}.json`), recordText("Safari", "2026-12-22T16:12:50.703Z", { ua: "", rows }));
      return load(dir, name);
    };
    assert.equal(written(whole).rows.length, whole.length);
    const at = `reference/tracking/results/${name}.json`;
    for (const { rows, faults } of cases) {
      assert.throws(() => written(rows), {
        message: `${at} is to have one row at each size of tracking.ts's scale and each of its weights, and has ${faults}: where scale or weights changed since it was read, run the commands of "Running it" in reference/tracking/MEASURED.md in their order from the first, each on the system named there; where they did not, the record is damaged: git checkout ${at}, or read it again (node reference/tracking/probe.ts run safari ${mode})`,
      });
    }
  }
});

test("the tables fail naming what a result or the table lacks", () => {
  const runs = {
    safari: measured("Safari", 0.002),
    chrome: measured("Chrome", -0.001),
    ios: measured("iOS", 0),
    inter: interResult(-0.005, 0.001),
  };
  const apple = scale.map(({ size, letterSpacing }) => ({ size, em: letterSpacing }));
  assert.throws(() => formatTables({ ...runs, inter: { ...runs.inter, rows: runs.inter.rows.slice(0, 1) } }, apple), {
    message: "tracking: Safari has no row at 12px and 600",
  });
  assert.throws(() => formatTables(runs, apple.slice(0, -1)), { message: "table.ts has no 96" });
});

const stack = `-apple-system, BlinkMacSystemFont, "Inter", sans-serif`;

test("verify holds the stack within its tolerance and fails a name not read", () => {
  const families = ["system-ui", "-apple-system", "BlinkMacSystemFont", stack];
  const within = 0.0005 * characters * 17;
  const outside = 0.0025 * characters * 17;
  const one = (fams: Record<string, number>): Reading => ({
    browser: "Safari",
    ua: "Safari/1.0",
    rows: [row({ size: 17, weight: 400, web: 500, fams })],
  });
  let got = analyzeVerify(
    "Safari",
    one({
      "system-ui": 500 + within,
      "-apple-system": 500 + within,
      BlinkMacSystemFont: 500 - within,
      [stack]: 500 + within,
    }),
    stack,
    families,
  );
  assert.ok(
    got.pass && got.report.includes("PASS:") && got.report.includes(`the stack (${stack}): 0.0005em within 0.0015`),
    `within the bound, want a pass that names the stack: ${got.report}`,
  );
  got = analyzeVerify(
    "Safari",
    one({ "system-ui": 500, "-apple-system": 500, BlinkMacSystemFont: 500, [stack]: 500 + outside }),
    stack,
    families,
  );
  assert.ok(
    !got.pass && got.report.includes("FAIL:") && got.report.includes(`the stack (${stack}): 0.0025em OUTSIDE 0.0015`),
    `outside the bound, want a failure that names the stack: ${got.report}`,
  );
  assert.ok(
    got.report.endsWith(
      "FAIL: the kit's font stack at ciderui's letter-spacing misses apple.com's widths\n" +
        'to mend it, run the commands of "Running it" in reference/tracking/MEASURED.md in their order from the first, each on the system named there: a record holds the widths of the font and of the letter-spacing it was read at\n' +
        "where it fails after that too, no command mends it: derive fits one table to system-ui in Safari and Chrome, the mean of both at 400 and 600; node reference/tracking/probe.ts analyze <browser> verify, of safari, ios, chrome each, shows which of them is off, and whether system-ui is off with the stack\n",
    ),
    got.report,
  );
  assert.throws(
    () =>
      analyzeVerify(
        "Safari",
        one({ "system-ui": 500, "-apple-system": 500, BlinkMacSystemFont: 500 }),
        stack,
        families,
      ),
    {
      message: `tracking: Safari measured no width in ${stack}, only in system-ui | -apple-system | BlinkMacSystemFont: where tokens.css's --cui-font has changed since, measure again (node reference/tracking/probe.ts run <browser> verify)`,
    },
  );
});

test("a mode is one of the three, never a default", () => {
  assert.equal(modeOf("measure"), "measure");
  assert.equal(modeOf("verify"), "verify");
  assert.equal(modeOf("inter"), "inter");
  assert.throws(() => modeOf(""), { message: "no mode: one of measure, verify, inter" });
  assert.throws(() => modeOf("tables"), { message: "mode tables: one of measure, verify, inter" });
});

test("verify is refused in a browser read on Linux, before the browser is opened, and so is its record", () => {
  const refusal = (browser: string): string =>
    `${browser} has no verify: it is read on Linux, where no font of the kit's stack is Apple's, so its widths say nothing of ciderui's letter-spacing; the browsers of verify are safari, ios, chrome`;
  for (const browser of ["chromium", "firefox"] as const) {
    assert.throws(() => recordNameOfRun(browser, "verify"), { message: `tracking: ${refusal(browser)}` });
    assert.throws(() => recordNameOfFile(`${browser}-verify.json`), {
      message: `reference/tracking/results/${browser}-verify.json: ${refusal(browser)}: take it out of the folder`,
    });
    assert.equal(recordNameOfRun(browser, "inter").name, `${browser}-inter`);
  }
  for (const browser of ["safari", "ios", "chrome"] as const) {
    assert.equal(recordNameOfRun(browser, "verify").name, `${browser}-verify`);
  }
  // a browser opened would add its own words, or its report, to these
  const probe = join(import.meta.dirname, "probe.ts");
  const ran = spawnSync(process.execPath, [probe, "run", "chromium", "verify"], { encoding: "utf8" });
  assert.deepEqual([ran.status, ran.stdout, ran.stderr], [1, "", `tracking: ${refusal("chromium")}\n`]);
});

test("a browser is refused where it is not read, before it is opened or an iPhone is made for it", () => {
  const inTheImage = (browser: string, mode: string): string =>
    `tracking: ${browser} is read in Playwright's image, whose browsers and fonts the records are of, and this is outside it: docker run --rm --ipc=host -v "$PWD:/src/ciderui" -w /src/ciderui ${image} node reference/tracking/probe.ts run ${browser} ${mode}`;
  const onMac = (browser: string, mode: string): string =>
    `tracking: ${browser} is read on macOS, whose system font is Apple's, and this is linux: on the Mac, node reference/tracking/probe.ts run ${browser} ${mode}`;
  for (const mode of ["measure", "verify", "inter"] as const) {
    for (const browser of ["safari", "ios", "chrome"] as const) {
      assert.equal(systemRefusal(browser, mode, "linux", true), onMac(browser, mode));
      assert.equal(systemRefusal(browser, mode, "darwin", false), undefined);
    }
    for (const browser of ["chromium", "firefox"] as const) {
      assert.equal(systemRefusal(browser, mode, "linux", true), undefined);
      assert.equal(systemRefusal(browser, mode, "linux", false), inTheImage(browser, mode));
      assert.equal(systemRefusal(browser, mode, "darwin", false), inTheImage(browser, mode));
    }
  }
  // a browser opened, or an iPhone asked of one-gate, would add its own words, or its report, to these
  const probe = join(import.meta.dirname, "probe.ts");
  const refused: [string, string][] = [
    ...(process.platform === "darwin" ? [] : ["safari", "ios", "chrome"]).map((one): [string, string] => [
      one,
      onMac(one, "measure"),
    ]),
    ...(inImage() ? [] : ["chromium", "firefox"]).map((one): [string, string] => [one, inTheImage(one, "measure")]),
  ];
  for (const [browser, refusal] of refused) {
    const ran = spawnSync(process.execPath, [probe, "run", browser, "measure"], { encoding: "utf8" });
    assert.deepEqual([ran.status, ran.stdout, ran.stderr], [1, "", `${refusal}\n`]);
  }
});

test("the probe's words name one step, and a word too many or a flag that is none is refused with the steps", () => {
  const record = recordNameOfRun("ios", "measure");
  assert.deepEqual(commandOf(["run", "ios", "measure"]), { kind: "run", record });
  assert.deepEqual(commandOf(["run", "ios", "measure", "--ios-device=A1"]), { kind: "run", record, device: "A1" });
  assert.deepEqual(commandOf(["analyze", "ios", "measure"]), { kind: "analyze", record });
  assert.deepEqual(commandOf(["derive"]), { kind: "derive" });
  assert.deepEqual(commandOf(["tables"]), { kind: "tables" });
  for (const words of [
    ["derive", "--dry-run"],
    ["run", "safari", "verify", "inter"],
    ["run", "safari", "verify", "--ios-device=A1"],
    ["analyze", "ios", "measure", "--ios-device=A1"],
    ["tables", "--ios-device=A1"],
    ["measure"],
    ["--ios-device=A1"],
  ]) {
    assert.throws(() => commandOf(words), {
      message: `"${words.join(" ")}" is no command: usage: node reference/tracking/probe.ts run|analyze <browser> <mode> | derive | tables`,
    });
  }
  assert.throws(() => commandOf([]), /^Error: no command is given: usage: /);
  assert.throws(
    () => commandOf(["run", "ios", "measure", "--ios-device=A1", "--ios-device=A2"]),
    /^Error: tracking: --ios-device=<udid> names the iPhone of an --ios run, which one-gate simulator gives it: it names one, and here are --ios-device=A1 and --ios-device=A2: run it without them$/,
  );
});

test("an iPhone's run is refused where its flag names no iPhone, and what is no mode before an iPhone is made for it", () => {
  const probe = join(import.meta.dirname, "probe.ts");
  const run = (...args: string[]): { status: number | null; stderr: string } =>
    spawnSync(process.execPath, [probe, "run", "ios", ...args], { encoding: "utf8" });
  const unnamed = run("measure", "--ios-device=");
  assert.match(
    unnamed.stderr,
    /^tracking: --ios-device=<udid> names the iPhone of an --ios run, .*without the flag\n$/,
  );
  assert.equal(unnamed.status, 1);
  const noMode = run("widths");
  assert.equal(noMode.stderr, "mode widths: one of measure, verify, inter\n");
  assert.equal(noMode.status, 1);
});

test("each mode gives its verdict and report", () => {
  const font = { stack, families: ["system-ui", stack] };
  const verified: Reading = {
    browser: "Safari",
    ua: "Safari/1.0",
    rows: [row({ size: 17, weight: 400, web: 500, fams: { "system-ui": 500.5, [stack]: 500.5 } })],
  };
  const cases = [
    {
      got: analysis("measure", "Safari", measured("Safari", 0.01), font),
      pass: false,
      line: "FAIL: system-ui off apple.com's cut by 0.003em or more somewhere",
    },
    {
      got: analysis("measure", "Safari", measured("Safari", 0.001), font),
      pass: true,
      line: "PASS: system-ui within 0.003em of apple.com's cut at every size",
    },
    {
      got: analysis("verify", "Safari", verified, font),
      pass: true,
      line: "PASS: the kit's font stack at ciderui's letter-spacing lands on apple.com's widths",
    },
    {
      got: analysis("inter", "Safari", interResult(-0.005, 0.001), font),
      pass: true,
      line: "worst |Δ| Inter at ciderui's letter-spacing: 0.0050em a character",
    },
  ];
  for (const { got, pass, line } of cases) {
    assert.equal(got.pass, pass, got.report);
    assert.ok(got.report.includes(line), got.report);
  }
});

test("the font stack is the kit's --cui-font after the three system names, on however many lines it is written", () => {
  const { stack: kit, families } = fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
  assert.ok(kit.startsWith("-apple-system, BlinkMacSystemFont, "), kit);
  assert.deepEqual(families, ["system-ui", "-apple-system", "BlinkMacSystemFont", kit]);
  assert.equal(fontStack(':root {\n  --cui-font:\n    -apple-system,\n    "A B";\n}').stack, '-apple-system, "A B"');
  assert.throws(() => fontStack(":root {}"), { message: "tokens.css: no --cui-font declaration" });
});

for (const { name, browser } of recordNames(resultsDir).filter(({ mode }) => mode === "verify")) {
  test(`results/${name}.json is judged at the stack tokens.css has`, () => {
    const font = fontStack(readFileSync(join(root, "styles", "tokens.css"), "utf8"));
    const { pass, report } = analysis("verify", `results/${name}.json`, load(resultsDir, name), font);
    assert.ok(pass, `results/${name}.json, by node reference/tracking/probe.ts analyze ${browser} verify:${report}`);
  });
}

test("a record is named by its browser and its mode, and a file of another name is refused", () => {
  assert.deepEqual(recordNameOfFile("ios-verify.json"), { name: "ios-verify", browser: "ios", mode: "verify" });
  assert.deepEqual(recordNameOfFile("chromium-inter.json"), {
    name: "chromium-inter",
    browser: "chromium",
    mode: "inter",
  });
  for (const file of ["edge-verify.json", "safari-verify.json.orig", "safari-tables.json", "verify.json"]) {
    assert.throws(() => recordNameOfFile(file), {
      message: `reference/tracking/results/${file}: not a record's name, <browser>-<mode>.json, the browser one of safari, ios, chrome, chromium, firefox and the mode one of measure, verify, inter: rename it, or take it out of the folder`,
    });
  }
});

test("measure reports each row against its cut and fails when one is off", () => {
  // the sample is 58 characters: 0.001em a character is 0.986px at 17px, 1.102px at 19px
  const got = analyze("Safari", {
    browser: "Safari",
    ua: "Safari/1.0",
    rows: [
      row({ size: 17, weight: 400, text: 500, display: 520, sys: 500.986 }),
      row({ size: 19, weight: 600, text: 500, display: 520, sys: 515.592 }),
      row({ size: 40, weight: 400, text: 500, display: 520, sys: 520 }),
    ],
  });
  assert.equal(got.pass, false);
  assert.equal(
    got.report,
    "\nSafari\nSafari/1.0\n" +
      "size weight cut      apple-ls  Δ(sys−cut)em  Δ(sys−Text)  Δ(sys−Display)  ok\n" +
      "  17    400 Text      -0.0220       +0.0010      +0.0010         -0.0193  yes\n" +
      "  19    600 Display   +0.0120       -0.0040      +0.0141         -0.0040  NO\n" +
      "  40    400 Display   +0.0000       +0.0000      +0.0086         +0.0000  yes\n" +
      "FAIL: system-ui off apple.com's cut by 0.003em or more somewhere\n",
  );
  // 2.088px over 58 characters at 12px is 0.003em a character, the tolerance itself
  assert.equal(
    analyze("Safari", { browser: "Safari", ua: "", rows: [row({ size: 12, weight: 400, sys: 2.088 })] }).pass,
    false,
  );
  const off = { browser: "Safari", ua: "", rows: [row({ size: 18, weight: 400 })] };
  assert.throws(() => analyze("Safari", off), { message: "tracking: no size 18 in the scale" });
  assert.throws(() => analyzeInter("Safari", off), { message: "tracking: no size 18 in the scale" });
});

test("verify reports each name's worst and passes on the stack's alone", () => {
  const kit = "-apple-system, Inter";
  // at 17px 0.001em a character is 0.986px; at 40px, 2.32px
  const got = analyzeVerify(
    "Chrome",
    {
      browser: "Chrome",
      ua: "Chrome/1.0",
      rows: [
        row({ size: 17, weight: 400, web: 500, fams: { "system-ui": 502.958, [kit]: 499.014 } }),
        row({ size: 40, weight: 600, web: 500, fams: { "system-ui": 500, [kit]: 500.464 } }),
      ],
    },
    kit,
    ["system-ui", kit],
  );
  assert.equal(got.pass, true);
  assert.equal(
    got.report,
    "\nChrome\nChrome/1.0\n" +
      "Δ(name at ciderui ls − apple.com cut at apple.com ls), em per character\n" +
      "size weight           system-ui           the stack\n" +
      "  17    400             +0.0030             -0.0010\n" +
      "  40    600             +0.0000             +0.0002\n" +
      "worst |Δ| system-ui: 0.0030em OUTSIDE 0.0015\n" +
      "worst |Δ| the stack (-apple-system, Inter): 0.0010em within 0.0015\n" +
      "PASS: the kit's font stack at ciderui's letter-spacing lands on apple.com's widths\n",
  );
  // 1.044px over 58 characters at 12px is 0.0015em a character, the tolerance itself
  const edge = analyzeVerify(
    "Chrome",
    { browser: "Chrome", ua: "", rows: [row({ size: 12, weight: 400, fams: { [kit]: 1.044 } })] },
    kit,
    [kit],
  );
  assert.equal(edge.pass, false);
  assert.ok(edge.report.includes("worst |Δ| the stack (-apple-system, Inter): 0.0015em OUTSIDE 0.0015\n"), edge.report);
});

test("inter reports Inter's distance and the letter-spacing it would need", () => {
  const got = analyzeInter("Safari", {
    browser: "Safari",
    ua: "Safari/1.0",
    rows: [
      row({ size: 17, weight: 400, web: 500, inter: 495.07, inter0: 501.972, web0: 500 }),
      row({ size: 40, weight: 600, web: 500, inter: 502.32, inter0: 495.36, web0: 500 }),
    ],
  });
  assert.equal(got.pass, true);
  assert.equal(
    got.report,
    "\nSafari\nSafari/1.0\n" +
      "size weight  Δ(Inter at ciderui ls − apple.com)  Inter alone: ls to land on apple.com\n" +
      "  17    400                            -0.0050                               -0.0240\n" +
      "  40    600                            +0.0010                               +0.0020\n" +
      "worst |Δ| Inter at ciderui's letter-spacing: 0.0050em a character\n",
  );
});

test("the page's arguments are written as its scripts read them", () => {
  assert.equal(
    JSON.stringify(
      tableArgument([
        { size: 12, em: -0.0105 },
        { size: 14, em: 0.5 },
      ]),
    ),
    `{"12":-0.0105,"14":0.5}`,
  );
  const got = JSON.stringify(scaleArgument());
  assert.ok(got.startsWith(`{"12":["Text",-0.01],"14":["Text",-0.016],`), got);
  assert.ok(got.endsWith(`,"96":["Display",-0.015]}`), got);
});

test("a record's widths are its mode's own, and one the page did not read is refused by its place and field", () => {
  const records = {
    measure: { size: 17, weight: 400, text: 500, display: 520, sys: 500 },
    verify: { size: 17, weight: 400, web: 500, fams: { "system-ui": 500, [stack]: 501 } },
    inter: { size: 17, weight: 400, web: 500, web0: 510, inter: 501, inter0: 511 },
  };
  const again = (mode: string): string => `mend ${mode}`;
  const parsed = (mode: keyof typeof records, ...rows: readonly unknown[]): Reading => {
    const record = recordNameOfRun("safari", mode);
    return parseReading({ browser: "Safari", ua: "Safari/1.0", rows }, record, ofRecord(record, again(mode)));
  };
  for (const mode of ["measure", "verify", "inter"] as const) {
    assert.deepEqual(parsed(mode, records[mode]), {
      browser: "Safari",
      ua: "Safari/1.0",
      rows: [row(records[mode])],
    });
    for (const field of Object.keys(records[mode]).filter((key) => key !== "size" && key !== "weight")) {
      const wanted = field === "fams" ? "an object of each font's width" : "a number above 0";
      for (const [value, found] of [
        [undefined, "not there"],
        [null, "null"],
        ["500", '"500"'],
        ...(field === "fams"
          ? ([
              [500, "500"],
              [{}, "{}"],
              [[500], "[500]"],
            ] as const)
          : ([[0, "0"]] as const)),
      ] as const) {
        assert.throws(() => parsed(mode, { ...records[mode], [field]: value }), {
          message: `reference/tracking/results/safari-${mode}.json: ${field} at 17px and 400 is ${found}, not ${wanted}: ${again(mode)}`,
        });
      }
    }
  }
  assert.throws(
    () =>
      parsed(
        "verify",
        { ...records.verify, fams: { "system-ui": null, [stack]: 501 } },
        { ...records.verify, weight: 600, web: null },
      ),
    {
      message: `reference/tracking/results/safari-verify.json: fams["system-ui"] at 17px and 400 is null, not a number above 0; web at 17px and 600 is null, not a number above 0: ${again("verify")}`,
    },
  );
  assert.throws(() => parsed("measure", { size: "17" }), {
    message: `reference/tracking/results/safari-measure.json: rows[0]'s size is "17" and its weight not there, where each is a number: ${again("measure")}`,
  });
  const record = recordNameOfRun("safari", "measure");
  assert.throws(() => parseReading({ browser: "Safari" }, record, ofRecord(record, again("measure"))), {
    message: `reference/tracking/results/safari-measure.json: no object with rows: ${again("measure")}`,
  });
});

test("a run's record is written over the one there was once it is checked, and one that load would refuse is not", (context) => {
  const dir = scratchDirectory(context, "ciderui-tracking-");
  const record = recordNameOfRun("safari", "inter");
  const date = "2026-12-22T16:12:50.703Z";
  const { ua, rows } = load(resultsDir, "safari-inter");
  const file = join(dir, "safari-inter.json");
  writeFileSync(file, "the record there was");
  const save = (got: unknown): ReturnType<typeof saveRun> => saveRun(record, "safari 27.2", date, got, tracking, dir);
  const [first, ...others] = rows;
  const at = "tracking: safari inter: what the page gave";
  const again =
    "nothing is written, and the record there was stands: read it again (node reference/tracking/probe.ts run safari inter)";
  for (const [got, refusal] of [
    [undefined, "is not there, no object"],
    [{ ua }, "no object with rows"],
    [{ ua, rows: [{ ...first, inter: null }, ...others] }, "inter at 12px and 400 is null, not a number above 0"],
    [{ ua, rows: others }, "and has no row at 12px and 400"],
    [{ ua, rows: rows.map((one) => ({ ...one, inter: one.inter0 })) }, "Inter's 12px and 400 at +0.0000em"],
  ] as const) {
    assert.throws(
      () => save(got),
      ({ message }: Error) =>
        message.startsWith(at) &&
        message.includes(refusal) &&
        message.endsWith(`: ${again}`) &&
        !message.includes("results/") &&
        !message.includes("damaged"),
      refusal,
    );
    assert.equal(readFileSync(file, "utf8"), "the record there was", refusal);
  }
  const { file: written, measured: read } = save({ ua, rows });
  assert.equal(written, file);
  assert.equal(readFileSync(file, "utf8"), recordText("safari 27.2", date, { ua, rows }));
  assert.deepEqual([read.browser, read.name, read.date, read.rows.length], ["safari 27.2", "safari-inter", date, 28]);
  // off apple.com's cut is what measure finds, and is written
  const off = { ua, rows: measured("Safari", 0.01).rows };
  const finding = saveRun(recordNameOfRun("safari", "measure"), "safari 27.2", date, off, tracking, dir);
  assert.equal(analyze("Safari", finding.measured).pass, false);
  assert.deepEqual(readdirSync(dir).toSorted(), ["safari-inter.json", "safari-measure.json"]);
});

test("a run's record is the browser, the date, then what the page handed back, indented one space", () => {
  const text = recordText("safari 27.2 on macOS 27.2", "2026-12-11T00:00:00.000Z", { ua: "UA", rows: [] });
  assert.equal(
    text,
    '{\n "browser": "safari 27.2 on macOS 27.2",\n "date": "2026-12-11T00:00:00.000Z",\n "ua": "UA",\n "rows": []\n}',
  );
});

for (const { name } of recordNames(resultsDir)) {
  test(`results/${name}.json is in the form recordText writes`, () => {
    const stored = readFileSync(join(resultsDir, `${name}.json`), "utf8");
    const { browser, date, ...got } = objectOf(JSON.parse(stored));
    assert.equal(
      stored,
      recordText(String(browser), String(date), got),
      `reference/tracking/results/${name}.json is not in the form a run writes it: its browser, its date, then what the page handed back, indented one space, with no newline at its end. A record is written by a run alone: git checkout reference/tracking/results/${name}.json, or read it again (node reference/tracking/probe.ts run ${name.replace("-", " ")})`,
    );
  });
}

function objectOf(value: unknown): Record<string, unknown> {
  assert.ok(
    typeof value === "object" && value !== null && !Array.isArray(value),
    `no object: ${JSON.stringify(value)}`,
  );
  return Object.fromEntries(Object.entries(value));
}

test("a browser is one of the five, named", () => {
  assert.equal(browserOf("safari"), "safari");
  assert.equal(browserOf("firefox"), "firefox");
  assert.throws(() => browserOf(undefined), { message: "no browser: one of safari, ios, chrome, chromium, firefox" });
  assert.throws(() => browserOf("edge"), { message: "browser edge: one of safari, ios, chrome, chromium, firefox" });
});
