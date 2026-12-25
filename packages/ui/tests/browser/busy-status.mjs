import { expect } from "../../../../tests/browser/evidence-fixture.mjs";

/** Chromium's own accessibility node for the status and the text it holds, through CDP. */
export async function accessible(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    const { nodes: [node] } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const { nodes: texts } = await cdp.send("Accessibility.queryAXTree", { nodeId, role: "StaticText" });
    return {
      role: node.role?.value, ignored: node.ignored,
      live: node.properties?.find(entry => entry.name === "live")?.value.value,
      text: texts.filter(text => !text.ignored).map(text => text.name?.value).join(""),
    };
  } finally {
    await cdp.detach();
  }
}

/**
 * A control's busy word (#236, A241): the polite status is there before loading, stays the same element in the
 * accessibility tree, and only its text changes, twice. It never moves the measured boxes.
 */
export async function expectBusyStatus(page, { selector, word, toggle, boxes }) {
  const status = page.locator(selector);
  await expect(status).toHaveCount(1);
  const first = await status.elementHandle();
  // In document coordinates: a click may scroll the page.
  const layout = () => page.evaluate(list => list.map(box => {
    const { x, y, width, height } = document.querySelector(box).getBoundingClientRect();
    return [x + window.scrollX, y + window.scrollY, width, height];
  }), boxes);
  const before = await layout();
  const reads = async (text, step) => {
    await expect(status, step).toHaveText(text);
    expect(await status.evaluate((el, same) => el === same, first), `${step}: same element`).toBe(true);
    expect(await status.evaluate(el => Boolean(el.closest("[aria-busy='true'], [aria-hidden='true']"))), `${step}: outside busy and hidden parts`).toBe(false);
    expect(await accessible(page, selector), step).toEqual({ role: "status", ignored: false, live: "polite", text });
    expect(await layout(), `${step}: layout`).toEqual(before);
  };
  await reads("", "before");
  for (const round of ["first", "second"]) {
    await toggle();
    await reads(word, `${round} round, loading`);
    await toggle();
    await reads("", `${round} round, done`);
  }
}
