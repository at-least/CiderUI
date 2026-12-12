// Each rule is a difference read between the engines the looks run in.
// WebKit prints a color function's parts to six decimals where Chromium prints the shortest (oklch(0.542 0.162
// 251.899994) for oklch(0.542 0.162 251.9)): both sides are rounded to three.
const colorFunction = /^(oklch|oklab|lab|lch|color)\(([^)]*)\)$/;
const longDecimal = /-?\d+\.\d{3,}/g;

function round3(part: string): string {
  return String(Math.round(Number(part) * 1000) / 1000);
}

// WebKit names a family unquoted that Chromium quotes ("Helvetica Neue")
function family(value: string): string {
  return value.replaceAll('"', "");
}

// WebKit names a left-to-right page's text-align: start by its side (left), where Chromium keeps start; every page
// the kit's examples are drawn on is left to right
const sides: Readonly<Record<string, string>> = { start: "left" };

export function normalize(prop: string, value: string): string {
  if (prop === "font-family") {
    return family(value);
  }
  if (prop === "text-align") {
    return sides[value] ?? value;
  }
  const match = colorFunction.exec(value);
  if (match === null) {
    return value;
  }
  const [, name = "", parts = ""] = match;
  return `${name}(${parts.replace(longDecimal, round3)})`;
}

const pixels = /^(-?[\d.]+)px$/;

// a length is its want within a thirty-second of a pixel: apple.com's records carry its fonts' fractions (18.0008px
// for the kit's 18px)
const lengthTolerance = 1 / 32;

function nearLength(a: string, b: string): boolean {
  const [readPx, wantPx] = [pixels.exec(a)?.[1], pixels.exec(b)?.[1]];
  if (readPx === undefined || wantPx === undefined) {
    return false;
  }
  return Math.abs(Number(readPx) - Number(wantPx)) <= lengthTolerance;
}

// a list of lengths (a grid's tracks) is its want length by length: WebKit prints 76.828125px where Chromium prints
// 76.8281px
export function same(prop: string, read: string, want: string): boolean {
  const [a, b] = [normalize(prop, read), normalize(prop, want)];
  if (a === b) {
    return true;
  }
  const [readParts, wantParts] = [a.split(" "), b.split(" ")];
  return (
    readParts.length === wantParts.length &&
    readParts.every((part, i) => part === wantParts[i] || nearLength(part, wantParts[i] ?? ""))
  );
}
