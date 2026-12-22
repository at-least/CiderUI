// a script's words past those it takes are refused before it does anything
export function refuseWords(words: readonly string[], call: string): void {
  const [first] = words;
  if (first !== undefined) {
    throw new Error(`no word ${first} is known: call ${call}`);
  }
}
