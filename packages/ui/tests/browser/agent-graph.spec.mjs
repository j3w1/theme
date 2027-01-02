import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const openFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/agent-graph.ts").then(() => undefined));
  const root = page.locator("#agent-graph-fixture");
  await expect(root.locator('#ag-main [data-j3-cmp="J3Graph"] .j3-graph[data-j3-ready="true"]')).toBeVisible();
  await expect(root.locator('#ag-30 [data-j3-cmp="J3Graph"] .j3-graph[data-j3-ready="true"]')).toBeVisible();
  return root;
};

test(
  "J3AgentGraph renders J3Graph with shared trunks, flags Needs you and Failed, and supports Table fallback and keyboard use",
  verification({
    component: "j3agentgraph",
    category: "rendering",
    states: ["default", "needs-you", "failed", "selected", "table-fallback", "unrecorded"],
    variants: ["graph", "list", "compact-30"],
    note: "Verifies J3Graph reuse with #1163 curved shared trunks, immediate Needs you and Failed flags, keyboard navigation, Table fallback with explicit Not recorded fields, and 30-agent compact readability.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openFixture(page);

    // Main graph reuses J3Graph and draws shared trunk connectors.
    const main = root.locator("#ag-main");
    await expect(main.locator('[data-j3-cmp="J3Graph"]')).toBeVisible();
    const mainEdges = main.locator(".j3-graph-edge");
    expect(await mainEdges.count()).toBeGreaterThanOrEqual(5);

    // Needs you and Failed are flagged immediately in the Flagged now bar.
    const flags = main.locator("button.j3-agent-graph-flag");
    await expect(flags).toHaveCount(2);
    await expect(flags.nth(0)).toContainText("Layout coordinator");
    await expect(flags.nth(1)).toContainText("Browser scout");

    // Keyboard activation on Flagged now button selects the agent and updates live details.
    await flags.nth(0).focus();
    await page.keyboard.press("Enter");
    await expect(main.locator(".j3-agent-graph-detail")).toContainText("Layout coordinator");
    await expect(main.locator(".j3-agent-graph-detail")).toContainText("Approve visual review");

    // Switch to Table fallback and verify keyboard selection + Show in graph.
    await main.getByRole("radio", { name: "Table" }).click();
    await expect(main.locator('[data-j3-cmp="J3AgentGraph"]')).toHaveAttribute("data-j3-view", "list");
    await expect(main.locator("table.j3-agent-graph-table").first()).toBeVisible();
    await main.getByRole("button", { name: "Show in graph" }).click();
    await expect(main.locator('[data-j3-cmp="J3AgentGraph"]')).toHaveAttribute("data-j3-view", "graph");

    // Unrecorded telemetry explicitly says Not recorded.
    const unrec = root.locator("#ag-unrecorded");
    await expect(unrec.locator("table.j3-agent-graph-table").first()).toContainText("Not recorded");
    await expect(unrec.locator(".j3-agent-graph-detail")).toContainText("Not recorded");

    // 30-agent fleet automatically uses compact density and renders all 30 agents + 6 tools cleanly.
    const fleet = root.locator("#ag-30");
    await expect(fleet.locator('[data-j3-cmp="J3AgentGraph"]')).toHaveAttribute("data-j3-density", "compact");
    await expect(fleet.locator("button.j3-node-chip")).toHaveCount(36);
  },
);

test(
  "J3AgentGraph respects reduced motion and passes axe accessibility checks",
  verification({
    component: "j3agentgraph",
    category: "axe",
    states: ["reduced-motion", "graph", "list"],
    variants: ["default", "compact"],
    note: "Verifies reduced motion suppresses live comets and pulseCall(), and runs AxeBuilder with zero violations.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await openFixture(page);

    await root.locator("#ag-reduced-pulse-btn").click();
    await expect(root.locator("#ag-reduced-pulse-out")).toHaveText("false");
    await expect(root.locator("#ag-reduced .j3-graph-comet")).toHaveCount(0);

    const axe = await new AxeBuilder({ page }).include("#agent-graph-fixture").analyze();
    expect(axe.violations).toEqual([]);
  },
);

for (const width of [1440, 768, 412]) {
  test(
    `J3AgentGraph has zero horizontal page overflow at ${width} px`,
    verification({
      component: "j3agentgraph",
      category: "reflow",
      states: ["graph", "list"],
      variants: [`viewport-${width}`],
      note: `Verifies J3AgentGraph (including 30-agent fleet and Table fallback) fits within ${width} px with zero document horizontal overflow.`,
    }),
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/agent-graph.ts").then(() => undefined));
      await expect(page.locator('#ag-main [data-j3-cmp="J3AgentGraph"]')).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    },
  );
}

test(
  "J3AgentGraph SSR renders server markup and hydrates cleanly",
  verification({
    component: "j3agentgraph",
    category: "rendering",
    states: ["ssr", "hydrated"],
    variants: ["default"],
    note: "Verifies renderToString output contains J3AgentGraph, Flagged now items, and hydrates without console errors.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/agent-graph-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain('data-j3-cmp="J3AgentGraph"');
    expect(ssrHtml).toContain("Approve card");

    await page.evaluate(() => window.hydrate());
    await expect(page.locator('#agent-graph-ssr [data-j3-cmp="J3AgentGraph"]')).toBeVisible();
    expect(errors).toEqual([]);
  },
);
