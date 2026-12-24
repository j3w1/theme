/* Splits a line of page text at its marks. No imports: the browser bundle uses it too. */

/** Split a line of page text at its **words** and `code` marks, for the template to render without raw HTML. */
export function splitMarks(line) {
  return line.split(/(\*\*.+?\*\*|`.+?`)/).filter(Boolean).map((part) =>
    part.startsWith("**") ? { tag: "b", text: part.slice(2, -2) }
      : part.startsWith("`") ? { tag: "code", text: part.slice(1, -1) }
        : { tag: null, text: part });
}
