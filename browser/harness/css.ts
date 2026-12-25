// a comment, or a string, which may hold a comment's marks ("./parts/*/examples"), or an escape outside both, whose
// quote opens no string, as Tailwind's selectors have them (.content-\[\'a\'\])
const commentStringOrEscape = /\\[\s\S]|\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'/g;

export function withoutComments(css: string): string {
  return css.replaceAll(commentStringOrEscape, (found) => (found.startsWith("/*") ? "" : found));
}

// for a reader of braces and selectors, which a string's text is neither of
export function withoutCommentsAndStrings(css: string): string {
  return css.replaceAll(commentStringOrEscape, (found) => {
    if (found.startsWith("\\")) {
      return found;
    }
    return found.startsWith("/*") ? "" : '""';
  });
}
