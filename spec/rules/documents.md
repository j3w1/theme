# Documents and media

## doc.viewers

**Rule:** The Documents kit holds J3FileBrowser, J3DocumentGallery, J3DocumentCard, J3Thumbnail,
J3DocumentViewer (PDF), J3ImageViewer, J3Lightbox, J3SheetViewer, J3TextViewer, J3RemoteFrame and
J3BarcodeLabel. Viewers zoom around the pointer, pan exactly with the captured pointer, glide briefly after a
drag (values in `shell.drag-capture`), and support pinch, a keyboard "?" sheet and deep links; switching
images uses fit + a short crossfade, never a zoom animation; arrows never lock at the ends; double-click
toggles fit/100 %; neighbours preload. J3Lightbox docs show it open.

**Why:** viewers must feel as direct as the system photo app.

**Do / Don't:** Do pan exactly with the pointer. Don't fling after a pause.

**Check:** `browser/image-viewer.spec.mjs`, `browser/text-viewer.spec.mjs`, `ui/viewer-motion.test.ts`.

## doc.sheet

**Rule:** J3SheetViewer selects like a spreadsheet: drag, Shift and Ctrl/⌘ ranges, row and column headers,
select all; the active cell keeps its own ring inside the selection; a count/sum/average line; copy as TSV;
spreadsheet keys (Tab and Enter move, Ctrl+arrows jump to the data edge, Home/End); frozen header row and
first column; a 38 px row-number column; numbers right-aligned in tabular figures; zebra rows from 6 rows.
Rows come from the app.

**Why:** people expect spreadsheet selection in a sheet.

**Do / Don't:** Do copy as TSV. Don't parse files in the core package.

**Check:** `browser/sheet-filter.spec.mjs` and the sheet viewer's browser test.

## doc.pdf

**Rule:** Real PDFs are read through the optional `@j3w1/ui/documents` subpath (pdf.js, Apache-2.0, an
optional peer). The core package shows the pages and rows the app passes in and adds no runtime dependency.

**Why:** most apps never need a PDF engine.

**Do / Don't:** Do import the subpath only where PDFs are shown. Don't bundle pdf.js in the core.

**Check:** `tests/bundle-budget.test.js`, `tests/package-modules.test.js`.

## doc.file-browser-barcode

**Rule:** J3FileBrowser follows the Windows 11 File Explorer structure (tabs with +, Back/Forward/Up/Refresh,
breadcrumb address bar, command bar, navigation pane, sortable details view with 26 px rows, date groups,
status bar) in j3w1 colours: black tab, light title, thin red frame. J3BarcodeLabel matches the printed carton
label layout exactly, validates generically (CODE128 text by default, an app pattern optional) and renders
real barcodes with the kit's own CODE128 encoder, which follows JsBarcode; examples use invented SKUs.

**Why:** familiar file layouts and print-accurate labels.

**Do / Don't:** Do validate with the app's pattern when given. Don't change the label font.

**Check:** `browser/file-browser.spec.mjs`, `browser/barcode.spec.mjs`, `ui/barcode.test.ts`.

## doc.remote-frame

**Rule:** J3RemoteFrame shows a live remote device: a device frame, connection and quality status with
latency, a compact toolbar, and five states: connected, connecting (a soft pulse with `--progress-slide`),
paused, lost and disconnected ("Ready to connect", with Connect available).

**Why:** remote sessions need their state in view.

**Do / Don't:** Do show latency beside the status. Don't hide the lost state behind a toast.

**Check:** `browser/remote-frame.spec.mjs`.
