// A program that a test started, whose words and end the test waits for: each wait has a bound, and one that is over says
// what was waited for and what the program had printed
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";

export interface Watched {
  // what it has printed on both streams, but on one that is not piped
  readonly printed: () => string;
  // until it has printed the words; its end before them is an error
  readonly says: (words: string) => Promise<void>;
  // its exit status once it has ended, or null where a signal ended it
  readonly ends: () => Promise<number | null>;
}

// ms that a slow machine's start of node, and the longest a program under test gives itself, stay well under
const waitedAtMost = 60_000;

export function watch(program: ChildProcess, bound = waitedAtMost): Watched {
  let text = "";
  const waiting = new Set<() => void>();
  const keep = (chunk: Buffer): void => {
    text += chunk.toString();
    for (const look of waiting) {
      look();
    }
  };
  program.stdout?.on("data", keep);
  program.stderr?.on("data", keep);
  const closed = once(program, "close");
  const printed = (): string => (text === "" ? "it had printed nothing" : `it had printed:\n${text}`);
  const inTime = async <T>(what: string, wanted: Promise<T>): Promise<T> => {
    const over = new AbortController();
    try {
      return await Promise.race([
        wanted,
        setTimeout(bound, undefined, { signal: over.signal }).then(() => {
          throw new Error(`waited ${String(bound / 1000)}s for ${what}, which did not come: ${printed()}`);
        }),
      ]);
    } finally {
      over.abort();
    }
  };
  return {
    printed: () => text,
    says: async (words) => {
      const { promise, resolve } = Promise.withResolvers<undefined>();
      const look = (): void => {
        if (text.includes(words)) {
          resolve(undefined);
        }
      };
      waiting.add(look);
      look();
      try {
        await inTime(
          `the program's ${JSON.stringify(words)}`,
          Promise.race([
            promise,
            closed.then(() => {
              look();
              if (!text.includes(words)) {
                throw new Error(`the program ended before it said ${JSON.stringify(words)}: ${printed()}`);
              }
            }),
          ]),
        );
      } finally {
        waiting.delete(look);
      }
    },
    ends: async () => {
      await inTime("the program's end", closed);
      return program.exitCode;
    },
  };
}
