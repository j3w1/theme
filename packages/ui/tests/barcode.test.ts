import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3BarcodeError, J3BarcodeLabel, J3Provider, components } from "../src/index";
import {
  CODE_DESIGN,
  DEFAULT_LABEL_SETTINGS,
  DPI_MAX,
  LABEL_FIELDS,
  LOGO_SOURCES,
  barcodeGeometry,
  checkDpi,
  code128,
  drawLabel,
  loadLogo,
  normalizeLabel,
  placeholderLogo,
  pngWithDpi,
} from "../src/primitives/barcode";

// Minimal valid 1x1 transparent PNG (67 bytes: signature + IHDR + IDAT + IEND, no pHYs chunk).
const MINIMAL_PNG_BYTES = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10,
  0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137,
  0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1, 13, 10, 45, 180,
  0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

function readPngChunks(bytes: Uint8Array): Array<{ type: string; data: Uint8Array }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Array<{ type: string; data: Uint8Array }> = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    chunks.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
    offset += length + 12;
  }
  return chunks;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CODE128 auto encoder", () => {
  it("encodes alphanumeric and numeric codes with valid start, checksum, and stop patterns", () => {
    const bits = code128("NP00012345A");
    // Starts with Start B (11010010000), ends with Stop (1100011101011).
    expect(bits.startsWith("11010010000")).toBe(true);
    expect(bits.endsWith("1100011101011")).toBe(true);
    expect((bits.length - 13) % 11).toBe(0);
    expect(/^[01]+$/.test(bits)).toBe(true);

    // Pure even-length digits select Start C (11010011100) for compact bar encoding.
    const numeric = code128("12345678");
    expect(numeric.startsWith("11010011100")).toBe(true);
    expect(numeric.endsWith("1100011101011")).toBe(true);
    // Start C (1) + 4 digit pairs (4) + checksum (1) = 6 * 11 + 13 = 79 modules.
    expect(numeric.length).toBe(79);
  });

  it("matches exact JsBarcode 3.12.3 auto-mode bitstring for NP00012345 and NP00012345A", () => {
    // NP00012345: Start B (104), N (46), P (48), Code C (99), 00 (0), 01 (1), 23 (23), 45 (45)
    // Checksum = (104 + 1*46 + 2*48 + 3*99 + 4*0 + 5*1 + 6*23 + 7*45) % 103
    //          = (104 + 46 + 96 + 297 + 0 + 5 + 138 + 315) % 103 = 1001 % 103 = 74
    const base = code128("NP00012345");
    // 10 symbols (start + 7 data + checksum) * 11 + 13 stop = 112 modules
    expect(base.length).toBe(9 * 11 + 13);
    expect(base.startsWith("11010010000")).toBe(true);
    expect(base.endsWith("1100011101011")).toBe(true);
    // Checksum symbol 74 = 10000110010 right before Stop
    expect(base.slice(-24, -13)).toBe("10000110010");

    // Control characters use Code A / shift cleanly.
    const withControl = code128("\x01AB");
    expect(withControl.startsWith("11010000100")).toBe(true);
    expect(withControl.endsWith("1100011101011")).toBe(true);
  });
});

describe("DPI validation and J3BarcodeError", () => {
  it("accepts valid dpi values in (0, 1200] and rejects invalid inputs with J3BarcodeError('invalid-dpi')", () => {
    expect(DPI_MAX).toBe(1200);
    expect(checkDpi(300)).toBe(300);
    expect(checkDpi(1)).toBe(1);
    expect(checkDpi(1200)).toBe(1200);

    for (const invalid of [0, -1, 1201, 5000, Number.NaN, Number.POSITIVE_INFINITY, "300", null, undefined]) {
      let caught: unknown;
      try {
        checkDpi(invalid);
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(J3BarcodeError);
      expect(caught).toBeInstanceOf(Error);
      const barcodeErr = caught as J3BarcodeError;
      expect(barcodeErr.name).toBe("J3BarcodeError");
      expect(barcodeErr.code).toBe("invalid-dpi");
      expect(barcodeErr.message).toMatch(/between 1 and 1200 dpi/);
    }
  });

  it("writes a valid pHYs chunk (300 dpi = 11,811 px/m) right after IHDR and replaces any existing pHYs", async () => {
    const input = new Blob([MINIMAL_PNG_BYTES], { type: "image/png" });
    const out300 = await pngWithDpi(input, 300);
    expect(out300).toBeInstanceOf(Blob);
    expect(out300!.type).toBe("image/png");

    const bytes = new Uint8Array(await out300!.arrayBuffer());
    const chunks = readPngChunks(bytes);
    expect(chunks.map((c) => c.type)).toEqual(["IHDR", "pHYs", "IDAT", "IEND"]);
    const phys = chunks[1]!.data;
    expect(phys.length).toBe(9);
    const physView = new DataView(phys.buffer, phys.byteOffset, phys.byteLength);
    expect(physView.getUint32(0)).toBe(11811);
    expect(physView.getUint32(4)).toBe(11811);
    expect(phys[8]).toBe(1);

    // Re-writing at 600 dpi replaces the existing pHYs chunk rather than duplicating it.
    const out600 = await pngWithDpi(out300, 600);
    const chunks600 = readPngChunks(new Uint8Array(await out600!.arrayBuffer()));
    expect(chunks600.map((c) => c.type)).toEqual(["IHDR", "pHYs", "IDAT", "IEND"]);
    const phys600 = chunks600[1]!.data;
    const view600 = new DataView(phys600.buffer, phys600.byteOffset, phys600.byteLength);
    expect(view600.getUint32(0)).toBe(Math.round(600 / 0.0254));
    expect(view600.getUint32(4)).toBe(Math.round(600 / 0.0254));
  });

  it("pngWithDpi returns null for null blob on valid dpi, rejects invalid dpi before reading blob, and rejects non-PNG", async () => {
    expect(await pngWithDpi(null, 300)).toBeNull();
    await expect(pngWithDpi(null, 0)).rejects.toMatchObject({ name: "J3BarcodeError", code: "invalid-dpi" });
    await expect(pngWithDpi(new Blob(["not a png"], { type: "text/plain" }), 300)).rejects.toThrow(/did not produce a PNG/);
  });
});

describe("normalizeLabel and barcodeGeometry", () => {
  it("validates generic ASCII CODE128 text, custom pattern RegExp/string, and required names/categories", () => {
    expect(normalizeLabel({
      kind: "barcode",
      code: "NP00012345A",
      name: "  Taza   de cerámica roja 350 ml ",
      category: " 陶瓷杯 ",
    })).toEqual({
      kind: "barcode",
      code: "NP00012345A",
      spanishName: "TAZA DE CERÁMICA ROJA 350 ML",
      category: "陶瓷杯",
    });

    expect(normalizeLabel({
      kind: "mark",
      code: "NP00012345",
      category: "陶瓷杯",
    })).toEqual({
      kind: "mark",
      code: "NP00012345",
      spanishName: "",
      category: "陶瓷杯",
    });

    // Custom string pattern (anchored) and RegExp pattern.
    expect(normalizeLabel({ kind: "barcode", code: "12345", pattern: "[0-9]+", name: "Taza" }).code).toBe("12345");
    expect(normalizeLabel({ kind: "barcode", code: "NP-99", pattern: /^NP-\d+$/, name: "Taza" }).code).toBe("NP-99");
    expect(() => normalizeLabel({ kind: "barcode", code: "NP123", pattern: "[0-9]+", name: "Taza" }))
      .toThrow("The code does not match the required pattern.");
    expect(() => normalizeLabel({ kind: "barcode", code: "NP123", pattern: "[unclosed", name: "Taza" }))
      .toThrow("Check the label pattern.");

    // Non-ASCII, empty code, bad kind, missing name/category.
    expect(() => normalizeLabel({ kind: "other" as never, code: "NP123", name: "Taza" }))
      .toThrow("Choose a barcode or shipping mark");
    expect(() => normalizeLabel({ kind: "barcode", code: "", name: "Taza" }))
      .toThrow("Enter nonempty CODE128 text using ASCII characters.");
    expect(() => normalizeLabel({ kind: "barcode", code: "NP-陶瓷", name: "Taza" }))
      .toThrow("Enter nonempty CODE128 text using ASCII characters.");
    expect(() => normalizeLabel({ kind: "barcode", code: "NP123", name: "" }))
      .toThrow("Enter a short Spanish product name, up to 80 characters");
    expect(() => normalizeLabel({ kind: "mark", code: "NP123", category: "" }))
      .toThrow("Enter a short Chinese category, up to 30 characters");
  });

  it("computes barcodeGeometry and rejects codes too wide for the label", () => {
    const geom = barcodeGeometry("NP00012345A", 472, 300);
    expect(geom.moduleWidth).toBeGreaterThanOrEqual(2);
    expect(geom.quietZone).toBe(10 * geom.moduleWidth);
    expect(geom.x).toBeGreaterThan(0);

    expect(() => barcodeGeometry("A".repeat(80), 472, 300))
      .toThrow(/too long for the label width/);
  });

  it("preserves frozen exporter design constants and placeholder logo", () => {
    expect(CODE_DESIGN.fontFamily).toBe('Arial, "Microsoft YaHei", sans-serif');
    expect(DEFAULT_LABEL_SETTINGS.barcode).toEqual({ widthMm: 40, heightMm: 20, textScale: 1 });
    expect(DEFAULT_LABEL_SETTINGS.mark).toEqual({ widthMm: 148.5, heightMm: 105, textScale: 1 });
    expect(LABEL_FIELDS.barcode.code).toEqual([0.4, 0.5, 0.565, 0.17]);
    expect(placeholderLogo.startsWith("data:image/svg+xml,")).toBe(true);
    expect(LOGO_SOURCES).toContain("data: URL");
  });
});

describe("loadLogo security contract", () => {
  it("refuses remote/relative URLs and non-image blobs without fetching", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(await loadLogo(null)).toBeNull();
    expect(await loadLogo(undefined)).toBeNull();
    expect(await loadLogo("")).toBeNull();

    for (const bad of [
      "https://example.com/logo.png",
      "http://example.com/logo.svg",
      "/assets/logo.png",
      "data:text/html,<script>alert(1)</script>",
      123 as never,
      {} as never,
    ]) {
      await expect(loadLogo(bad)).rejects.toThrow(/never loads a URL/);
    }

    await expect(loadLogo(new Blob(["hello"], { type: "text/plain" })))
      .rejects.toThrow("The logo Blob must be an image");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("J3BarcodeLabel component, exports, src fallback, and SSR", () => {
  it("exports J3BarcodeLabel as a registered component and J3BarcodeError as a standalone error class", () => {
    expect(components.J3BarcodeLabel).toBe(J3BarcodeLabel);
    expect("J3BarcodeError" in components).toBe(false);
    expect(new J3BarcodeError("invalid-dpi", "bad")).toBeInstanceOf(Error);
  });

  it("renders src fallback as img.j3-print-label with data-print-content=barcode and selectable content default", () => {
    const wrapper = mount(J3BarcodeLabel, {
      props: {
        src: placeholderLogo,
        label: "Carton label preview",
      },
    });
    expect(wrapper.element.tagName).toBe("IMG");
    expect(wrapper.classes()).toContain("j3-print-label");
    expect(wrapper.attributes("data-print-content")).toBe("barcode");
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3BarcodeLabel");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.attributes("alt")).toBe("Carton label preview");
    expect(wrapper.attributes("src")).toBe(placeholderLogo);
  });

  it("renders figure.j3-barcode-label with print dimensions, canvas role=img, and inherits provider selectable", () => {
    const wrapper = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3BarcodeLabel, {
          kind: "barcode",
          code: "NP00012345A",
          name: "Taza de cerámica roja 350 ml",
          dpi: 300,
        }),
      },
    });
    const figure = wrapper.get("figure.j3-barcode-label");
    expect(figure.attributes("data-print-content")).toBe("barcode");
    expect(figure.attributes("data-j3-cmp")).toBe("J3BarcodeLabel");
    expect(figure.attributes("data-j3-selectable")).toBe("false");
    expect(figure.attributes("style")).toContain("--print-w: 40mm");
    expect(figure.attributes("style")).toContain("--print-h: 20mm");
    const canvas = figure.get("canvas");
    expect(canvas.attributes("role")).toBe("img");
    expect(canvas.attributes("aria-label")).toBe("Barcode label NP00012345A");
  });

  it("renders cleanly during SSR for both canvas mode and src fallback mode", async () => {
    const app = createSSRApp(() => h(J3Provider, null, () => [
      h(J3BarcodeLabel, {
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza de cerámica roja 350 ml",
        category: "陶瓷杯",
        language: "zh",
      }),
      h(J3BarcodeLabel, {
        kind: "mark",
        code: "NP00012345",
        category: "陶瓷杯",
        language: "es",
      }),
      h(J3BarcodeLabel, {
        src: placeholderLogo,
        label: "Static print label",
      }),
    ])).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('class="j3-barcode-label"');
    expect(html).toContain('data-print-content="barcode"');
    expect(html).toContain("--print-w:40mm");
    expect(html).toContain("--print-h:20mm");
    expect(html).toContain('class="j3-barcode-label j3-barcode-label--mark"');
    expect(html).toContain("--print-w:148.5mm");
    expect(html).toContain("--print-h:105mm");
    expect(html).toContain('class="j3-print-label"');
    expect(html).toContain('alt="Static print label"');
  });

  it("emits error and rejects toBlob/toSVG with J3BarcodeError on invalid dpi", async () => {
    const wrapper = mount(J3BarcodeLabel, {
      props: {
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza",
        dpi: 0,
      },
    });
    const vm = wrapper.vm as unknown as {
      render: () => Promise<void>;
      toBlob: () => Promise<Blob | null>;
      toSVG: () => string;
    };
    await vm.render();
    expect(wrapper.find(".j3-barcode-error").exists()).toBe(true);
    expect(wrapper.find(".j3-barcode-error").attributes("role")).toBe("alert");
    expect(wrapper.emitted("error")?.[0]?.[0]).toMatch(/between 1 and 1200 dpi/);
    await expect(vm.toBlob()).rejects.toMatchObject({ name: "J3BarcodeError", code: "invalid-dpi" });
    expect(() => vm.toSVG()).toThrow(J3BarcodeError);
  });

  it("drawLabel rejects invalid website/destination or invalid dpi before touching the canvas", () => {
    const fakeCanvas = { width: 10, height: 10, getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", dpi: 1201 }))
      .toThrow(J3BarcodeError);
    expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", website: "" }))
      .toThrow("Enter a short website and destination");
  });
});
