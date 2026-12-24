import { readdirSync } from "node:fs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Every fixture that draws the kit by itself: not the comparison and server-rendering ones, nor the empty harness.
const fixtures = readdirSync(new URL(".", import.meta.url))
  .filter((name) => name.endsWith(".ts") && !/^(?:parity|harness)|-ssr\.ts$/.test(name))
  .sort();
const GROUPS = 8;

for (let group = 0; group < GROUPS; group += 1) {
  test(`no component leaves its small text at the browser's size (A417, ${group + 1} of ${GROUPS})`, verification({
    component: "j3messagebubble",
    category: "rendering",
    states: ["default"],
    variants: ["small-text"],
    note: "Chromium computed font sizes at the default desktop size, over every package browser fixture as it first draws. Each <small> a component's own template draws must have a font size from a stylesheet. Small text in closed panels, in states no fixture opens, or passed in by the page is not covered.",
  }), async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "A font size rule does not depend on this width.");
    test.setTimeout(90_000);
    const left = {};
    const seen = {};
    for (const name of fixtures.filter((_, index) => index % GROUPS === group)) {
      await page.goto("/tests/browser/harness.html");
      await page.evaluate((file) => import(`/tests/browser/${file}`).then(() => undefined), name);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const found = await page.evaluate(() => {
        // The first layer has the lowest priority, so only text no rule sizes takes this size.
        document.head.insertAdjacentHTML("afterbegin", "<style>@layer small-text-probe { small { font-size: 77px; } }</style>");
        const own = [...document.querySelectorAll("small")]
          .map((el) => ({ el, file: el.__vnode?.ctx?.type?.__file ?? "" }))
          .filter(({ file }) => /\/packages\/ui\/src\//.test(file));
        return {
          files: own.map(({ file }) => file.split("/").pop()),
          unsized: own.filter(({ el }) => getComputedStyle(el).fontSize === "77px")
            .map(({ el, file }) => `${file.split("/").pop()} ${el.className || "(no class)"}`),
        };
      });
      seen[name] = found.files;
      if (found.unsized.length) left[name] = [...new Set(found.unsized)];
    }
    expect(left).toEqual({});
    // The sweep does see a component's own small text: the messages have some.
    if ("chat-messages.ts" in seen) expect(seen["chat-messages.ts"]).toContain("J3MessageBubble.vue");
  });
}
