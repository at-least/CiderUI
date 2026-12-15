// decision 102; without CIDERUI_PICTURES and CIDERUI_PICTURES_OUT it declares no test, so the gate does not run it
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, type Page, test } from "@playwright/test";
import { sweepDocument } from "../harness/document.ts";
import { environment } from "../harness/environment.ts";
import { settle } from "../harness/input.ts";
import { openDocument, playwrightDriver } from "../harness/page.ts";
import { type Example, framed, readExamples } from "../harness/parts.ts";
import { defaultHeight } from "../harness/plan.ts";
import { widths } from "../harness/want.ts";
import { pictureName, type Side } from "./verdict.ts";

const sidesDir = process.env[environment.pictures] ?? "";
const out = process.env[environment.picturesOut] ?? "";
const renames: unknown = JSON.parse(process.env[environment.picturesRenamed] ?? "{}");

async function picturesOf(browser: Browser, side: string, example: Example): Promise<Map<number, Buffer>> {
  const page = await openDocument(
    browser,
    sweepDocument(readFileSync(join(side, "dist", `${example.set}.css`), "utf8"), ""),
    { width: 1200, height: defaultHeight, touch: false, forcedColors: false, reducedMotion: false },
    undefined,
    join(side, "fonts"),
  );
  // a face loaded after the draw repaints only what it invalidates: under load a rounded corner at the window's edge
  // kept its first paint a shade off (2026-12-11, field/long at 1200px, 36 pictures in six browsers at once: two
  // distinct pictures with the faces loaded after, one with them loaded before)
  const failed = await page.evaluate(async () =>
    Promise.all([...document.fonts].map(async (face) => face.load().catch(() => face))).then(() =>
      [...document.fonts].filter((face) => face.status === "error").map((face) => `${face.family} ${face.weight}`),
    ),
  );
  if (failed.length > 0) {
    throw new Error(`font faces did not load: ${failed.join("; ")}`);
  }
  await page.evaluate((markup) => {
    document.body.innerHTML = markup;
  }, framed(example));
  const driver = playwrightDriver(page);
  const taken = new Map<number, Buffer>();
  for (const width of widths) {
    await page.setViewportSize({ width, height: defaultHeight });
    await settle(driver);
    taken.set(width, await page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" }));
  }
  await page.context().close();
  return taken;
}

async function differ({
  before,
  after,
}: {
  before: string;
  after: string;
}): Promise<{ differs: boolean; diff: string }> {
  const load = async (data: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        resolve(image);
      };
      image.onerror = () => {
        reject(new Error("a picture did not load"));
      };
      image.src = `data:image/png;base64,${data}`;
    });
  const pixels = (image: HTMLImageElement, width: number, height: number): Uint8ClampedArray => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) {
      throw new Error("no 2d canvas");
    }
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, width, height).data;
  };
  return Promise.all([load(before), load(after)]).then(([a, b]) => {
    const width = Math.max(a.width, b.width);
    const height = Math.max(a.height, b.height);
    const [pa, pb] = [pixels(a, width, height), pixels(b, width, height)];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) {
      throw new Error("no 2d canvas");
    }
    const diff = context.createImageData(width, height);
    let differs = a.width !== b.width || a.height !== b.height;
    for (let i = 0; i < pa.length; i += 4) {
      const same = [0, 1, 2, 3].every((c) => pa[i + c] === pb[i + c]);
      differs ||= !same;
      const gray = 255 - (255 - ((pb[i] ?? 0) + (pb[i + 1] ?? 0) + (pb[i + 2] ?? 0)) / 3) * 0.3;
      diff.data.set(same ? [gray, gray, gray, 255] : [255, 0, 0, 255], i);
    }
    context.putImageData(diff, 0, 0);
    return { differs, diff: canvas.toDataURL("image/png").slice("data:image/png;base64,".length) };
  });
}

async function compared(page: Page, before: Buffer, after: Buffer): Promise<{ differs: boolean; diff: Buffer }> {
  if (before.equals(after)) {
    return { differs: false, diff: Buffer.alloc(0) };
  }
  const read = await page.evaluate(differ, { before: before.toString("base64"), after: after.toString("base64") });
  return { differs: read.differs, diff: Buffer.from(read.diff, "base64") };
}

if (sidesDir !== "" && out !== "") {
  // a base part HEAD's message names renamed is paired with the part HEAD draws it as
  const headPart = (side: Side, part: string): string => {
    const renamedTo: unknown =
      side === "base" && typeof renames === "object" && renames !== null
        ? Object.entries(renames).find(([from]) => from === part)?.[1]
        : undefined;
    return typeof renamedTo === "string" ? renamedTo : part;
  };
  const examplesOf = (side: Side): Map<string, Example> => {
    const read = readExamples(join(sidesDir, side));
    const keyed = new Map(read.map((one) => [`${headPart(side, one.part)}/${one.id}`, one]));
    if (keyed.size !== read.length) {
      throw new Error(
        `the ${side}'s examples pair twice under one name: a Pictures-renamed: line folds a part onto an example id its target has`,
      );
    }
    return keyed;
  };
  const bySide = { base: examplesOf("base"), head: examplesOf("head") };
  const keys = [...new Set([...bySide.base.keys(), ...bySide.head.keys()])].toSorted();

  for (const key of keys) {
    test(`${key}: its pictures at the base and at HEAD`, async ({ browser, browserName }) => {
      if (browserName !== "chromium") {
        throw new Error("the pictures are Chromium's alone: npm run pictures runs --project=chromium");
      }
      const takenOn = async (side: Side): Promise<Map<number, Buffer>> => {
        const example = bySide[side].get(key);
        return example === undefined ? new Map<number, Buffer>() : picturesOf(browser, join(sidesDir, side), example);
      };
      const taken = { base: await takenOn("base"), head: await takenOn("head") };
      const page = await browser.newPage();
      const names: string[] = [];
      const changed: string[] = [];
      const [part = "", id = ""] = key.split("/");
      for (const width of widths) {
        const name = pictureName(part, id, width);
        names.push(name);
        const [before, after] = [taken.base.get(width), taken.head.get(width)];
        const file = join(out, "changed", `${part}-${id}-${String(width)}`);
        if (before === undefined || after === undefined) {
          changed.push(name);
          mkdirSync(join(out, "changed"), { recursive: true });
          writeFileSync(`${file}-${before === undefined ? "after" : "before"}.png`, before ?? after ?? Buffer.alloc(0));
          continue;
        }
        const { differs, diff } = await compared(page, before, after);
        if (differs) {
          changed.push(name);
          mkdirSync(join(out, "changed"), { recursive: true });
          writeFileSync(`${file}-before.png`, before);
          writeFileSync(`${file}-after.png`, after);
          writeFileSync(`${file}-diff.png`, diff);
        }
      }
      await page.close();
      mkdirSync(join(out, "manifest"), { recursive: true });
      writeFileSync(
        join(out, "manifest", `${part}--${id}.json`),
        JSON.stringify({
          compared: names,
          changed,
          base: taken.base.size,
          head: taken.head.size,
        }),
      );
    });
  }
}
