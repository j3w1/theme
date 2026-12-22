// J3Lightbox against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 7: Fit view (100%) and Zoomed (200%) in #states, shown open and inline (decision 48).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.j3-lightbox-frame`;
const kit = "#parity-at > .j3-lightbox";
const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="270" viewBox="0 0 360 270"><rect width="360" height="270" fill="#0d0707"/><g fill="none" stroke="#e99499" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M80 92 180 48 280 92 180 136Z"/><path d="M80 92V188L180 232V136"/><path d="M280 92V188L180 232"/></g><g fill="none" stroke="#b06f73" stroke-width="2"><path d="M130 70 230 114V150"/><path d="M98 146 148 168V196L98 174Z"/></g></svg>')}`;

export default {
  id: "j3lightbox",
  route: "/components/j3lightbox/",
  v138: { hash: "j3lightbox" },
  kit: {
    fixture: "/tests/browser/parity-image-viewer.ts",
    component: "J3Lightbox",
    width: "container",
    props: { open: true, title: "Parcel preview", alt: "Parcel outline", src, index: 0, total: 3, stage: "lightbox-state" },
  },
  parts: {
    root: ":scope",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    view: ".j3-lightbox-view",
    previous: ":is(.j3-lightbox-step.previous, .j3-lightbox-step--previous)",
    next: ":is(.j3-lightbox-step.next, .j3-lightbox-step--next)",
    footer: ":scope > div > footer",
    caption: ".j3-lightbox-caption",
    name: ".j3-lightbox-caption > strong",
  },
  states: {
    fit: { inventory: "Fit view (100%)", drive: "rest", v138: unit(1), kit, props: {} },
    zoomed: { inventory: "Zoomed (200%)", drive: "rest", v138: unit(2), kit, props: { zoomed: true } },
  },
  allow: [],
};
