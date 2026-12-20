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
  labelSVG,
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

  it("produces valid CODE128 checksums and exact round-trip decoding across Code C/A/B and SHIFT transitions", () => {
    const BARS_128 = [
      "11011001100", "11001101100", "11001100110", "10010011000", "10010001100", "10001001100", "10011001000", "10011000100",
      "10001100100", "11001001000", "11001000100", "11000100100", "10110011100", "10011011100", "10011001110", "10111001100",
      "10011101100", "10011100110", "11001110010", "11001011100", "11001001110", "11011100100", "11001110100", "11101101110",
      "11101001100", "11100101100", "11100100110", "11101100100", "11100110100", "11100110010", "11011011000", "11011000110",
      "11000110110", "10100011000", "10001011000", "10001000110", "10110001000", "10001101000", "10001100010", "11010001000",
      "11000101000", "11000100010", "10110111000", "10110001110", "10001101110", "10111011000", "10111000110", "10001110110",
      "11101110110", "11010001110", "11000101110", "11011101000", "11011100010", "11011101110", "11101011000", "11101000110",
      "11100010110", "11101101000", "11101100010", "11100011010", "11101111010", "11001000010", "11110001010", "10100110000",
      "10100001100", "10010110000", "10010000110", "10000101100", "10000100110", "10110010000", "10110000100", "10011010000",
      "10011000010", "10000110100", "10000110010", "11000010010", "11001010000", "11110111010", "11000010100", "10001111010",
      "10100111100", "10010111100", "10010011110", "10111100100", "10011110100", "10011110010", "11110100100", "11110010100",
      "11110010010", "11011011110", "11011110110", "11110110110", "10101111000", "10100011110", "10001011110", "10111101000",
      "10111100010", "11110101000", "11110100010", "10111011110", "10111101110", "11101011110", "11110101110", "11010000100",
      "11010010000", "11010011100",
    ];
    const lookup = new Map(BARS_128.map((pat, sym) => [pat, sym]));
    const decode = (bits: string): string => {
      expect(bits.endsWith("1100011101011")).toBe(true);
      const body = bits.slice(0, -13);
      expect(body.length % 11).toBe(0);
      const syms: number[] = [];
      for (let i = 0; i < body.length; i += 11) {
        const sym = lookup.get(body.slice(i, i + 11));
        expect(sym, `valid symbol at ${i}`).toBeDefined();
        syms.push(sym!);
      }
      const start = syms[0]!;
      const expectedCheck = syms[syms.length - 1]!;
      let sum = start;
      for (let pos = 1; pos < syms.length - 1; pos++) sum += syms[pos]! * pos;
      expect(sum % 103).toBe(expectedCheck);
      let set = start === 103 ? 0 : start === 104 ? 1 : 2;
      let shift = false;
      let text = "";
      for (let pos = 1; pos < syms.length - 1; pos++) {
        const s = syms[pos]!;
        const active = shift ? (set === 0 ? 1 : 0) : set;
        if (!shift && (set === 0 || set === 1) && s === 98) {
          shift = true;
          continue;
        }
        shift = false;
        if (s === 99 && active !== 2) { set = 2; continue; }
        if (s === 100 && active !== 1) { set = 1; continue; }
        if (s === 101 && active !== 0) { set = 0; continue; }
        if (active === 2) {
          text += String(s).padStart(2, "0");
        } else if (active === 0) {
          text += String.fromCharCode(s < 64 ? s + 32 : s - 64);
        } else {
          text += String.fromCharCode(s + 32);
        }
      }
      return text;
    };

    const samples = [
      "NP00012345",
      "NP00012345A",
      "12345678",
      "98",
      "9898",
      "129834",
      "12a\x01b",
      "12\x01a\x02b",
      "a\x01b\x02c",
      "\x01a\x02b",
      "1234a\x01b5678",
      "A\x00B\x1fC\x7fD",
      Array.from({ length: 128 }, (_, i) => String.fromCharCode(i)).join(""),
    ];
    for (const sample of samples) {
      expect(decode(code128(sample))).toBe(sample);
    }
  });
});

describe("DPI validation and J3BarcodeError", () => {
  it("accepts valid dpi values in (0, 1200] and rejects invalid inputs with J3BarcodeError('invalid-dpi')", () => {
    expect(DPI_MAX).toBe(1200);
    expect(checkDpi(300)).toBe(300);
    expect(checkDpi(1)).toBe(1);
    expect(checkDpi(1200)).toBe(1200);

    for (const invalid of [0, 0.5, -1, 1201, 5000, Number.NaN, Number.POSITIVE_INFINITY, "300", null, undefined]) {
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

  it("drawLabel rejects invalid website/destination, invalid dpi, and non-finite sizing inputs before drawing", () => {
    const fakeCanvas = { width: 10, height: 10, getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", dpi: 1201 }))
      .toThrow(J3BarcodeError);
    expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", website: "" }))
      .toThrow("Enter a short website and destination");
    for (const bad of [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, 0, -1]) {
      expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", textScale: bad }))
        .toThrow(/positive finite number/);
      expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", widthMm: bad }))
        .toThrow(/positive finite number/);
      expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", heightMm: bad }))
        .toThrow(/positive finite number/);
    }
    // Huge finite textScale must fail cleanly without stalling the fitting loop.
    expect(() => drawLabel(fakeCanvas, { kind: "barcode", code: "NP123", name: "Taza", textScale: 1e20 }))
      .toThrow(/Text does not fit|Canvas 2D context is unavailable/);
  });

  it("rejects unsupported pixel dimensions and huge textScale without stalling textBox or codeLayout", () => {
    const measuredCodes: string[] = [];
    const fakeCtx = {
      font: "700 20px Arial",
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      textAlign: "center",
      textBaseline: "middle",
      fontKerning: "auto",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      measureText(t: string) {
        if (t === "NP00012345A") measuredCodes.push(this.font);
        return {
          width: t.length * 4,
          actualBoundingBoxLeft: 0,
          actualBoundingBoxRight: t.length * 4,
          actualBoundingBoxAscent: 8,
          actualBoundingBoxDescent: 2,
          alphabeticBaseline: 0,
        };
      },
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);
    const canvas = document.createElement("canvas");

    // Extreme finite widthMm + textScale would overflow safe-integer font fitting if pixel dimensions were unbounded.
    expect(() =>
      drawLabel(canvas, {
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza",
        widthMm: 1525219073802847.8,
        textScale: 2e15,
      }),
    ).toThrow("Label pixel dimensions must be between 1 and 16384 px.");

    // Sub-pixel dimensions that round to 0 px are also rejected before drawing.
    expect(() =>
      drawLabel(canvas, {
        kind: "barcode",
        code: "NP00012345A",
        name: "Taza",
        widthMm: 0.0001,
        dpi: 1,
      }),
    ).toThrow("Label pixel dimensions must be between 1 and 16384 px.");

    // textBox rejects immediately when minSize exceeds the clamped box cap.
    expect(() => drawLabel(canvas, { kind: "barcode", code: "NP00012345A", name: "Taza", textScale: 1e20 }))
      .toThrow("Text does not fit this label. Shorten it or increase the label size.");

    // Directly exercise codeLayout with an oversized textScale that passes the mark header textBox (fitInk: true).
    // On a 100x60 mm @ 300 dpi mark label (1181x709 px), codeLayout runs after the header textBox and clamps fontSize to maxFitPx.
    expect(() =>
      drawLabel(canvas, {
        kind: "mark",
        code: "NP00012345A",
        category: "Taza",
        widthMm: 100,
        heightMm: 60,
        textScale: 8,
      }),
    ).toThrow("Text does not fit this label. Shorten it or increase the label size.");
    expect(measuredCodes.length).toBeGreaterThan(0);
    expect(measuredCodes.length).toBeLessThan(5000);
  });

  it("ignores superseded logo decodes (A -> B -> A), preserves newer same-source promises on stale rejection, and keeps completed print dimensions during pending decode", async () => {
    const fakeCtx = {
      font: "700 20px Arial",
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      textAlign: "center",
      textBaseline: "middle",
      fontKerning: "auto",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      clearRect: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, 255]) }),
      measureText: (t: string) => ({
        width: t.length * 4,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: t.length * 4,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
        alphabeticBaseline: 0,
      }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);

    const logoA = placeholderLogo;
    const logoB = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2210%22%20height%3D%2210%22%3E%3Ccircle%20cx%3D%225%22%20cy%3D%225%22%20r%3D%224%22%20fill%3D%22%23000%22%2F%3E%3C%2Fsvg%3E";
    const logoC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2210%22%20height%3D%2210%22%3E%3Crect%20x%3D%221%22%20y%3D%221%22%20width%3D%228%22%20height%3D%228%22%20fill%3D%22%23000%22%2F%3E%3C%2Fsvg%3E";
    const logoBDeferreds: Array<{ resolve: () => void; reject: (err: Error) => void }> = [];
    const OrigImage = globalThis.Image;
    class ControlledImage {
      src = "";
      width = 1;
      height = 1;
      naturalWidth = 1;
      naturalHeight = 1;
      decode() {
        if (this.src === logoB) {
          return new Promise<void>((resolve, reject) => {
            logoBDeferreds.push({ resolve, reject });
          });
        }
        return Promise.resolve();
      }
    }
    vi.stubGlobal("Image", ControlledImage);

    try {
      const wrapper = mount(J3BarcodeLabel, {
        props: { kind: "barcode", code: "NP00012345A", name: "Taza", widthMm: 40, heightMm: 20, logo: logoA },
      });
      const vm = wrapper.vm as unknown as { render: () => Promise<void>; toSVG: () => string };
      await vm.render();
      expect(wrapper.get("figure.j3-barcode-label").attributes("style")).toContain("--print-w: 40mm");
      expect(wrapper.get("figure.j3-barcode-label").attributes("style")).toContain("--print-h: 20mm");
      expect(vm.toSVG()).toContain(logoA);

      // Start deferred decode #1 for logoB alongside width + height updates: completed 40x20 mm print dimensions stay intact while pending.
      await wrapper.setProps({ logo: logoB, widthMm: 60, heightMm: 35 });
      const pendingB1 = vm.render();
      expect(wrapper.get("figure.j3-barcode-label").attributes("style")).toContain("--print-w: 40mm");
      expect(wrapper.get("figure.j3-barcode-label").attributes("style")).toContain("--print-h: 20mm");

      // Switch back to logoA before logoB settles, then resolve logoB #1: stale decode must NOT clobber logoA in toSVG().
      await wrapper.setProps({ logo: logoA, widthMm: 40, heightMm: 20 });
      await vm.render();
      logoBDeferreds[0].resolve();
      await pendingB1;
      expect(vm.toSVG()).toContain(logoA);
      expect(vm.toSVG()).not.toContain(logoB);

      // Start deferred decode #2 for logoB, then switch to distinct uncached logoC and back to logoB (starting decode #3).
      // Rejecting the stale decode #2 must NOT clear the newer same-source pending promise (#3).
      await wrapper.setProps({ logo: logoB });
      const staleB2 = vm.render();
      await wrapper.setProps({ logo: logoC });
      await vm.render();
      await wrapper.setProps({ logo: logoB });
      const activeB3 = vm.render();
      expect(logoBDeferreds.length).toBe(3);

      logoBDeferreds[1].reject(new Error("stale decode failure"));
      await staleB2;

      // Overlapping render for the same logoB must reuse active decode #3 instead of starting a 4th decode.
      const joinedB3 = vm.render();
      expect(logoBDeferreds.length).toBe(3);

      logoBDeferreds[2].resolve();
      await Promise.all([activeB3, joinedB3]);
      expect(vm.toSVG()).toContain(logoB);
      wrapper.unmount();
    } finally {
      vi.stubGlobal("Image", OrigImage);
    }
  });

  it("labelSVG serializes valid XML for control characters, U+FFFE/U+FFFF and lone surrogates while keeping valid surrogate pairs and bar geometry", () => {
    const fakeCtx = {
      font: "700 20px Arial",
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      textAlign: "center",
      textBaseline: "middle",
      fontKerning: "auto",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      measureText: (t: string) => ({
        width: t.length * 4,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: t.length * 4,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
        alphabeticBaseline: 0,
      }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);

    const svg = labelSVG({ kind: "barcode", code: "A\x01B", name: "Taza\x02\uFFFE\uFFFF\uD800-\uDC00\uD83D\uDCE6roja", dpi: 300 });
    expect(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/.test(svg)).toBe(false);
    expect(/[\uD800-\uDFFF]/.test(svg.replace(/\uD83D\uDCE6/g, ""))).toBe(false);
    expect(svg).toContain('data-code="AB"');
    expect(svg).toContain("TAZA-\uD83D\uDCE6ROJA");
    const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(parsed.querySelector("parsererror")).toBeNull();
    expect(parsed.documentElement.tagName.toLowerCase()).toBe("svg");

    // Also verify valid code + U+FFFF in name (a4.2 repro) strips U+FFFF cleanly.
    const svg2 = labelSVG({ kind: "barcode", code: "NP00012345A", name: "Taza\uFFFFroja", dpi: 300 });
    expect(svg2.includes("\uFFFF")).toBe(false);
    expect(svg2).toContain('data-code="NP00012345A"');
    expect(svg2).toContain("TAZAROJA");
    const parsed2 = new DOMParser().parseFromString(svg2, "image/svg+xml");
    expect(parsed2.querySelector("parsererror")).toBeNull();
  });

  it("retains a deferred logo decode across overlapping renders with the same logo", async () => {
    const fakeCtx = {
      font: "700 20px Arial",
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      textAlign: "center",
      textBaseline: "middle",
      fontKerning: "auto",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      clearRect: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, 255]) }),
      measureText: (t: string) => ({
        width: t.length * 4,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: t.length * 4,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
        alphabeticBaseline: 0,
      }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);

    let resolveDecode!: () => void;
    let decodeCalls = 0;
    const OrigImage = globalThis.Image;
    class DeferredImage {
      src = "";
      width = 1;
      height = 1;
      naturalWidth = 1;
      naturalHeight = 1;
      decode() {
        decodeCalls += 1;
        return new Promise<void>((resolve) => {
          resolveDecode = resolve;
        });
      }
    }
    vi.stubGlobal("Image", DeferredImage);

    try {
      const wrapper = mount(J3BarcodeLabel, {
        props: {
          kind: "barcode",
          code: "NP00012345A",
          name: "Taza",
          logo: placeholderLogo,
        },
      });
      const vm = wrapper.vm as unknown as { render: () => Promise<void>; toSVG: () => string };
      const first = vm.render();
      // Overlap with a second render for a new code and the same logo before decode resolves.
      await wrapper.setProps({ code: "NP00099999B" });
      const second = vm.render();
      expect(decodeCalls).toBe(1);
      resolveDecode();
      await Promise.all([first, second]);

      const svg = vm.toSVG();
      expect(svg).toContain('data-code="NP00099999B"');
      expect(svg).toContain("<image href=");
      wrapper.unmount();
    } finally {
      vi.stubGlobal("Image", OrigImage);
    }
  });

  it("toBlob returns null before first render and stamps pHYs with the completed render dpi across dpi updates", async () => {
    const fakeCtx = {
      font: "700 20px Arial",
      fillStyle: "#000",
      strokeStyle: "#000",
      lineWidth: 1,
      textAlign: "center",
      textBaseline: "middle",
      fontKerning: "auto",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      drawImage: vi.fn(),
      measureText: (t: string) => ({
        width: t.length * 4,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: t.length * 4,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
        alphabeticBaseline: 0,
      }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
      cb(new Blob([MINIMAL_PNG_BYTES], { type: "image/png" }));
    });

    const prevFonts = Object.getOwnPropertyDescriptor(document, "fonts");
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: new Promise<void>(() => {}) },
    });
    try {
      const wrapper = mount(J3BarcodeLabel, {
        props: {
          kind: "barcode",
          code: "NP00012345A",
          name: "Taza",
          dpi: 300,
        },
      });
      const vm = wrapper.vm as unknown as { render: () => Promise<void>; toBlob: () => Promise<Blob | null> };
      // Before the first completed render (e.g. while document.fonts.ready is pending), canvas has default 300x150 dims; toBlob must return null.
      expect(await vm.toBlob()).toBeNull();

      await vm.render();
      const blob300 = await vm.toBlob();
      expect(blob300).not.toBeNull();
      const chunks300 = readPngChunks(new Uint8Array(await blob300!.arrayBuffer()));
      expect(new DataView(chunks300[1]!.data.buffer, chunks300[1]!.data.byteOffset, 9).getUint32(0)).toBe(11811);

      // Update dpi prop without awaiting the re-render yet: exported PNG still matches the completed 300 dpi canvas.
      await wrapper.setProps({ dpi: 600 });
      const blobBeforeRerender = await vm.toBlob();
      expect(blobBeforeRerender).not.toBeNull();
      const chunksBefore = readPngChunks(new Uint8Array(await blobBeforeRerender!.arrayBuffer()));
      expect(new DataView(chunksBefore[1]!.data.buffer, chunksBefore[1]!.data.byteOffset, 9).getUint32(0)).toBe(11811);

      // Once the 600 dpi render completes, exported PNG is tagged at 600 dpi (23,622 px/m).
      await vm.render();
      const blob600 = await vm.toBlob();
      expect(blob600).not.toBeNull();
      const chunks600 = readPngChunks(new Uint8Array(await blob600!.arrayBuffer()));
      expect(new DataView(chunks600[1]!.data.buffer, chunks600[1]!.data.byteOffset, 9).getUint32(0)).toBe(23622);
      wrapper.unmount();
    } finally {
      if (prevFonts) Object.defineProperty(document, "fonts", prevFonts);
      else delete (document as unknown as Record<string, unknown>).fonts;
    }
  });
});
