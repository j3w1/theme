# Documents and media

## doc.viewers

**Rule:** The Documents kit holds J3FileBrowser, J3DocumentGallery, J3DocumentCard, J3Thumbnail,
J3DocumentViewer (PDF), J3ImageViewer, J3Lightbox, J3SheetViewer, J3TextViewer, J3RemoteFrame and
J3BarcodeLabel. In J3ImageViewer, J3Lightbox and J3DocumentViewer the wheel zooms around the pointer (with
Ctrl in J3DocumentViewer), buttons and keys zoom around the middle, a drag pans exactly with the captured
pointer and glides briefly (values in `shell.drag-capture`), and pinch works; double-click toggles fit and 100
% (200 % when the two are equal). Switching images uses fit + a short crossfade, never a zoom animation.
Previous and next turn off at the ends. Viewers with a keyboard sheet open it on "?"; J3DocumentViewer takes
deep links; J3ImageViewer loads the neighbours of the current picture ahead. J3Lightbox docs show it open.

**Why:** viewers must feel as direct as the system photo app.

**Do / Don't:** Do pan exactly with the pointer. Don't fling after a pause.

**Check:** `browser/image-viewer.spec.mjs`, `browser/text-viewer.spec.mjs`, `ui/viewer-motion.test.ts`.

## doc.sheet

**Rule:** J3SheetViewer selects like a spreadsheet: drag, Shift and Ctrl/⌘ ranges, row and column headers,
select all; the active cell keeps its own ring inside the selection; a count/sum/average line; copy as TSV;
spreadsheet keys (Tab and Enter move, Ctrl+arrows jump to the sheet's edge, Home/End); frozen header row and
first column; a row-number column at least 38 px wide; numbers right-aligned in tabular figures; zebra rows
from 6 rows (frozen columns keep their own fill). Rows come from the app.

**Why:** people expect spreadsheet selection in a sheet.

**Do / Don't:** Do copy as TSV. Don't parse files in the core package.

**Check:** the sheet viewer's unit and browser tests.

## doc.pdf

**Rule:** Real PDFs are read through the optional `@j3w1/ui/documents` subpath (pdf.js, Apache-2.0, an
optional peer). The core package shows the pages and rows the app passes in and adds no runtime dependency.

**Why:** most apps never need a PDF engine.

**Do / Don't:** Do import the subpath only where PDFs are shown. Don't bundle pdf.js in the core.

**Check:** `tests/bundle-budget.test.js`, `tests/package-modules.test.js`.

## doc.file-browser-barcode

**Rule:** J3FileBrowser is a J3Tree beside a pane that shows the selected file; with `explorer` it follows the
Windows 11 File Explorer structure (tabs with +, Back/Forward/Up/Refresh, breadcrumb address bar, command bar,
navigation pane that hides when narrow, sortable details view with 26 px rows, groups the app names, status
bar) in j3w1 colours: black tab, light title, thin red frame. J3BarcodeLabel follows the printed carton
label's layout, checks its fields (CODE128 text by default, an app pattern optional, a name or category where
the kind needs one) and renders real barcodes with the kit's own CODE128 encoder, which follows JsBarcode;
examples use invented SKUs.

**Why:** familiar file layouts and print-accurate labels.

**Do / Don't:** Do validate with the app's pattern when given. Don't change the label font.

**Check:** `browser/file-browser.spec.mjs`, `browser/barcode.spec.mjs`, `ui/barcode.test.ts`.

## doc.remote-frame

**Rule:** J3RemoteFrame shows a live remote device: an optional phone or desktop frame, connection and quality
status, latency while connected, a compact toolbar, and five states: connected, connecting (a soft pulse with
`--progress-slide`), paused, lost and disconnected ("Ready to connect", with Connect available).

**Why:** remote sessions need their state in view.

**Do / Don't:** Do show latency beside the status. Don't hide the lost state behind a toast.

**Check:** `browser/remote-frame.spec.mjs`.
