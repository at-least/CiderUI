// a script's words past those it takes are refused before it does anything
export function refuseWords(words: readonly string[], call: string): void {
  const [first] = words;
  if (first !== undefined) {
    throw new Error(`no word ${first} is known: call ${call}`);
  }
}

// words that make none of a program's commands, given back with those it has
export function noCommand(words: readonly string[], usage: string): Error {
  return new Error(`${words.length === 0 ? "no command is given" : `"${words.join(" ")}" is no command`}: ${usage}`);
}
