/* Splits a line of page text at its marks. No imports: the browser bundle uses it too. */

/** Split a line of page text at its **words**, `code`, and [label](https://...) marks, for the template to render without raw HTML. */
export function splitMarks(line) {
  return line.split(/(\*\*.+?\*\*|`.+?`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/).filter(Boolean).map((part) => {
    if (part.startsWith("**")) return { tag: "b", text: part.slice(2, -2) };
    if (part.startsWith("`")) return { tag: "code", text: part.slice(1, -1) };
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
    if (link) return { tag: "a", text: link[1], href: link[2] };
    return { tag: null, text: part };
  });
}
