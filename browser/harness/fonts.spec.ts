import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { open } from "./page.ts";
import { root } from "./parts.ts";

test("every face of fonts/ loads from the kit's fonts, through page.ts's route", async ({ browser }) => {
  const example = readFileSync(join(root, "components", "site", "pill-button", "examples", "default.html"), "utf8");
  const page = await open(
    browser,
    "site",
    { example, dark: false, lang: "en" },
    { width: 390, height: 800, touch: false, forcedColors: false, reducedMotion: false },
  );
  const faces = await page.evaluate(async () => {
    const all = [...document.fonts];
    const settled = await Promise.allSettled(all.map(async (face) => face.load()));
    return all.map((face, i) => ({
      face: [face.family, face.style, face.weight, face.unicodeRange].join(" "),
      status: settled[i]?.status ?? "missing",
    }));
  });
  expect(faces.filter(({ status }) => status !== "fulfilled")).toEqual([]);
  expect(faces.length).toBe(readdirSync(join(root, "fonts")).filter((file) => file.endsWith(".woff2")).length);
  await page.context().close();
});
