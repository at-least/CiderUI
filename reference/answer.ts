// What a page's address answered, asked by every probe that opens a page before it reads it: a browser throws for no
// error page and for no redirect, and a probe that adds its own markup reads either as the page.
import { numberAt, objectAt, textAt } from "./records.ts";

export interface Answer {
  // undefined for an address that asks no server (data:)
  readonly status: number | undefined;
  readonly url: string;
}

// an address without its query, its fragment and what signs in to it; one of no host (about:blank, data:) has no "//"
export function place(address: string): string {
  const url = new URL(address);
  url.search = "";
  url.hash = "";
  url.username = "";
  url.password = "";
  return url.href;
}

export interface Asked {
  readonly url: string;
  // the whole address, without its query, that the site sends url to on purpose
  readonly endsAt?: RegExp;
  // what to do about a page that is another one than asked for, given its address
  readonly mend: (reached: string) => string;
  // an address as it may be printed
  readonly shown?: (address: string) => string;
}

export function wrongAnswer(name: string, asked: Asked, answer: Answer): string | undefined {
  const shown = asked.shown ?? ((address: string): string => address);
  const url = shown(asked.url);
  if (answer.status !== undefined && (answer.status < 200 || answer.status > 299)) {
    return `${name}: ${url} answered ${String(answer.status)}: nothing is read or written`;
  }
  const reached = place(answer.url);
  return (asked.endsAt?.test(reached) ?? reached === place(asked.url))
    ? undefined
    : `${name}: ${url} was sent to ${shown(reached)}: nothing is read or written: ${asked.mend(shown(reached))}`;
}

// an endsAt of one address, as it is written in a spec
export function endsAtText(address: string): string {
  return `endsAt: ${String(new RegExp(`^${address.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}$`))}`;
}

// Safari tells no status of a load, over WebDriver or to the page, so the page asks its own address for one again
export const answerInPage = "fetch(location.href).then((again) => ({ status: again.status, url: location.href }))";

export function answerOf(value: unknown, name: string): Answer {
  const { status, url } = objectAt(value, `${name}: the page's answer`);
  return { status: numberAt(status, `${name}: the answer's status`), url: textAt(url, `${name}: the answer's url`) };
}
