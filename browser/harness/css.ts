// a comment, or a string, which may hold a comment's marks ("./parts/*/examples")
const commentOrString = /\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'/g;

export function withoutComments(css: string): string {
  return css.replaceAll(commentOrString, (found) => (found.startsWith("/*") ? "" : found));
}

// for a reader of braces and selectors, which a string's text is neither of
export function withoutCommentsAndStrings(css: string): string {
  return css.replaceAll(commentOrString, (found) => (found.startsWith("/*") ? "" : '""'));
}
