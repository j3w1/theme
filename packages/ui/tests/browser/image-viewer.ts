import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3Button, J3ImageViewer, J3Lightbox, J3Provider, type J3ImageViewerItem } from "../../src/index";

const svg = (width: number, height: number, fill: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${fill}"/><circle cx="${width / 4}" cy="${height / 4}" r="12" fill="white"/></svg>`)}`;

const ITEMS: J3ImageViewerItem[] = [
  { title: "Carton lot HL-14 · Bay 4 intake", src: svg(1280, 840, "#241414"), alt: "Carton lot", meta: { Dimensions: "1,280 × 840 px", Format: "SVG" } },
  { title: "Receipt R12 · Bank credit slip", src: svg(320, 200, "#160b0b"), alt: "Bank slip" },
  { title: "Settlement summary · Cover page", src: svg(320, 640, "#482b2b") },
];

// ?motion=reduce checks the provider setting, apart from the media query.
const motion = new URLSearchParams(location.search).get("motion") === "reduce" ? "reduce" : "auto";

const Specimen = defineComponent({
  props: { zoomed: Boolean },
  setup(props) {
    provide("j3-specimen", true);
    return () => h(J3Lightbox, { open: true, title: "Parcel preview", alt: "Parcel outline", src: ITEMS[0]!.src, index: 1, total: 3, zoomed: props.zoomed });
  },
});

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("main"));
target.id = "image-viewer-fixture";
target.style.cssText = "padding: 16px; box-sizing: border-box";

createApp({
  setup() {
    const shown = ref(0);
    const open = ref(false);
    const at = ref(0);
    // Lets a test change the picture from outside, as an app does.
    Object.assign(window, { showPicture: (index: number) => { shown.value = index; } });
    return () => h(J3Provider, { motion }, () => h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px" }, [
      h(J3ImageViewer, { id: "gallery", items: ITEMS, modelValue: shown.value, "onUpdate:modelValue": (index: number) => { shown.value = index; } }),
      h("output", { id: "shown" }, String(shown.value)),
      h(J3Button, { id: "open-lightbox", onClick: () => { open.value = true; } }, () => "Open preview"),
      h(J3Lightbox, {
        id: "lightbox",
        open: open.value,
        title: "Picture viewer",
        src: ITEMS[at.value]!.src,
        alt: ITEMS[at.value]!.title,
        index: at.value,
        total: ITEMS.length,
        "onUpdate:open": (next: boolean) => { open.value = next; },
        onPrevious: () => { at.value -= 1; },
        onNext: () => { at.value += 1; },
      }),
      h("div", { id: "specimen", style: "max-width: 320px" }, h(Specimen)),
      h("div", { id: "specimen-zoomed", style: "max-width: 320px" }, h(Specimen, { zoomed: true })),
      h(J3ImageViewer, { id: "loading", loading: true, style: "height: 200px" }),
      h(J3ImageViewer, { id: "error", error: "Image failed to decode.", style: "height: 200px" }),
      h(J3ImageViewer, { id: "empty", items: [], style: "height: 200px" }),
    ]));
  },
}).use(UI).mount(target);
