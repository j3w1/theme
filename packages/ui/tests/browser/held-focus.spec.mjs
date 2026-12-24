import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Each control is a tab stop only in one state; `change` ends that state, and `changed` shows that it did.
const PLACES = {
  j3scrollarea: {
    control: "#area > .j3-scroll-area-viewport",
    change: root => root.locator("#area .j3-scroll-area-content").evaluate(el => { el.style.display = "none"; }),
    changed: root => expect(root.locator("#area > .j3-scroll-area-gutter")).toHaveCount(0),
  },
  j3chart: {
    control: "#chart .j3-plot-table-wrap",
    before: root => root.locator("#chart button.j3-plot-toggle").click(),
    change: root => root.locator("#chart .j3-plot-table").evaluate(el => { el.style.display = "none"; }),
    changed: root => expect(root.locator("#chart .j3-plot-table-wrap + .j3-scroll-overlay > .j3-scroll-area-gutter")).toHaveCount(0),
  },
  j3code: {
    control: '#code pre[role="tabpanel"]',
    change: root => root.locator("#code").evaluate(el => { el.style.width = "200px"; }),
    changed: root => expect(root.locator("#code .j3-code-scroll > .j3-scroll-area-viewport")).toHaveAttribute("tabindex", "0"),
  },
  j3fileinput: {
    control: "#file .j3-file-input-name > :first-child",
    change: root => root.locator("#file").evaluate(el => { el.style.width = "900px"; }),
    changed: root => expect(root.locator("#file .j3-file-input-name > :first-child")).toHaveText("Settlement pack for the north dock, second revision.pdf"),
  },
};

for (const [component, { control, before, change, changed }] of Object.entries(PLACES)) {
  test(`${component} keeps the focus when its part stops being a tab stop`, verification({
    component,
    category: "keyboard",
    states: ["focus"],
    variants: ["default"],
    note: "Chromium: the focused part stops being a tab stop. It keeps the focus and its tabindex, also after a blur event that leaves it the active element, as a change of window does (a synthetic event), and gives the tabindex up once the focus leaves.",
  }), async ({ page }) => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/held-focus.ts").then(() => undefined));
    const root = page.locator("#held-focus");
    await before?.(root);
    const part = root.locator(control);
    // Two frames: the browser takes the focus from an element without tabindex when it next renders.
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await expect(part).toHaveAttribute("tabindex", "0");
    await part.focus();
    await change(root);
    await changed(root);
    await settle();
    await expect(part).toBeFocused();
    await expect(part).toHaveAttribute("tabindex", "0");
    await part.evaluate(el => el.dispatchEvent(new FocusEvent("blur")));
    await settle();
    await expect(part).toBeFocused();
    await part.evaluate(el => el.blur());
    await expect(part).not.toHaveAttribute("tabindex");
  });
}
