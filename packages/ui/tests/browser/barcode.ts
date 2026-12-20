import { createApp, h, ref } from "vue";
import UI, { J3BarcodeLabel, J3Provider, J3Stack } from "../../src/index";
import { placeholderLogo, type J3BarcodeRenderResult } from "../../src/primitives/barcode";

// Padded SVG logo with generous white margins so logoArtworkBounds cropping is visibly exercised.
const PADDED_LOGO = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" viewBox="0 0 160 100">'
  + '<rect width="160" height="100" fill="#fff"/>'
  + '<rect x="30" y="20" width="100" height="60" fill="#000"/>'
  + '<rect x="44" y="34" width="72" height="32" fill="#fff"/>'
  + "</svg>",
);

type BarcodeHandle = {
  canvas: HTMLCanvasElement | null;
  render: () => Promise<void>;
  toBlob: () => Promise<Blob | null>;
  toSVG: () => string;
};

type BarcodeWindow = Window & {
  __barcodeRefs?: Record<string, BarcodeHandle | null>;
  __barcodeEvents?: {
    renders: Record<string, J3BarcodeRenderResult>;
    errors: Record<string, string>;
  };
};

const win = window as BarcodeWindow;
win.__barcodeRefs = {};
win.__barcodeEvents = { renders: {}, errors: {} };

const target = document.body.appendChild(document.createElement("section"));
target.id = "barcode-fixture";
target.style.cssText = "padding: 24px; max-width: 100%; box-sizing: border-box";
document.getElementById("app")?.setAttribute("hidden", "");

const bindRef = (key: string) => (el: unknown) => {
  win.__barcodeRefs![key] = (el as BarcodeHandle | null) ?? null;
};

const onRender = (key: string) => (result: J3BarcodeRenderResult) => {
  win.__barcodeEvents!.renders[key] = result;
};

const onError = (key: string) => (message: string) => {
  win.__barcodeEvents!.errors[key] = message;
};

createApp({
  setup() {
    const dynamicCode = ref("NP00012345A");
    return () => h(J3Provider, null, () => h(J3Stack, { gap: 16 }, () => [
      // All 4 inventory states (C5 row 11)
      h(J3BarcodeLabel, {
        id: "barcode-zh",
        ref: bindRef("zh"),
        kind: "barcode",
        code: dynamicCode.value,
        name: "Taza de cerámica roja 350 ml",
        category: "陶瓷杯",
        language: "zh",
        onRender: onRender("zh"),
        onError: onError("zh"),
      }),
      h(J3BarcodeLabel, {
        id: "barcode-es",
        ref: bindRef("es"),
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza de cerámica roja 350 ml",
        category: "Tazas",
        language: "es",
        onRender: onRender("es"),
        onError: onError("es"),
      }),
      h(J3BarcodeLabel, {
        id: "barcode-mark",
        ref: bindRef("mark"),
        kind: "mark",
        code: "NP00012345",
        name: "Taza de cerámica roja 350 ml",
        category: "陶瓷杯",
        language: "es",
        onRender: onRender("mark"),
        onError: onError("mark"),
      }),
      h(J3BarcodeLabel, {
        id: "barcode-pattern-error",
        ref: bindRef("patternError"),
        kind: "barcode",
        code: "NP123",
        pattern: "[0-9]+",
        name: "Taza",
        language: "es",
        onRender: onRender("patternError"),
        onError: onError("patternError"),
      }),
      // Logo cropping & placement
      h(J3BarcodeLabel, {
        id: "barcode-logo",
        ref: bindRef("logo"),
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza de cerámica roja 350 ml",
        logo: PADDED_LOGO,
        onRender: onRender("logo"),
        onError: onError("logo"),
      }),
      // Invalid dpi error contract
      h(J3BarcodeLabel, {
        id: "barcode-invalid-dpi",
        ref: bindRef("invalidDpi"),
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza",
        dpi: 0,
        onRender: onRender("invalidDpi"),
        onError: onError("invalidDpi"),
      }),
      // Refused remote URL logo
      h(J3BarcodeLabel, {
        id: "barcode-bad-logo",
        ref: bindRef("badLogo"),
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza",
        logo: "https://example.com/logo.png",
        onRender: onRender("badLogo"),
        onError: onError("badLogo"),
      }),
      // Supplied print image fallback (src prop)
      h(J3BarcodeLabel, {
        id: "barcode-src",
        ref: bindRef("src"),
        src: placeholderLogo,
        label: "Supplied print image",
      }),
      // D-064 print-surface token resolution probe (verifies CSS variable wiring before & after #313)
      h("div", { id: "barcode-print-surface", style: "--color-v5-print-surface: rgb(255, 255, 255)" }, [
        h(J3BarcodeLabel, {
          id: "barcode-surface-canvas",
          kind: "barcode",
          code: "NP00012345A",
          name: "Taza",
        }),
        h(J3BarcodeLabel, {
          id: "barcode-surface-img",
          src: placeholderLogo,
          label: "Surface check",
        }),
      ]),
    ]));
  },
}).use(UI).mount(target);
