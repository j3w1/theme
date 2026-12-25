import type { J3DocumentViewerPage } from "../metadata/document-viewer";

/** A page with every part present, whatever the app passed. */
export interface DocumentPage {
  number: string;
  label: string;
  header: string;
  ref: string;
  blocks: { title: string; lines: string[] }[];
  footer: string;
}

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The pages to draw. Anything that is not a page is left out, and a missing or untyped part becomes empty text. */
export function documentPages(value: readonly J3DocumentViewerPage[] | undefined): DocumentPage[] {
  return list(value)
    .filter((page): page is J3DocumentViewerPage => page !== null && typeof page === "object")
    .map((page, index) => ({
      number: text(page.page) || String(index + 1),
      label: text(page.label),
      header: text(page.header),
      ref: text(page.ref),
      blocks: list(page.blocks)
        .filter((block): block is Record<string, unknown> => block !== null && typeof block === "object")
        .map((block) => ({ title: text(block.title), lines: list(block.lines).map(text) })),
      footer: text(page.footer),
    }));
}

/** The page's text without its small print, one line each (v1.38 pageText). */
export const pageLines = (page: DocumentPage): string[] =>
  [page.header, page.ref, ...page.blocks.flatMap((block) => [block.title, ...block.lines])].filter(Boolean);

// The PDF's one built-in font, Courier at 10 pt, is 6 pt wide a letter: 88 letters and 52 lines fit a Letter page.
const COLUMNS = 88;
const ROWS = 52;
// WinAnsi 0x80 to 0x9f; the rest of that encoding is Latin-1. "?" marks its five unused codes.
const WIN_ANSI = "€?‚ƒ„…†‡ˆ‰Š‹Œ?Ž??‘’“”•–—˜™š›œ?žŸ";

function winAnsi(value: string): string {
  let out = "";
  for (const letter of value.normalize("NFC")) {
    const code = letter.codePointAt(0)!;
    const high = letter === "?" ? -1 : WIN_ANSI.indexOf(letter);
    if (high >= 0) out += String.fromCharCode(0x80 + high);
    else if (code < 0x20) out += " ";
    else out += (code < 0x7f || (code >= 0xa0 && code <= 0xff)) ? letter : "?";
  }
  return out;
}

function wrap(line: string): string[] {
  const rows: string[] = [];
  let rest = winAnsi(line).trimEnd();
  while (rest.length > COLUMNS) {
    const space = rest.lastIndexOf(" ", COLUMNS);
    const at = space > 0 ? space : COLUMNS;
    rows.push(rest.slice(0, at));
    rest = rest.slice(at).trimStart();
  }
  return [...rows, rest];
}

/**
 * A plain-text PDF of the pages (v1.38 buildMinimalPdf, which kept only the first 48 lines). Each document page starts a
 * new sheet and long pages run on. The font covers Western European text; other characters print as "?".
 */
export function documentPdf(title: string, pages: readonly DocumentPage[]): Uint8Array<ArrayBuffer> {
  const sheets: string[][] = [];
  pages.forEach((page, index) => {
    const rows = [...(index ? [] : [text(title), ""]), ...pageLines(page), "", page.footer].flatMap(wrap);
    while (rows.length && !rows.at(-1)) rows.pop();
    do sheets.push(rows.splice(0, ROWS)); while (rows.length);
  });
  const kids = sheets.map((_, index) => `${4 + index * 2} 0 R`).join(" ");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${sheets.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
    ...sheets.flatMap((rows, index) => {
      const shown = rows.map((row) => `(${row.replace(/[\\()]/g, "\\$&")}) Tj T*`).join("\n");
      const stream = `BT /F1 10 Tf 40 760 Td 14 TL\n${shown}\nET`;
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${5 + index * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      ];
    }),
  ];
  let file = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const at = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const start = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const at of offsets) file += `${String(at).padStart(10, "0")} 00000 n \n`;
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Uint8Array.from(file, (letter) => letter.charCodeAt(0));
}
