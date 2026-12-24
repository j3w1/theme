// J3AppBar with v1.38's full sample from its Shell gallery page (#gallery-shell), for scripts/tooling/parity.mjs
// (docs/ci.md). A267: only the bar is compared, not the page, once at 412 px and once at 384 px. Each state's own
// "fit" part exists only when both bars settled on that layout, so another layout on either side fails the capture.
const sample = {
  drive: "rest",
  v138: '.specimen[data-specimen="J3AppBar"] > .spec-live > .usage-spec > .j3-app-bar',
  kit: "#parity-app-bar",
};
const at = (width, ruling = "A267") => ({ width, ruling });
const fit = level => ({ fit: `:is(.j3-bar, .j3-app-bar-row)[data-fit="${level}"]` });

export default {
  id: "j3appbar-gallery",
  route: "/components/j3appbar/",
  v138: { hash: "gallery-shell" },
  kit: {
    fixture: "/tests/browser/parity-appbar.ts",
    component: "J3AppBar",
    width: "container",
    props: { id: "parity-app-bar", brand: "Workspace", gallery: true },
  },
  parts: {
    root: ":scope",
    end: ":scope > .j3-bar > .j3-bar-end, :scope > .j3-app-bar-chrome > .j3-app-bar-row > .j3-app-bar-end",
  },
  states: {
    more: { ...sample, inventory: "Full sample at 412 px (data-fit more)", at: at(412), parts: fit("more") },
    dense: { ...sample, inventory: "Full sample at 384 px (data-fit dense)", at: at(384, "A274"), parts: fit("dense") },
  },
  allow: [],
};
