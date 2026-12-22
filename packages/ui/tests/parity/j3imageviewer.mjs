// J3ImageViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 6: Gallery · fit mode, Loading and Error in #states, with the inventory's exact items.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-img-viewer`;
const image = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const kit = "#parity-at > .j3-image-viewer";

const items = [
  {
    id: "img-1",
    title: "Carton lot HL-14 · Bay 4 intake",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
  <rect width="640" height="420" fill="#0d0707"/>
  <rect x="28" y="24" width="584" height="372" fill="#0d0707" stroke="#482b2b" stroke-width="2"/>
  <g stroke="#e99499" stroke-width="2" fill="none" stroke-linejoin="round">
    <path d="M120 140L320 68L520 140L320 212Z"/>
    <path d="M120 140V304L320 376V212"/>
    <path d="M520 140V304L320 376"/>
    <path d="M220 104L420 176V250" stroke="#b06f73"/>
  </g>
  <rect x="148" y="218" width="110" height="54" fill="#000" stroke="#f73f35" stroke-width="1.5"/>
  <text x="160" y="240" fill="#f4eeee" font-family="monospace" font-size="13" font-weight="700">LOT HL-14</text>
  <text x="160" y="258" fill="#82d9a0" font-family="monospace" font-size="11">42 CARTONS</text>
  <text x="48" y="54" fill="#ffa2a7" font-family="monospace" font-size="12">WAREHOUSE INTAKE · BAY 4 · 14:02</text>
</svg>`),
    alt: "Warehouse carton lot HL-14 outline with 42 cartons tag",
    meta: {"Dimensions": "1,920 × 1,260 px", "Size": "318 KB", "Format": "JPG (simulated)", "Captured": "Dec 14 · 14:02", "Source": "North Pier Bay 4", "Redaction": "None required"},
  },
  {
    id: "img-2",
    title: "Receipt R12 · Bank credit slip",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="26" y="14" width="268" height="172" fill="#0d0707" stroke="#482b2b"/>
  <rect x="40" y="28" width="110" height="7" fill="#f4eeee"/>
  <rect x="40" y="44" width="240" height="1" fill="#241414"/>
  <g fill="#241414">
    <rect x="40" y="56" width="76" height="16"/><rect x="122" y="56" width="158" height="16"/>
    <rect x="40" y="78" width="76" height="16"/><rect x="122" y="78" width="158" height="16"/>
    <rect x="40" y="100" width="76" height="16"/><rect x="122" y="100" width="158" height="16"/>
  </g>
  <rect x="130" y="61" width="90" height="5" fill="#ffa2a7" opacity="0.75"/>
  <rect x="130" y="83" width="118" height="5" fill="#82d9a0" opacity="0.85"/>
  <rect x="130" y="105" width="72" height="5" fill="#f4eeee" opacity="0.7"/>
  <circle cx="242" cy="148" r="20" fill="none" stroke="#82d9a0" stroke-width="1.5" opacity="0.75"/>
  <path d="M234 148l5 5 11-11" fill="none" stroke="#82d9a0" stroke-width="2" stroke-linecap="round"/>
</svg>`),
    alt: "Incoming bank credit slip preview for Bramblequay Freight Ltd",
    meta: {"Dimensions": "1,600 × 1,000 px", "Size": "214 KB", "Format": "PNG (simulated)", "Captured": "Dec 14 · 14:08", "Source": "Coralbay Sample Bank", "Redaction": "Account masked •••• 9034"},
  },
  {
    id: "img-3",
    title: "Settlement summary · Cover page",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="34" y="16" width="252" height="168" fill="#160b0b" stroke="#482b2b" stroke-width="1"/>
  <rect x="50" y="30" width="96" height="8" rx="1" fill="#f4eeee"/>
  <rect x="210" y="30" width="58" height="8" rx="1" fill="#f73f35" opacity="0.75"/>
  <rect x="50" y="48" width="218" height="2" fill="#482b2b"/>
  <rect x="50" y="60" width="140" height="6" rx="1" fill="#ffa2a7" opacity="0.7"/>
  <rect x="50" y="74" width="180" height="5" rx="1" fill="#b06f73" opacity="0.6"/>
  <rect x="50" y="92" width="218" height="28" fill="#0d0707" stroke="#241414"/>
  <rect x="60" y="102" width="84" height="6" rx="1" fill="#82d9a0" opacity="0.8"/>
  <rect x="196" y="102" width="60" height="6" rx="1" fill="#f4eeee" opacity="0.85"/>
  <rect x="50" y="132" width="120" height="5" rx="1" fill="#b06f73" opacity="0.5"/>
  <rect x="50" y="146" width="160" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
  <rect x="50" y="160" width="92" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
</svg>`),
    alt: "Settlement summary cover page preview",
    meta: {"Dimensions": "1,240 × 1,754 px", "Size": "186 KB", "Format": "PNG preview", "Captured": "Dec 14 · 13:55", "Source": "Case HL-2026-14", "Redaction": "Safe preview"},
  },
];

export default {
  id: "j3imageviewer",
  route: "/components/j3imageviewer/",
  v138: { hash: "j3imageviewer" },
  kit: {
    fixture: "/tests/browser/parity-image-viewer.ts",
    component: "J3ImageViewer",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.dv-bar, .j3-image-viewer-bar)",
    title: ":is(.dv-title, .j3-image-viewer-title)",
    count: ":is(.dv-page-count, .j3-image-viewer-count)",
    zoom: ":is(.dv-zoom-val, .j3-image-viewer-zoom)",
    fit: ":is(.dv-bar .dv-group:last-child > button:nth-of-type(4), .j3-image-viewer-tools > button:nth-of-type(4))",
    stage: ":is(.iv-stage, .j3-image-viewer-stage)",
    image: ":is(.iv-img, .j3-image-viewer-image)",
    next: ":is(.iv-nav.next, .j3-image-viewer-nav--next)",
    strip: ":scope > :is(.iv-strip-scroll, .j3-image-viewer-strip)",
    thumbnail: ":is(.iv-strip-btn, .j3-image-viewer-thumb):first-child",
    error: ":is(.j3-notice.error, .j3-error-state)",
  },
  states: {
    gallery: { inventory: "Gallery · fit mode", drive: "rest", v138: unit(1), kit, props: { items, modelValue: 0 } },
    loading: { inventory: "Loading", drive: "rest", v138: unit(2), kit, props: { loading: true } },
    error: { inventory: "Error", drive: "rest", v138: unit(3), kit, props: { error: "Image failed to decode." } },
  },
  allow: [],
};
