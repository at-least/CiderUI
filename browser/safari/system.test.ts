// What the Safari run refuses before it reaches the Mac's screen, which safari.test.ts, macOS's own, never sees.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../harness/parts.ts";

const safari = (...args: string[]): { status: number | null; stdout: string; stderr: string } => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(root, "scripts", "safari.ts"), ...args], {
    encoding: "utf8",
  });
  return { status, stdout, stderr };
};

test("npm run safari refuses a name of no part before anything else, on the Mac and off it, for the iPhone's run too", () => {
  for (const args of [["nosuch"], ["--ios", "pill-button", "nosuch"], ["--mac", "nosuch"]]) {
    const ran = safari(...args);
    assert.deepEqual(
      ran,
      {
        status: 1,
        stdout: "",
        stderr:
          "safari: no part nosuch: a part is a directory of components/site, components/console or, the Zola theme's, browser/zola\n",
      },
      `npm run safari -- ${args.join(" ")}`,
    );
  }
});

// on a Mac the program would take the screen and read every look table
const onMac = process.platform === "darwin" && "the program is refused on another system than macOS alone";

test("npm run safari is refused off the Mac, before the screen's lock or an iPhone is asked for", {
  skip: onMac,
}, () => {
  for (const args of [[], ["--mac"], ["--ios", "pill-button"]]) {
    const ran = safari(...args);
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
