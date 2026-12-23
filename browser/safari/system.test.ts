// What the Safari run says off the Mac, which safari.test.ts, macOS's own, never sees.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";

// on a Mac the program would take the screen and read every look table
const onMac = process.platform === "darwin" && "the program is refused on another system than macOS alone";

test("npm run safari is refused off the Mac, before the screen's lock or an iPhone is asked for", {
  skip: onMac,
}, () => {
  for (const args of [[], ["--mac"], ["--ios", "pill-button"]]) {
    const ran = spawnSync(process.execPath, [join(root, "scripts", "safari.ts"), ...args], { encoding: "utf8" });
    const command = ["npm run safari", ...(args.length > 0 ? ["--", ...args] : [])].join(" ");
    assert.deepEqual(
      [ran.status, ran.stdout, ran.stderr],
      [
        1,
        "",
        `safari: Safari is read on macOS alone, on the Mac and on an iPhone's simulator, and this is ${process.platform}: on the Mac, ${command}\n`,
      ],
    );
  }
});
