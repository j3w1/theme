import type { J3DocumentViewerPage } from "./metadata/document-viewer";
import { safeUrl } from "./primitives/url";

// Optional subpath: the only place that loads pdf.js (decision 295). J3DocumentViewer itself ships in the main entry
// and draws the pages it is given, so an app that shows no PDF never needs the peer.

export type { J3DocumentViewerBlock, J3DocumentViewerPage } from "./metadata/document-viewer";

/** The parts of pdfjs-dist this reader uses. */
export interface J3PdfjsLike {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(source: { url: string } | { data: Uint8Array }): {
    promise: Promise<{
      numPages: number;
      getPage(number: number): Promise<{ getTextContent(): Promise<{ items: readonly unknown[] }> }>;
    }>;
    destroy(): Promise<void>;
  };
}

export interface J3PdfReadOptions {
  /** Address of pdf.js's worker file, for example from import url from "pdfjs-dist/build/pdf.worker.min.mjs?url". */
  workerSrc?: string;
  /** Loads pdf.js; import("pdfjs-dist") when omitted. */
  loadPdfjs?: () => Promise<J3PdfjsLike>;
}

async function defaultLoadPdfjs(): Promise<J3PdfjsLike> {
  try {
    return (await import("pdfjs-dist")) as unknown as J3PdfjsLike;
  } catch (cause) {
    throw new Error("readPdfPages needs the optional peer dependency pdfjs-dist. Install it next to @j3w1/ui.", { cause });
  }
}

/** pdf.js gives runs of text and marks where a line ends. */
function linesOf(items: readonly unknown[]): string[] {
  let line = "";
  const lines: string[] = [];
  for (const item of items as { str?: unknown; hasEOL?: unknown }[]) {
    if (typeof item?.str !== "string") continue;
    line += item.str;
    if (item.hasEOL) {
      lines.push(line);
      line = "";
    }
  }
  return [...lines, line].map((text) => text.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/**
 * Reads a PDF's text into the pages J3DocumentViewer draws: the first line of each page becomes its heading and
 * thumbnail label, the rest one block. Pictures, fonts and layout are not kept, and a scanned page without text comes
 * back with no block. Accepts the file's bytes or a URL that passes the kit's link rule; rejects any other URL.
 */
export async function readPdfPages(
  source: string | URL | ArrayBuffer | Uint8Array,
  options: J3PdfReadOptions = {},
): Promise<J3DocumentViewerPage[]> {
  let input: { url: string } | { data: Uint8Array };
  if (typeof source === "string" || source instanceof URL) {
    const url = safeUrl(String(source));
    if (!url) throw new TypeError("readPdfPages: this URL is not allowed.");
    input = { url };
  } else {
    // pdf.js hands the bytes to its worker, which would empty the caller's buffer, so it gets a copy.
    input = { data: new Uint8Array(source).slice() };
  }
  const pdfjs = await (options.loadPdfjs ?? defaultLoadPdfjs)();
  if (options.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = options.workerSrc;
  const task = pdfjs.getDocument(input);
  try {
    const file = await task.promise;
    const pages: J3DocumentViewerPage[] = [];
    for (let page = 1; page <= file.numPages; page += 1) {
      const [first, ...lines] = linesOf((await (await file.getPage(page)).getTextContent()).items);
      pages.push({
        page,
        label: first ?? `Page ${page}`,
        header: first ?? `Page ${page}`,
        blocks: lines.length ? [{ lines }] : [],
        footer: `Page ${page} of ${file.numPages}`,
      });
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
