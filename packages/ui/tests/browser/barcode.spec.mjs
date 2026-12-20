import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  line: "rgb(72, 43, 43)",
  rose: "rgb(233, 148, 153)",
  danger: "rgb(240, 113, 120)",
  printSurface: "rgb(255, 255, 255)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/barcode.ts").then(() => undefined));
  const root = page.locator("#barcode-fixture");
  await expect(root.locator("#barcode-zh .j3-barcode-meta")).toBeVisible();
  await expect(root.locator("#barcode-es .j3-barcode-meta")).toBeVisible();
  await expect(root.locator("#barcode-mark .j3-barcode-meta")).toBeVisible();
  await expect(root.locator("#barcode-logo .j3-barcode-meta")).toBeVisible();
  await expect(root.locator("#barcode-pattern-error .j3-barcode-error")).toBeVisible();
  await expect(root.locator("#barcode-invalid-dpi .j3-barcode-error")).toBeVisible();
  await expect(root.locator("#barcode-bad-logo .j3-barcode-error")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, props) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
}, properties);

test("J3BarcodeLabel renders all 4 inventory states with real canvas bars, v1.38 styles and D-064 print-surface wiring", verification({
  component: "j3barcodelabel", category: "appearance",
  states: ["barcode-zh", "barcode-es", "carton-mark", "pattern-mismatch"],
  variants: ["barcode", "mark", "src"],
  note: "Chromium: all 4 C5-02 inventory states (Product barcode zh, Product barcode es, Carton mark base code, Pattern mismatch error) plus D-064 --color-v5-print-surface resolution (when #313 is merged on :root, and via resolved token wrapper).",
}), async ({ page }) => {
  const root = await fixture(page);

  // 1 & 2: Product barcode (zh & es)
  for (const id of ["#barcode-zh", "#barcode-es"]) {
    const fig = root.locator(id);
    const canvas = fig.locator("canvas");
    const meta = fig.locator(".j3-barcode-meta");

    await expect(meta).toHaveText("40 × 20 mm · 300 dpi · 472 × 236 px");
    expect(await styleOf(meta, ["font-size", "color"])).toEqual({
      "font-size": "11px",
      color: V138.rose,
    });
    expect(await styleOf(canvas, ["outline-style", "outline-width", "outline-color", "outline-offset", "display"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.line,
      "outline-offset": "3px",
      display: "block",
    });

    // Verify real print-resolution canvas dimensions and non-white black bar ink pixels.
    const drawn = await canvas.evaluate((el) => {
      const ctx = el.getContext("2d");
      const { data } = ctx.getImageData(0, 0, el.width, el.height);
      let dark = 0;
      let white = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < 40 && data[i + 1] < 40 && data[i + 2] < 40) dark++;
        else if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) white++;
      }
      return { width: el.width, height: el.height, cssWidth: Math.round(el.getBoundingClientRect().width), dark, white };
    });
    expect(drawn.width).toBe(472);
    expect(drawn.height).toBe(236);
    expect(drawn.cssWidth).toBe(236);
    expect(drawn.dark).toBeGreaterThan(2000);
    expect(drawn.white).toBeGreaterThan(20000);
  }

  // 3: Carton mark (base code)
  const markCanvas = root.locator("#barcode-mark canvas");
  await expect(root.locator("#barcode-mark .j3-barcode-meta")).toHaveText("148.5 × 105 mm · 300 dpi · 1,754 × 1,240 px");
  const markSize = await markCanvas.evaluate((el) => ({
    width: el.width,
    height: el.height,
    cssWidth: Math.round(el.getBoundingClientRect().width),
    containerWidth: Math.round(el.parentElement.parentElement.getBoundingClientRect().width),
  }));
  expect(markSize.width).toBe(1754);
  expect(markSize.height).toBe(1240);
  expect(markSize.cssWidth).toBe(Math.min(420, markSize.containerWidth));

  // 4: Pattern mismatch error
  const errBox = root.locator("#barcode-pattern-error .j3-barcode-error");
  await expect(errBox).toHaveAttribute("role", "alert");
  await expect(errBox).toHaveText("The code does not match the required pattern.");
  expect(await styleOf(errBox, ["font-size", "color", "border-top-width", "border-top-color", "padding-top", "padding-right"])).toEqual({
    "font-size": "12px",
    color: V138.danger,
    "border-top-width": "1px",
    "border-top-color": V138.line,
    "padding-top": "4px",
    "padding-right": "8px",
  });
  await expect(root.locator("#barcode-pattern-error canvas")).toHaveCSS("display", "none");

  // D-064 --color-v5-print-surface wiring resolves to white in both canvas and src fallback modes.
  await expect(root.locator("#barcode-surface-canvas canvas")).toHaveCSS("background-color", V138.printSurface);
  await expect(root.locator("#barcode-surface-img")).toHaveCSS("background-color", V138.printSurface);
  await expect(root.locator("#barcode-zh canvas")).toHaveCSS("background-color", V138.printSurface);
  await expect(root.locator("#barcode-src")).toHaveCSS("background-color", V138.printSurface);
});

test("toSVG() produces self-contained print SVG with mm dimensions, bars, text, and cropped logo placement", verification({
  component: "j3barcodelabel", category: "rendering",
  states: ["barcode-zh", "carton-mark", "logo"],
  variants: ["svg"],
  note: "Chromium: exposed toSVG() records the real canvas calls into a self-contained SVG with mm dims, viewBox, bar rects, code band path, text elements, and cropped logo nested SVG viewport.",
}), async ({ page }) => {
  await fixture(page);
  const svgs = await page.evaluate(() => ({
    zh: window.__barcodeRefs.zh.toSVG(),
    mark: window.__barcodeRefs.mark.toSVG(),
    logo: window.__barcodeRefs.logo.toSVG(),
  }));

  expect(svgs.zh).toContain('width="40mm" height="20mm" viewBox="0 0 472 236"');
  expect(svgs.zh).toContain('data-code="NP00012345A"');
  expect(svgs.zh).toContain('data-dpi="300"');
  expect(svgs.zh).toContain("<rect ");
  expect(svgs.zh).toContain("<path ");
  expect(svgs.zh).toContain("NP00012345A");
  expect(svgs.zh).toContain("TAZA DE CERÁMICA");
  expect(svgs.zh).toContain("ROJA 350 ML");

  expect(svgs.mark).toContain('width="148.5mm" height="105mm" viewBox="0 0 1754 1240"');
  expect(svgs.mark).toContain("Cantidad:");
  expect(svgs.mark).toContain("陶瓷杯");

  // Logo crop: PADDED_LOGO is 160x100 with black rectangle at [30, 20, 100, 60];
  // logoArtworkBounds trims white padding keeping 2 px margin -> viewBox="28 18 104 64".
  expect(svgs.logo).toContain('viewBox="28 18 104 64"');
  expect(svgs.logo).toContain('<image href="data:image/svg+xml,');
});

test("toBlob() writes PNG pHYs 300 dpi (11,811 px/m), returns null on error/src, and rejects invalid dpi with J3BarcodeError", verification({
  component: "j3barcodelabel", category: "rendering",
  states: ["barcode-zh", "pattern-mismatch", "invalid-dpi", "src"],
  variants: ["png"],
  note: "Chromium: exposed toBlob() returns a valid PNG Blob with a single pHYs chunk recording 11,811 px/m for 300 dpi, returns null when no label is drawn (pattern mismatch or src fallback), and rejects with J3BarcodeError code invalid-dpi when dpi is invalid.",
}), async ({ page }) => {
  await fixture(page);
  const result = await page.evaluate(async () => {
    const validBlob = await window.__barcodeRefs.zh.toBlob();
    const bytes = new Uint8Array(await validBlob.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const chunks = [];
    let offset = 8;
    let ppmX = 0;
    let ppmY = 0;
    let unit = 0;
    while (offset + 12 <= bytes.length) {
      const len = view.getUint32(offset);
      const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
      chunks.push(type);
      if (type === "pHYs") {
        ppmX = view.getUint32(offset + 8);
        ppmY = view.getUint32(offset + 12);
        unit = bytes[offset + 16];
      }
      offset += len + 12;
    }

    const patternErrBlob = await window.__barcodeRefs.patternError.toBlob();
    const srcBlob = await window.__barcodeRefs.src.toBlob();

    let dpiBlobErr = null;
    try {
      await window.__barcodeRefs.invalidDpi.toBlob();
    } catch (e) {
      dpiBlobErr = { name: e.name, code: e.code, message: e.message };
    }

    let dpiSvgErr = null;
    try {
      window.__barcodeRefs.invalidDpi.toSVG();
    } catch (e) {
      dpiSvgErr = { name: e.name, code: e.code, message: e.message };
    }

    return {
      sig: [...bytes.subarray(0, 8)],
      type: validBlob.type,
      chunks,
      ppmX,
      ppmY,
      unit,
      patternErrBlob,
      srcBlob,
      dpiBlobErr,
      dpiSvgErr,
    };
  });

  expect(result.sig).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect(result.type).toBe("image/png");
  expect(result.chunks.filter((t) => t === "pHYs")).toHaveLength(1);
  expect(result.chunks[0]).toBe("IHDR");
  expect(result.chunks[1]).toBe("pHYs");
  expect(result.ppmX).toBe(11811);
  expect(result.ppmY).toBe(11811);
  expect(result.unit).toBe(1);
  expect(result.patternErrBlob).toBeNull();
  expect(result.srcBlob).toBeNull();
  expect(result.dpiBlobErr).toMatchObject({ name: "J3BarcodeError", code: "invalid-dpi" });
  expect(result.dpiSvgErr).toMatchObject({ name: "J3BarcodeError", code: "invalid-dpi" });
});

test("J3BarcodeLabel refuses remote logo URLs without network requests and honours @media print rules", verification({
  component: "j3barcodelabel", category: "print",
  states: ["bad-logo", "print"],
  variants: ["barcode"],
  note: "Chromium: passing an https:// URL to logo emits an error with zero outgoing requests; @media print sets canvas to --print-w x --print-h with outline none and hides .j3-barcode-meta.",
}), async ({ page }) => {
  const externalRequests = [];
  page.on("request", (req) => {
    if (req.url().includes("example.com")) externalRequests.push(req.url());
  });

  const root = await fixture(page);
  await expect(root.locator("#barcode-bad-logo .j3-barcode-error")).toContainText("never loads a URL");
  expect(externalRequests).toEqual([]);

  // Emulate print media and verify exact mm sizing + hidden metadata caption, even inside a narrow container.
  await page.emulateMedia({ media: "print" });
  const printMetrics = await root.locator("#barcode-zh").evaluate((fig) => {
    const parent = fig.parentElement;
    const prevWidth = parent?.style.width ?? "";
    if (parent) parent.style.width = "80px";
    const canvas = fig.querySelector("canvas");
    const meta = fig.querySelector(".j3-barcode-meta");
    const cs = getComputedStyle(canvas);
    const ms = getComputedStyle(meta);
    const result = {
      width: parseFloat(cs.width),
      height: parseFloat(cs.height),
      maxWidth: cs.maxWidth,
      outlineStyle: cs.outlineStyle,
      metaDisplay: ms.display,
    };
    if (parent) parent.style.width = prevWidth;
    return result;
  });
  // 40mm = 151.18px, 20mm = 75.59px at 96 CSS px/in even when the container is 80px wide.
  expect(Math.abs(printMetrics.width - (40 * 96) / 25.4)).toBeLessThan(0.5);
  expect(Math.abs(printMetrics.height - (20 * 96) / 25.4)).toBeLessThan(0.5);
  expect(printMetrics.maxWidth).toBe("none");
  expect(printMetrics.outlineStyle).toBe("none");
  expect(printMetrics.metaDisplay).toBe("none");
  await page.emulateMedia({ media: "screen" });
});

test("J3BarcodeLabel hydrates cleanly from SSR without warnings and draws canvases after mount", verification({
  component: "j3barcodelabel", category: "structure",
  states: ["barcode-zh", "carton-mark", "pattern-mismatch", "src"],
  variants: ["ssr"],
  note: "Chromium: createSSRApp + renderToString + client hydration of J3BarcodeLabel (barcode, mark, pattern-mismatch, src) with zero hydration warnings or console errors.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/barcode-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-barcode-zh")).toBeVisible();
  await expect(page.locator("#ssr-barcode-src")).toBeVisible();

  await page.evaluate(() => window.hydrate());
  await expect(page.locator("#ssr-barcode-zh .j3-barcode-meta")).toHaveText("40 × 20 mm · 300 dpi · 472 × 236 px");
  await expect(page.locator("#ssr-barcode-mark .j3-barcode-meta")).toHaveText("148.5 × 105 mm · 300 dpi · 1,754 × 1,240 px");
  await expect(page.locator("#ssr-barcode-error .j3-barcode-error")).toHaveText("The code does not match the required pattern.");
  expect(issues).toEqual([]);
});

test("J3BarcodeLabel produces zero horizontal overflow at 1440 px and 412 px viewports", verification({
  component: "j3barcodelabel", category: "reflow",
  states: ["barcode-zh", "carton-mark", "pattern-mismatch"],
  variants: ["1440px", "412px"],
  note: "Chromium: documentElement.scrollWidth <= innerWidth at both 1440 px desktop and 412 px mobile viewports, confirming the 420 px carton mark scales down via max-width: 100%.",
}), async ({ page }) => {
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      markRectWidth: document.querySelector("#barcode-mark canvas").getBoundingClientRect().width,
    }));
    expect(overflow.scrollWidth, `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(overflow.innerWidth);
    if (width === 412) {
      expect(overflow.markRectWidth).toBeLessThanOrEqual(412);
    }
  }
});
