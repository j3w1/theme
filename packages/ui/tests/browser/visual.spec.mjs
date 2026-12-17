import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { assertVisual, captureVisual, visualOptions } from "../../../../scripts/ci/visual.mjs";
import { test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test.use(visualOptions);

test(
  "visual harness accepts the reference and rejects pixel, geometry and selector defects",
  verification({
    component: "page", category: "appearance", states: ["default"], variants: ["fixture"],
    note: "Synthetic Chromium harness self-test only. No component or batch coverage.",
  }),
  async ({ page }, testInfo) => {
    const capture = (variant = "", selectors = ["#sample", "#label"]) => captureVisual(page, {
      data: { label: "Ready" }, selectors,
      html: `<style>
        #sample { width: 120px; height: 32px; background: var(--color-surface-default) }
        .pixel::after { content: ""; position: absolute; top: 0; left: 0;
          width: 1px; height: 1px; background: var(--color-action-primary-bg) }
        #sample.shift { margin-left: 1px }
        .invisible #label { visibility: hidden }
        .transparent #label { opacity: 0 }
      </style>
      <div id="sample" class="${variant}"><span id="label"></span></div>
      <script>
        document.querySelector("#label").textContent = window.visualData.label;
        if (document.querySelector(".missing")) document.querySelector("#label").remove();
        document.querySelector("#sample").dataset.visualReady = "true";
      </script>`,
    });
    const reference = await capture();
    await writeFile(testInfo.outputPath("visual-fingerprint.json"), JSON.stringify(reference.fingerprint, null, 2));
    assert.equal(reference.boxes[0].width, 120);
    assert.equal(reference.boxes[0].height, 32);
    assertVisual(reference, await capture());
    const pixel = await capture("pixel");
    assert.throws(() => assertVisual(reference, pixel), /pixel mismatch \(1 changed\)/);
    const shifted = await capture("shift");
    assert.throws(() => assertVisual(reference, shifted), /geometry mismatch/);
    await assert.rejects(capture("missing"), /#label matched 0/);
    await assert.rejects(capture("invisible"), /#label is hidden/);
    await assert.rejects(capture("transparent"), /#label is hidden/);
    await assert.rejects(capture("", ["#typo"]), /#typo matched 0/);
    await assert.rejects(capture("", []), /No visual checks requested/);
  },
);
