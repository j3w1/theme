import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import UI, { J3ActivityRow, J3Button, J3Icon, J3ListRow, J3Provider } from "../src/index";
import { isExternal, linkAttrs, safeUrl } from "../src/primitives/row-url";

describe("URL safety helper (F01)", () => {
  it("allows http(s) with host, mailto, anchors, queries, and relative paths", () => {
    expect(safeUrl("https://example.com/orders/14")).toBe("https://example.com/orders/14");
    expect(safeUrl("  HTTP://EXAMPLE.COM/path  ")).toBe("HTTP://EXAMPLE.COM/path");
    expect(safeUrl("mailto:ops@example.com")).toBe("mailto:ops@example.com");
    expect(safeUrl("#section-2")).toBe("#section-2");
    expect(safeUrl("?page=2&sort=asc")).toBe("?page=2&sort=asc");
    expect(safeUrl("/orders/14")).toBe("/orders/14");
    expect(safeUrl("./items/row")).toBe("./items/row");
    expect(safeUrl("../parent")).toBe("../parent");
    expect(safeUrl("docs/guide.md")).toBe("docs/guide.md");

    expect(isExternal("https://example.com")).toBe(true);
    expect(isExternal("http://example.com")).toBe(true);
    expect(isExternal("/orders/14")).toBe(false);
    expect(isExternal("mailto:ops@example.com")).toBe(false);

    expect(linkAttrs("https://example.com/a")).toEqual({
      href: "https://example.com/a",
      external: true,
      target: "_blank",
      rel: "noopener noreferrer",
    });
    expect(linkAttrs("/orders/14")).toEqual({
      href: "/orders/14",
      external: false,
    });
  });

  it("refuses unsafe schemes, network-path URLs, empty values, objects, and control chars", () => {
    const refused: unknown[] = [
      null,
      undefined,
      "",
      "   ",
      {},
      "javascript:alert(1)",
      "  JAVASCRIPT:alert(1)",
      "\x01javascript:alert(1)",
      "java\x00script:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:image/svg+xml,<svg/>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://files.example.com/a",
      "tel:+123456789",
      "blob:https://example.com/1234",
      "//evil.example/phish",
      "\\\\evil.example\\share",
      "/\\evil.example",
      "\\/evil.example",
      "https://",
      "https:///no-host",
      "http://?only-query",
      "mailto:",
      "https://example.com/\nnewline",
      "/path/\u007fdel",
      // a2.10: edge C0/C1 control characters on otherwise benign paths must be rejected BEFORE space trimming
      "/orders\0",
      "\0/orders",
      "/orders\t",
      "\t/orders",
      "/orders\n",
      "\n/orders",
      "/orders\r",
      "\r/orders",
      "/orders\u000b",
      "/orders\u000c",
      "/orders\u001f",
      "\u001f/orders",
      "/orders\u007f",
      "/orders\u0085",
    ];
    for (const raw of refused) {
      expect(safeUrl(raw), `safeUrl(${JSON.stringify(raw)})`).toBeNull();
      expect(linkAttrs(raw), `linkAttrs(${JSON.stringify(raw)})`).toBeNull();
    }
  });
});

describe("J3ListRow", () => {
  it("renders title, meta, detail, value, time, state (J3Status), count (J3Badge), and content selection", () => {
    const wrapper = mount(J3ListRow, {
      props: {
        title: "Order R14",
        meta: "18 labels · Today",
        detail: "Ready to dispatch",
        value: "$84",
        time: "14:25",
        state: "ok",
        count: 1200,
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3ListRow");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-data-row");
    expect(wrapper.classes()).toContain("j3-list-row");
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Order R14");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("18 labels · Today");
    expect(wrapper.get(".j3-row-content > span").text()).toBe("Ready to dispatch");
    expect(wrapper.get('[data-j3-cmp="J3Status"]').text()).toContain("OK");
    expect(wrapper.get(".j3-end").text()).toContain("$84");
    expect(wrapper.get(".j3-end > small").text()).toBe("14:25");
    expect(wrapper.get('[data-j3-cmp="J3Badge"]').text()).toBe("1,200");
    expect(wrapper.find(".j3-row-action").exists()).toBe(false);
  });

  it("renders leading, default, meta, trailing, and actions slots", () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Ignored", meta: "Ignored" },
      slots: {
        leading: () => h(J3Icon, { name: "file" }),
        default: () => h("strong", "Custom title"),
        meta: () => h("small", "Custom meta"),
        trailing: () => h("span", { class: "j3-custom-end" }, "End"),
        actions: () => h(J3Button, null, () => "Open"),
      },
    });
    expect(wrapper.find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Custom title");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("Custom meta");
    expect(wrapper.get(".j3-custom-end").text()).toBe("End");
    expect(wrapper.get(".j3-row-actions button").text()).toBe("Open");
  });

  it("renders button overlay when interactive or onActivate is bound, and emits activate + select", async () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Order R14", interactive: true },
    });
    expect(wrapper.classes()).toContain("j3-row-has-action");
    const action = wrapper.get("button.j3-row-action");
    expect(action.attributes("type")).toBe("button");
    expect(action.attributes("aria-label")).toBe("Order R14");
    await action.trigger("click");
    expect(wrapper.emitted("activate")).toHaveLength(1);
    expect(wrapper.emitted("select")).toHaveLength(1);

    let activated = 0;
    const viaHandler = mount(J3ListRow, {
      props: { title: "Via handler", onActivate: () => { activated += 1; } },
    });
    await viaHandler.get("button.j3-row-action").trigger("click");
    expect(activated).toBe(1);
    expect(viaHandler.emitted("select")).toHaveLength(1);
  });

  it.each([["J3ListRow", J3ListRow], ["J3ActivityRow", J3ActivityRow]])("%s gives aria-expanded and aria-controls to its button or link alone (#368)", (_name, Row) => {
    const attrs = { "aria-expanded": "true", "aria-controls": "allocation", id: "row", class: "mine", "data-x": "1" };
    for (const [action, more] of [["button", { interactive: true }], ["a", { href: "#allocation" }]] as const) {
      const row = mount(Row, { props: { title: "Transfer", ...more }, attrs });
      expect(row.get(`${action}.j3-row-action`).attributes()).toMatchObject({ "aria-expanded": "true", "aria-controls": "allocation" });
      expect(row.attributes()).toMatchObject({ id: "row", "data-x": "1" });
      expect(row.classes()).toEqual(expect.arrayContaining(["j3-data-row", "mine"]));
      expect(row.attributes("aria-expanded")).toBeUndefined();
      expect(row.attributes("aria-controls")).toBeUndefined();
      row.unmount();
    }
    // Without an action nothing else can carry them, so they stay where the app put them.
    const plain = mount(Row, { props: { title: "Transfer" }, attrs });
    expect(plain.attributes("aria-controls")).toBe("allocation");
    plain.unmount();
  });

  it("renders safe href as anchor (external gets target/rel), and refuses unsafe href", () => {
    const internal = mount(J3ListRow, {
      props: { title: "Order R14", href: "/orders/14" },
    });
    const a1 = internal.get("a.j3-row-action");
    expect(a1.attributes("href")).toBe("/orders/14");
    expect(a1.attributes("target")).toBeUndefined();
    expect(a1.attributes("rel")).toBeUndefined();
    expect(a1.classes()).not.toContain("j3-row-action--external");

    const external = mount(J3ListRow, {
      props: { title: "Docs", href: "https://example.com/docs" },
    });
    const a2 = external.get("a.j3-row-action");
    expect(a2.attributes("href")).toBe("https://example.com/docs");
    expect(a2.attributes("target")).toBe("_blank");
    expect(a2.attributes("rel")).toBe("noopener noreferrer");
    expect(a2.classes()).toContain("j3-row-action--external");
    // The row draws no arrow, so its name says that it opens a new tab (#795).
    expect(a2.attributes("aria-label")).toBe("Docs (opens in a new tab)");
    expect(a1.attributes("aria-label")).not.toContain("new tab");

    // Refused href without interactive renders plain non-link row
    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "//evil.example"]) {
      const plain = mount(J3ListRow, { props: { title: "Bad", href: bad } });
      expect(plain.find("a").exists()).toBe(false);
      expect(plain.find(".j3-row-action").exists()).toBe(false);

      // Refused href with interactive falls back to button (not anchor)
      const fallback = mount(J3ListRow, { props: { title: "Bad", href: bad, interactive: true } });
      expect(fallback.find("a").exists()).toBe(false);
      expect(fallback.get("button.j3-row-action").attributes("type")).toBe("button");
    }
  });

  it("marks unread and active states (including aria-current) and blocks activate/select/navigation when disabled without making root inert", async () => {
    const active = mount(J3ListRow, {
      props: { title: "Default", active: true, unread: true, interactive: true },
    });
    expect(active.classes()).toContain("j3-list-row--active");
    expect(active.classes()).toContain("j3-list-row--unread");
    expect(active.get("button.j3-row-action").attributes("aria-current")).toBe("true");
    expect(active.attributes("aria-current")).toBeUndefined();

    const activeStatic = mount(J3ListRow, {
      props: { title: "Static active", active: true },
    });
    expect(activeStatic.attributes("aria-current")).toBe("true");

    const disabledBtn = mount(J3ListRow, {
      props: { title: "Locked", interactive: true, disabled: true },
      slots: { actions: () => h(J3Button, null, () => "Inspect") },
    });
    expect(disabledBtn.attributes("aria-disabled")).toBe("true");
    // a2.11 + a4.5: disabled root stays hit-testable (not inert), static text stays accessible to AT, and actions/slotted controls are inert
    expect(disabledBtn.attributes("inert")).toBeUndefined();
    expect(disabledBtn.get(".j3-row-content").attributes("inert")).toBeUndefined();
    expect(disabledBtn.get(".j3-row-actions").attributes("inert")).toBeDefined();
    const btn = disabledBtn.get("button.j3-row-action");
    expect(btn.attributes("disabled")).toBeDefined();
    await btn.trigger("click");
    expect(disabledBtn.emitted("activate")).toBeUndefined();
    expect(disabledBtn.emitted("select")).toBeUndefined();

    const disabledLink = mount(J3ListRow, {
      props: { title: "Locked link", href: "https://example.com", disabled: true },
    });
    expect(disabledLink.attributes("inert")).toBeUndefined();
    const anchor = disabledLink.get("a.j3-row-action");
    expect(anchor.attributes("href")).toBeUndefined();
    expect(anchor.attributes("target")).toBeUndefined();
    expect(anchor.attributes("rel")).toBeUndefined();
    expect(anchor.attributes("aria-disabled")).toBe("true");
    expect(anchor.attributes("aria-label")).toBe("Locked link");
    await anchor.trigger("click");
    expect(disabledLink.emitted("activate")).toBeUndefined();
    expect(disabledLink.emitted("select")).toBeUndefined();
  });

  it("reacts to dynamic onActivate and #actions add/remove on both J3ListRow and J3ActivityRow (a2.4, a2.5)", async () => {
    const origMatchMedia = window.matchMedia;
    const listeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    })) as unknown as typeof window.matchMedia;

    try {
      for (const RowCmp of [J3ListRow, J3ActivityRow]) {
        const hasActivate = ref(false);
        const hasActions = ref(false);
        const activated = ref(0);

        const Host = defineComponent({
          setup() {
            return () =>
              h(
                RowCmp,
                {
                  title: "Dynamic row",
                  ...(hasActivate.value ? { onActivate: () => { activated.value += 1; } } : {}),
                },
                hasActions.value
                  ? { actions: () => h(J3Button, { class: "j3-test-act" }, () => "Act") }
                  : {},
              );
          },
        });

        const wrapper = mount(Host);
        await nextTick();
        expect(wrapper.find(".j3-row-action").exists()).toBe(false);
        expect(wrapper.find(".j3-row-more").exists()).toBe(false);
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Dynamically add onActivate listener
        hasActivate.value = true;
        await nextTick();
        expect(wrapper.find("button.j3-row-action").exists()).toBe(true);
        await wrapper.get("button.j3-row-action").trigger("click");
        expect(activated.value).toBe(1);

        // Dynamically remove onActivate listener
        hasActivate.value = false;
        await nextTick();
        expect(wrapper.find(".j3-row-action").exists()).toBe(false);

        // Dynamically add #actions on coarse pointer -> toggle appears, actions collapsed
        hasActions.value = true;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(true);
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("false");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Expand actions
        await wrapper.get(".j3-row-more").trigger("click");
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("true");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(true);

        // Remove expanded #actions -> hides both toggle and wrapper, and collapses state
        hasActions.value = false;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(false);
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        // Re-adding #actions starts collapsed
        hasActions.value = true;
        await nextTick();
        expect(wrapper.find(".j3-row-more").exists()).toBe(true);
        expect(wrapper.get(".j3-row-more").attributes("aria-expanded")).toBe("false");
        expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

        wrapper.unmount();
      }
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it("tracks initiating touch identifier and cancels swipe on multi-touch or touchcancel (a2.17)", async () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;

    try {
      const wrapper = mount(J3ListRow, {
        props: { title: "Swipe row" },
        slots: { actions: () => h(J3Button, null, () => "Archive") },
      });
      await nextTick();
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      const makeTouch = (identifier: number, clientX: number, clientY = 10) => ({ identifier, clientX, clientY });

      // Multi-touch (second finger lands) cancels swipe
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200)] });
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200), makeTouch(2, 240)] });
      await wrapper.trigger("touchend", { touches: [makeTouch(2, 240)], changedTouches: [makeTouch(1, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // touchcancel clears gesture state so subsequent touchend does not expand
      await wrapper.trigger("touchstart", { touches: [makeTouch(3, 200)] });
      await wrapper.trigger("touchcancel");
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(3, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // Mismatched touch identifier in touchend is ignored
      await wrapper.trigger("touchstart", { touches: [makeTouch(4, 200)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(99, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      // Valid single-finger swipe left expands, swipe right collapses
      await wrapper.trigger("touchstart", { touches: [makeTouch(5, 200)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(5, 120)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(true);

      await wrapper.trigger("touchstart", { touches: [makeTouch(6, 120)] });
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(6, 200)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);

      wrapper.unmount();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});

describe("J3ActivityRow", () => {
  it("renders compact activity row with status, time, actions, unread, and safe href", async () => {
    const wrapper = mount(J3ActivityRow, {
      props: {
        title: "Packing list",
        meta: "Last sync",
        time: "14:25",
        state: "failed",
        unread: true,
        interactive: true,
      },
      slots: {
        actions: () => h(J3Button, null, () => "Retry"),
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3ActivityRow");
    expect(wrapper.classes()).toContain("j3-data-row");
    expect(wrapper.classes()).toContain("j3-activity-row");
    expect(wrapper.classes()).toContain("j3-activity-row--unread");
    expect(wrapper.get('[data-j3-cmp="J3Status"]').text()).toContain("Failed");
    expect(wrapper.get(".j3-row-content > strong").text()).toBe("Packing list");
    expect(wrapper.get(".j3-row-content > small").text()).toBe("Last sync");
    expect(wrapper.get(".j3-end > small").text()).toBe("14:25");
    expect(wrapper.get(".j3-row-actions button").text()).toBe("Retry");
    await wrapper.get("button.j3-row-action").trigger("click");
    expect(wrapper.emitted("activate")).toHaveLength(1);
    expect(wrapper.emitted("select")).toHaveLength(1);

    const refused = mount(J3ActivityRow, { props: { title: "Bad", href: "javascript:void(0)" } });
    expect(refused.find("a").exists()).toBe(false);
    expect(refused.find(".j3-row-action").exists()).toBe(false);
  });
});

describe("SSR, hydration, and CSS token contract", () => {
  it("renders J3ListRow and J3ActivityRow via SSR and hydrates without warnings", async () => {
    const App = {
      setup() {
        return () => h(J3Provider, null, () => h("div", [
          h(J3ListRow, { title: "Order R14", meta: "18 labels · Today", value: "$84", interactive: true }),
          h(J3ActivityRow, { title: "Packing list", meta: "Last sync", time: "14:25", state: "failed" }, {
            actions: () => h(J3Button, null, () => "Retry"),
          }),
        ]));
      },
    };
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3ListRow"');
    expect(html).toContain('data-j3-cmp="J3ActivityRow"');

    const warnings: string[] = [];
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.config.warnHandler = (msg) => warnings.push(msg);
    app.mount(host);
    await nextTick();
    expect(warnings).toEqual([]);
    app.unmount();
    host.remove();
  });

  it("keeps list CSS free of literal colours, px font sizes, and disabled hover lifts (A31)", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const slice =
      readFileSync(path.join(dir, "../src/styles/components/j3listrow.css"), "utf8") +
      "\n" +
      readFileSync(path.join(dir, "../src/styles/components/j3activityrow.css"), "utf8");
    expect(slice).toContain("/* J3ListRow");
    expect(slice).toContain("/* J3ActivityRow");
    expect(slice).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(slice).not.toMatch(/font-size\s*:\s*[^;]*\dpx/i);
    expect(slice).not.toMatch(/line-height\s*:\s*[^;]*\dpx/i);
    // Disabled hover guard (A31)
    expect(slice).toMatch(/:not\(\[aria-disabled="true"\]\)/);
    // a2.12: forced-colors active maps active rows to Highlight / HighlightText
    expect(slice).toMatch(/@media\s*\(forced-colors:\s*active\)[\s\S]*background-color:\s*Highlight[\s\S]*color:\s*HighlightText/);
    // a2.13: standalone prefers-reduced-motion: reduce + provider motion="reduce" without var(--
    expect(slice).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.j3-data-row/);
    const providerReduce = slice.match(/:where\(\.j3-provider\[data-j3-motion="reduce"\]\)[^{]*\{[^}]*\}/);
    expect(providerReduce).not.toBeNull();
    expect(providerReduce![0]).not.toContain("var(--");
    // a2.14: select and label elevated above .j3-row-action overlay
    expect(slice).toMatch(/:is\([^)]*\bselect\b[^)]*\blabel\b[^)]*\):not\(\.j3-row-action\)/);
  });
});

describe("Review a4 regressions (a4.1-a4.2, a4.5-a4.6, a4.10-a4.11)", () => {
  it("a4.1 & a4.2: J3ListRow and J3ActivityRow reactively add/remove .j3-row-action when onActivate changes under a stable key", async () => {
    for (const Cmp of [J3ListRow, J3ActivityRow]) {
      const enabled = ref(false);
      let clicks = 0;
      const handler = () => { clicks += 1; };
      const Host = defineComponent({
        setup() {
          return () =>
            h(Cmp, {
              title: "Row",
              onActivate: enabled.value ? handler : undefined,
            });
        },
      });
      const wrapper = mount(Host);
      expect(wrapper.find(".j3-row-action").exists()).toBe(false);

      enabled.value = true;
      await nextTick();
      expect(wrapper.find("button.j3-row-action").exists()).toBe(true);
      await wrapper.get("button.j3-row-action").trigger("click");
      expect(clicks).toBe(1);

      enabled.value = false;
      await nextTick();
      expect(wrapper.find(".j3-row-action").exists()).toBe(false);
      wrapper.unmount();
    }
  });


  it("a4.5: disabled rows block slotted controls in leading/trailing/actions while keeping static text accessible", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Frozen order", meta: "Read-only details", value: "$84", disabled: disabled.value },
            {
              leading: () => h("input", { type: "checkbox", id: "lead-cb" }),
              trailing: () => h("select", { id: "trail-sel" }, [h("option", { value: "a" }, "A")]),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    // Static text containers must NOT be inert (AT can still read title/meta)
    expect(wrapper.get(".j3-row-content").attributes("inert")).toBeUndefined();
    expect((wrapper.get(".j3-row-content").element as HTMLElement).inert).not.toBe(true);
    // Slotted interactive controls in leading & trailing are removed from tab order and cannot hold focus
    const cb = wrapper.get("#lead-cb").element as HTMLElement;
    const sel = wrapper.get("#trail-sel").element as HTMLElement;
    expect(cb.getAttribute("tabindex")).toBe("-1");
    expect(sel.getAttribute("tabindex")).toBe("-1");
    cb.focus();
    expect(document.activeElement).not.toBe(cb);
    sel.focus();
    expect(document.activeElement).not.toBe(sel);

    // Toggling disabled back to false restores them cleanly
    disabled.value = false;
    await nextTick();
    expect(cb.getAttribute("tabindex")).toBeNull();
    expect(sel.getAttribute("tabindex")).toBeNull();
    wrapper.unmount();
  });

  it("a4.6, a23.3 & a23.4: forced-colors active rule scopes HighlightText away from active+disabled rows and covers coarse-pointer .j3-row-more svg", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const listCss = readFileSync(path.join(dir, "../src/styles/components/j3listrow.css"), "utf8");
    const actCss = readFileSync(path.join(dir, "../src/styles/components/j3activityrow.css"), "utf8");
    const listFc = listCss.slice(listCss.indexOf("@media (forced-colors: active)"));
    const actFc = actCss.slice(actCss.indexOf("@media (forced-colors: active)"));
    expect(listFc).toContain('.j3-list-row--active:not([aria-disabled="true"])');
    expect(actFc).toContain('.j3-activity-row--active:not([aria-disabled="true"])');
    expect(listFc).toContain('.j3-data-row.j3-list-row.j3-list-row--active:not([aria-disabled="true"]) > .j3-row-more svg');
    expect(actFc).toContain('.j3-data-row.j3-activity-row.j3-activity-row--active:not([aria-disabled="true"]) > .j3-row-more svg');
  });

  it("a4.10: RowCore forwards explicit selectable override to built-in J3Status and J3Badge while keeping defaults when omitted", () => {
    const explicit = mount(J3ActivityRow, {
      props: { title: "Job", state: "failed", count: 3, selectable: false },
    });
    expect(explicit.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("false");
    expect(explicit.get('[data-j3-cmp="J3Badge"]').attributes("data-j3-selectable")).toBe("false");

    const omitted = mount(J3ActivityRow, {
      props: { title: "Job", state: "failed", count: 3 },
    });
    expect(omitted.get('[data-j3-cmp="J3Status"]').attributes("data-j3-selectable")).toBe("true");
    expect(omitted.get('[data-j3-cmp="J3Badge"]').attributes("data-j3-selectable")).toBe("false");
  });

  it("a4.11: a second finger starting and ending outside the row cancels an in-progress swipe", async () => {
    const origMatchMedia = window.matchMedia;
    window.matchMedia = (() => ({
      matches: true,
      media: "(pointer: coarse)",
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    try {
      const wrapper = mount(J3ListRow, {
        props: { title: "Swipe row" },
        slots: { actions: () => h(J3Button, null, () => "Archive") },
        attachTo: document.body,
      });
      const makeTouch = (id: number, x: number) => ({ identifier: id, clientX: x, clientY: 10 }) as Touch;
      await wrapper.trigger("touchstart", { touches: [makeTouch(1, 200)] });
      // Second finger taps outside the row and lifts before finger 1 ends
      window.dispatchEvent(new Event("touchstart", { bubbles: true }));
      await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(1, 100)] });
      expect(wrapper.find(".j3-row-actions").exists()).toBe(false);
      wrapper.unmount();
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});

describe("Review a5 regressions (a5.2-a5.3)", () => {


  it("a5.2: disabled rows disable native <details><summary> and controls dynamically added by slotted child components", async () => {
    const showLateBtn = ref(false);
    const ChildSlot = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("details", { id: "row-details" }, [h("summary", { id: "row-summary" }, "More info"), h("p", "Body")]),
            showLateBtn.value ? h("button", { id: "late-child-btn", type: "button" }, "Late") : null,
          ]);
      },
    });
    const wrapper = mount(J3ListRow, {
      props: { title: "Frozen", disabled: true },
      slots: { default: () => h(ChildSlot) },
      attachTo: document.body,
    });
    await nextTick();
    const summary = wrapper.get("#row-summary").element as HTMLElement;
    expect(summary.getAttribute("tabindex")).toBe("-1");
    summary.focus();
    expect(document.activeElement).not.toBe(summary);
    summary.click();
    expect((wrapper.get("#row-details").element as HTMLDetailsElement).open).toBe(false);

    // Child component updates independently without updating RowCore
    showLateBtn.value = true;
    await nextTick();
    await new Promise((r) => setTimeout(r, 0));
    const lateBtn = wrapper.get("#late-child-btn").element as HTMLElement;
    expect(lateBtn.getAttribute("tabindex")).toBe("-1");
    lateBtn.focus();
    expect(document.activeElement).not.toBe(lateBtn);
    wrapper.unmount();
  });

  it("a5.3: enabling a disabled row preserves an owner's independent inert=true set while the row was disabled", async () => {
    const rowDisabled = ref(true);
    const btnInert = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: rowDisabled.value },
            {
              leading: () => h("button", { id: "owner-btn", type: "button", inert: btnInert.value || undefined }, "Act"),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const btn = wrapper.get("#owner-btn").element as HTMLElement;
    // Owner sets inert=true while the row is disabled
    btnInert.value = true;
    await nextTick();
    // Row becomes enabled — owner's inert=true MUST remain intact
    rowDisabled.value = false;
    await nextTick();
    expect(btn.inert).toBe(true);
    wrapper.unmount();
  });

});

describe("Review a6 regressions (a6.1-a6.2)", () => {
  it("a6.1: disabling a row moves existing focus out of a focused slotted input and never traps Tab", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("input", { id: "focused-lead", type: "text" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const input = wrapper.get("#focused-lead").element as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);

    // Disabling the row must immediately blur existing focus
    disabled.value = true;
    await nextTick();
    expect(document.activeElement).not.toBe(input);

    // Tab keydown on the disabled row must NOT be defaultPrevented (no keyboard trap)
    const tabEv = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    input.dispatchEvent(tabEv);
    expect(tabEv.defaultPrevented).toBe(false);
    wrapper.unmount();
  });

  it("a6.2: preserves owner tabindex updates both while row stays disabled and in the same render that enables it", async () => {
    // Sequence 1: omitted -> "0" while row stays disabled, then enabled later
    const disabled = ref(true);
    const tab = ref<string | undefined>(undefined);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("button", { id: "tab-btn", type: "button", tabindex: tab.value }, "Go") },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const btn = wrapper.get("#tab-btn").element as HTMLElement;
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "0";
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("0");

    // Sequence 2: disable again, then change tabindex to "2" AND enable in the same render
    disabled.value = true;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "2";
    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("2");
    wrapper.unmount();
  });
});

describe("Review a7 regressions (a7.1, a7.2)", () => {
  it("a7.1: preserves owner tabindex='-1' writes made while disabled or in the same render that re-enables the row", async () => {
    const disabled = ref(false);
    const tab = ref<string | undefined>("0");
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("button", { id: "tab-neg-btn", type: "button", tabindex: tab.value }, "Go") },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const btn = wrapper.get("#tab-neg-btn").element as HTMLElement;
    expect(btn.getAttribute("tabindex")).toBe("0");

    // Sequence 1: disable row, then owner sets tabindex="-1" while disabled, then re-enable
    disabled.value = true;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "-1";
    await nextTick();
    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    // Sequence 2: reset to "0", disable row, then owner sets tabindex="-1" in the SAME render that re-enables
    tab.value = "0";
    await nextTick();
    disabled.value = true;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");

    tab.value = "-1";
    disabled.value = false;
    await nextTick();
    expect(btn.getAttribute("tabindex")).toBe("-1");
    wrapper.unmount();
  });

  it("a7.2: disabling a row blurs an already-focused SVGElement child (e.g. focusable <svg tabindex='0'>)", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            {
              leading: () =>
                h("svg", { id: "focused-svg", tabindex: "0", viewBox: "0 0 16 16" }, [
                  h("circle", { cx: "8", cy: "8", r: "4" }),
                ]),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const svg = wrapper.get("#focused-svg").element as SVGElement;
    expect(svg instanceof HTMLElement).toBe(false);
    let blurred = false;
    const origBlur = typeof (svg as unknown as { blur?: () => void }).blur === "function"
      ? (svg as unknown as { blur: () => void }).blur.bind(svg)
      : undefined;
    (svg as unknown as { blur: () => void }).blur = () => {
      blurred = true;
      origBlur?.();
    };
    if (typeof (svg as unknown as { focus?: () => void }).focus === "function") {
      (svg as unknown as { focus: () => void }).focus();
    }
    const origActiveDesc = Object.getOwnPropertyDescriptor(document, "activeElement");
    const activeGetter = () => (blurred ? document.body : svg);
    Object.defineProperty(document, "activeElement", { configurable: true, get: activeGetter });
    try {
      expect(document.activeElement).toBe(svg);
      disabled.value = true;
      await nextTick();
      expect(blurred).toBe(true);
      expect(document.activeElement).not.toBe(svg);
      expect(svg.getAttribute("tabindex")).toBe("-1");
    } finally {
      if (origActiveDesc) Object.defineProperty(document, "activeElement", origActiveDesc);
      else delete (document as unknown as Record<string, unknown>).activeElement;
      wrapper.unmount();
    }
  });

  it("a8.1: catches slotted controls inserted synchronously during blur or tabindex suppression", async () => {
    // Path 1: initial disable blurs focused child whose synchronous blur handler appends a new button
    const disabled = ref(false);
    const Host1 = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            {
              leading: () =>
                h("div", { id: "blur-host" }, [
                  h("input", {
                    id: "blur-input",
                    type: "text",
                    onBlur: () => {
                      const host = document.getElementById("blur-host");
                      if (host && !document.getElementById("blur-added-btn")) {
                        const b = document.createElement("button");
                        b.id = "blur-added-btn";
                        b.type = "button";
                        b.textContent = "Added on blur";
                        host.appendChild(b);
                      }
                    },
                  }),
                ]),
            },
          );
      },
    });
    const w1 = mount(Host1, { attachTo: document.body });
    try {
      const inp = w1.get("#blur-input").element as HTMLInputElement;
      inp.focus();
      expect(document.activeElement).toBe(inp);
      disabled.value = true;
      await nextTick();
      const addedOnBlur = w1.get("#blur-added-btn").element as HTMLElement;
      expect(addedOnBlur.getAttribute("tabindex")).toBe("-1");
    } finally {
      w1.unmount();
    }

    // Path 2: on an already-disabled row, a focusable child whose setAttribute('tabindex', '-1')
    // synchronously appends another button (like a custom element's attributeChangedCallback)
    const w2 = mount(J3ListRow, {
      props: { title: "Row", disabled: true },
      slots: { leading: () => h("div", { id: "ce-host" }) },
      attachTo: document.body,
    });
    try {
      const host = w2.get("#ce-host").element as HTMLElement;
      const customEl = document.createElement("div");
      customEl.id = "ce-child";
      customEl.setAttribute("tabindex", "0");
      const origSetAttr = customEl.setAttribute.bind(customEl);
      customEl.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1" && !document.getElementById("ce-added-btn")) {
          const b = document.createElement("button");
          b.id = "ce-added-btn";
          b.type = "button";
          b.textContent = "Added in callback";
          host.appendChild(b);
        }
      };
      host.appendChild(customEl);
      await new Promise((r) => setTimeout(r, 0));
      expect(customEl.getAttribute("tabindex")).toBe("-1");
      const addedInCb = w2.get("#ce-added-btn").element as HTMLElement;
      expect(addedInCb.getAttribute("tabindex")).toBe("-1");
    } finally {
      w2.unmount();
    }
  });

  it("a9.1: carries pending disabled-control suppression forward when a finite synchronous chain crosses the 8-pass limit", async () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Row", disabled: true },
      slots: { leading: () => h("div", { id: "chain-host" }) },
      attachTo: document.body,
    });
    try {
      const host = wrapper.get("#chain-host").element as HTMLElement;
      const CHAIN_LEN = 10; // crosses the 8-pass synchronous limit (items 0..9 -> final button #10)
      const nodes: HTMLElement[] = [];

      const attachStep = (idx: number) => {
        const el = document.createElement(idx === CHAIN_LEN ? "button" : "div");
        el.id = `chain-node-${idx}`;
        if (idx < CHAIN_LEN) {
          el.setAttribute("tabindex", "0");
          const origSetAttr = el.setAttribute.bind(el);
          el.setAttribute = (name: string, value: string) => {
            origSetAttr(name, value);
            if (name === "tabindex" && value === "-1" && !document.getElementById(`chain-node-${idx + 1}`)) {
              attachStep(idx + 1);
            }
          };
        } else {
          (el as HTMLButtonElement).type = "button";
          el.textContent = "Final chain button";
        }
        nodes.push(el);
        host.appendChild(el);
      };

      attachStep(0);
      // Wait for MutationObserver + queued continuation microtask(s) to settle.
      await new Promise((r) => setTimeout(r, 0));

      expect(nodes).toHaveLength(CHAIN_LEN + 1);
      for (const node of nodes) {
        expect(node.getAttribute("tabindex"), `${node.id} must be suppressed`).toBe("-1");
      }
      const finalBtn = document.getElementById(`chain-node-${CHAIN_LEN}`) as HTMLButtonElement;
      expect(finalBtn).not.toBeNull();
      expect(finalBtn.getAttribute("tabindex")).toBe("-1");

      // Re-enabling restores every control's original tabindex (null for the final native button, "0" for intermediate divs).
      await wrapper.setProps({ disabled: false });
      await nextTick();
      for (let i = 0; i < CHAIN_LEN; i += 1) {
        expect(nodes[i].getAttribute("tabindex")).toBe("0");
      }
      expect(finalBtn.getAttribute("tabindex")).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("a10.1 & a11.2: quarantines a synchronously resetting control with inert while disabled and restores on re-enable or detachment", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "rogue-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const rowRoot = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const host = wrapper.get("#rogue-host").element as HTMLElement;
      const rogue = document.createElement("button");
      rogue.type = "button";
      rogue.id = "rogue-control";
      rogue.setAttribute("tabindex", "0");
      let resets = 0;
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          resets += 1;
          // Persistently restores tabindex="0" synchronously on every suppression attempt.
          origSetAttr("tabindex", "0");
        }
      };
      host.appendChild(rogue);

      // Must yield to macrotask queue (setTimeout must resolve promptly, proving microtask queue is not starved).
      let macrotaskRan = false;
      await new Promise<void>((resolve) => {
        setTimeout(() => {
          macrotaskRan = true;
          resolve();
        }, 10);
      });
      expect(macrotaskRan).toBe(true);
      // Bounded retries: must stop attempting promptly and quarantine the offending control with inert.
      const countAfterYield = resets;
      await new Promise((r) => setTimeout(r, 25));
      expect(resets).toBe(countAfterYield);
      expect(countAfterYield).toBeGreaterThan(0);
      expect(countAfterYield).toBeLessThan(25);
      // Offending control is quarantined with inert while disabled, while row root stays non-inert.
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);
      expect(rowRoot.hasAttribute("inert")).toBe(false);
      expect(rowRoot.inert).toBe(false);

      // Re-enabling removes RowCore-added inert and restores owner's tabindex="0".
      disabled.value = false;
      await nextTick();
      expect(rogue.hasAttribute("inert")).toBe(false);
      expect(rogue.inert).toBe(false);
      expect(rogue.getAttribute("tabindex")).toBe("0");

      // Re-disabling quarantines it again, and detaching it from the disabled row removes RowCore-added inert.
      disabled.value = true;
      await nextTick();
      await new Promise((r) => setTimeout(r, 10));
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);
      rogue.remove();
      await new Promise((r) => setTimeout(r, 0));
      expect(rogue.hasAttribute("inert")).toBe(false);
      expect(rogue.inert).toBe(false);
      expect(rogue.getAttribute("tabindex")).toBe("0");
    } finally {
      wrapper.unmount();
    }
  });

  it("a11.1 & a11.2: bounds microtask-restoring controls without starving macrotasks, quarantines with inert, and restores on re-enable", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "micro-rogue-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const rowRoot = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const host = wrapper.get("#micro-rogue-host").element as HTMLElement;
      const rogue = document.createElement("button");
      rogue.type = "button";
      rogue.id = "micro-rogue-control";
      rogue.setAttribute("tabindex", "0");
      let resets = 0;
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1" && resets < 150) {
          resets += 1;
          // Restores tabindex="0" in a microtask after observing tabindex="-1".
          queueMicrotask(() => {
            origSetAttr("tabindex", "0");
          });
        }
      };

      let macrotaskRan = false;
      let resetsWhenMacrotaskRan = -1;
      const macrotaskDone = new Promise<void>((resolve) => {
        setTimeout(() => {
          macrotaskRan = true;
          resetsWhenMacrotaskRan = resets;
          resolve();
        }, 0);
      });
      host.appendChild(rogue);

      await macrotaskDone;
      expect(macrotaskRan).toBe(true);
      expect(resetsWhenMacrotaskRan).toBeGreaterThan(0);
      expect(resetsWhenMacrotaskRan).toBeLessThan(25);

      await new Promise((r) => setTimeout(r, 10));
      expect(resets).toBe(resetsWhenMacrotaskRan);
      // Quarantined with inert while disabled; row root remains non-inert.
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);
      expect(rowRoot.hasAttribute("inert")).toBe(false);
      expect(rowRoot.inert).toBe(false);

      // Re-enabling removes RowCore-added inert and restores owner's tabindex="0".
      disabled.value = false;
      await nextTick();
      expect(rogue.hasAttribute("inert")).toBe(false);
      expect(rogue.inert).toBe(false);
      expect(rogue.getAttribute("tabindex")).toBe("0");
    } finally {
      wrapper.unmount();
    }
  });

  it("a11.1: observer carries microtask budget across distinct microtask insertions and yields to a macrotask", async () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Row", disabled: true },
      slots: { leading: () => h("div", { id: "burst-host" }) },
      attachTo: document.body,
    });
    try {
      const host = wrapper.get("#burst-host").element as HTMLElement;
      const created: HTMLElement[] = [];
      let macrotaskRan = false;
      let suppressedBeforeMacrotask = 0;

      const appendNode = (idx: number) => {
        const el = document.createElement("div");
        el.id = `burst-node-${idx}`;
        el.setAttribute("tabindex", "0");
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") {
            if (!macrotaskRan) suppressedBeforeMacrotask += 1;
            if (idx < 5) {
              queueMicrotask(() => appendNode(idx + 1));
            }
          }
        };
        created.push(el);
        host.appendChild(el);
      };

      const macrotaskDone = new Promise<void>((resolve) => {
        setTimeout(() => {
          macrotaskRan = true;
          resolve();
        }, 0);
      });
      appendNode(0);

      await macrotaskDone;
      expect(macrotaskRan).toBe(true);
      // Observer must yield after 4 microtask scans before the 5th distinct node is processed.
      expect(suppressedBeforeMacrotask).toBeLessThanOrEqual(4);

      // After macrotask continuations settle, all 6 ordinary controls are suppressed without inert.
      await new Promise((r) => setTimeout(r, 20));
      expect(created).toHaveLength(6);
      for (const el of created) {
        expect(el.getAttribute("tabindex")).toBe("-1");
        expect(el.hasAttribute("inert")).toBe(false);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("a11.2 & a5.3: preserves owner-applied inert on a quarantined control across re-enable", async () => {
    const disabled = ref(true);
    const ownerInert = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            {
              leading: () =>
                h("div", { id: "inert-owner-host" }, [
                  h("button", { id: "ordinary-btn", type: "button" }, "Normal"),
                  h("button", { id: "owner-inert-rogue", type: "button", tabindex: "0", inert: ownerInert.value || undefined }, "Rogue"),
                ]),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const ordinary = wrapper.get("#ordinary-btn").element as HTMLElement;
      const rogue = wrapper.get("#owner-inert-rogue").element as HTMLElement;
      // Ordinary controls never have inert touched.
      expect(ordinary.getAttribute("tabindex")).toBe("-1");
      expect(ordinary.hasAttribute("inert")).toBe(false);

      // Make rogue persistently restore tabindex="0" and trigger suppression so RowCore quarantines it.
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      origSetAttr("tabindex", "0");
      await new Promise((r) => setTimeout(r, 10));
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);

      // Sequence 1: owner explicitly sets inert while row stays disabled, then row re-enables.
      ownerInert.value = true;
      await nextTick();
      disabled.value = false;
      await nextTick();
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);

      // Sequence 2: clear owner inert, disable again (quarantined by RowCore), then owner sets inert
      // in the SAME render that re-enables the row.
      ownerInert.value = false;
      await nextTick();
      expect(rogue.hasAttribute("inert")).toBe(false);
      disabled.value = true;
      await nextTick();
      await new Promise((r) => setTimeout(r, 10));
      expect(rogue.hasAttribute("inert")).toBe(true);

      ownerInert.value = true;
      disabled.value = false;
      await nextTick();
      expect(rogue.hasAttribute("inert")).toBe(true);
      expect(rogue.inert).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("a11.3: stale queued continuation callbacks cannot suppress controls or clear a newer pending continuation after re-enable or unmount", async () => {
    const origQueueMicrotask = globalThis.queueMicrotask;
    const captureNextMicrotask = (): { get: () => (() => void) | null } => {
      let captured: (() => void) | null = null;
      globalThis.queueMicrotask = (cb: VoidFunction) => {
        globalThis.queueMicrotask = origQueueMicrotask;
        captured = cb;
      };
      return { get: () => captured };
    };

    const buildChain = (host: HTMLElement, prefix: string, chainLen: number) => {
      const nodes: HTMLElement[] = [];
      let captureHandle: { get: () => (() => void) | null } | null = null;
      const attachStep = (idx: number) => {
        const el = document.createElement("div");
        el.id = `${prefix}-${idx}`;
        el.setAttribute("tabindex", "0");
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1" && idx < chainLen && !document.getElementById(`${prefix}-${idx + 1}`)) {
            attachStep(idx + 1);
            // Pass 7 (idx === 7) is the final synchronous pass before RowCore queues a microtask continuation.
            if (idx === 7 && captureHandle === null) {
              captureHandle = captureNextMicrotask();
            }
          }
        };
        nodes.push(el);
        host.appendChild(el);
      };
      attachStep(0);
      return {
        nodes,
        getCaptured: () => captureHandle?.get() ?? null,
      };
    };

    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "stale-cb-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    let isUnmounted = false;
    try {
      const host = wrapper.get("#stale-cb-host").element as HTMLElement;

      // Case 1: re-enable while a continuation callback is still queued -> stale callback must be a no-op.
      const chain1 = buildChain(host, "stale1", 9);
      disabled.value = true;
      await nextTick();
      const staleCb1 = chain1.getCaptured();
      expect(staleCb1).not.toBeNull();
      expect(chain1.nodes[8].getAttribute("tabindex")).toBe("0");

      disabled.value = false;
      await nextTick();
      expect(chain1.nodes[0].getAttribute("tabindex")).toBe("0");
      expect(chain1.nodes[8].getAttribute("tabindex")).toBe("0");

      // Flushing staleCb1 after re-enable must not suppress any control.
      staleCb1!();
      for (const n of chain1.nodes) {
        expect(n.getAttribute("tabindex")).toBe("0");
      }

      // Case 2: re-enable + re-disable + queue a newer continuation while staleCb2 is still queued.
      // Running staleCb2 first must neither run suppression nor clear the newer continuation's token.
      host.replaceChildren();
      const chain2 = buildChain(host, "stale2", 9);
      disabled.value = true;
      await nextTick();
      const staleCb2 = chain2.getCaptured();
      expect(staleCb2).not.toBeNull();
      expect(chain2.nodes[8].getAttribute("tabindex")).toBe("0");

      disabled.value = false;
      await nextTick();
      host.replaceChildren();
      const chain3 = buildChain(host, "newer3", 9);
      disabled.value = true;
      await nextTick();
      const newerCb = chain3.getCaptured();
      expect(newerCb).not.toBeNull();
      expect(chain3.nodes[8].getAttribute("tabindex")).toBe("0");

      // Stale callback fires BEFORE newer continuation: must NOT suppress chain3.nodes[8] or invalidate newerCb.
      staleCb2!();
      expect(chain3.nodes[8].getAttribute("tabindex")).toBe("0");

      // Newer continuation fires next: must still own pendingToken and suppress remaining chain3 nodes.
      newerCb!();
      expect(chain3.nodes[8].getAttribute("tabindex")).toBe("-1");
      expect(chain3.nodes[9].getAttribute("tabindex")).toBe("-1");

      // Case 3: stale macrotask continuation callback cannot suppress controls or clobber a newer pending macrotask timer.
      const origSetTimeout = globalThis.setTimeout;
      const origClearTimeout = globalThis.clearTimeout;
      const clearedTimers: unknown[] = [];
      let fakeTimerId = 9000;
      const triggerMacroContinuation = async (
        prefix: string,
      ): Promise<{ nodes: HTMLElement[]; capturedCb: (() => void) | null; capturedId: unknown }> => {
        let capturedCb: (() => void) | null = null;
        let capturedId: unknown = null;
        const nodes: HTMLElement[] = [];
        const appendStep = (idx: number) => {
          const el = document.createElement("div");
          el.id = `${prefix}-${idx}`;
          el.setAttribute("tabindex", "0");
          const origSetAttr = el.setAttribute.bind(el);
          el.setAttribute = (name: string, value: string) => {
            origSetAttr(name, value);
            if (name === "tabindex" && value === "-1" && idx < 4) {
              queueMicrotask(() => {
                if (idx === 3) {
                  // Intercept the macrotask continuation scheduled by observer when microtaskStreak reaches 4.
                  globalThis.setTimeout = ((cb: (...args: unknown[]) => void) => {
                    globalThis.setTimeout = origSetTimeout;
                    capturedCb = () => cb();
                    capturedId = ++fakeTimerId;
                    return capturedId as ReturnType<typeof setTimeout>;
                  }) as typeof setTimeout;
                }
                appendStep(idx + 1);
              });
            }
          };
          nodes.push(el);
          host.appendChild(el);
        };
        appendStep(0);
        // Drain microtasks so observer schedules the intercepted macrotask continuation.
        for (let i = 0; i < 20; i += 1) await Promise.resolve();
        globalThis.setTimeout = origSetTimeout;
        return { nodes, capturedCb, capturedId };
      };

      globalThis.clearTimeout = ((id: unknown) => {
        clearedTimers.push(id);
        return origClearTimeout(id as ReturnType<typeof setTimeout>);
      }) as typeof clearTimeout;
      try {
        disabled.value = false;
        await nextTick();
        host.replaceChildren();
        disabled.value = true;
        await nextTick();
        const macro1 = await triggerMacroContinuation("macro1");
        expect(macro1.capturedCb).not.toBeNull();
        expect(macro1.nodes[4].getAttribute("tabindex")).toBe("0");

        // Re-enable and re-disable while macro1's timer callback is still held, then queue macro2.
        disabled.value = false;
        await nextTick();
        expect(clearedTimers).toContain(macro1.capturedId);
        host.replaceChildren();
        disabled.value = true;
        await nextTick();
        const macro2 = await triggerMacroContinuation("macro2");
        expect(macro2.capturedCb).not.toBeNull();
        expect(macro2.nodes[4].getAttribute("tabindex")).toBe("0");

        // Stale macro1 callback runs while macro2 is pending: must NOT suppress macro2.nodes[4]
        // and must NOT clear pendingToken or pendingTimer.
        macro1.capturedCb!();
        expect(macro2.nodes[4].getAttribute("tabindex")).toBe("0");

        // Newer macro2 callback still owns pendingToken and suppresses macro2.nodes[4].
        macro2.capturedCb!();
        expect(macro2.nodes[4].getAttribute("tabindex")).toBe("-1");

        // Also verify stale macro1 callback does not clobber a newer pendingTimer handle before re-enable.
        disabled.value = false;
        await nextTick();
        host.replaceChildren();
        disabled.value = true;
        await nextTick();
        const macro3 = await triggerMacroContinuation("macro3");
        expect(macro3.capturedCb).not.toBeNull();
        macro1.capturedCb!();
        disabled.value = false;
        await nextTick();
        expect(clearedTimers).toContain(macro3.capturedId);
      } finally {
        globalThis.setTimeout = origSetTimeout;
        globalThis.clearTimeout = origClearTimeout;
      }

      // Case 4: unmount while a continuation callback is still queued -> stale callback must be a no-op.
      disabled.value = false;
      await nextTick();
      host.replaceChildren();
      const chain4 = buildChain(host, "unmount4", 9);
      disabled.value = true;
      await nextTick();
      const staleUnmountCb = chain4.getCaptured();
      expect(staleUnmountCb).not.toBeNull();
      expect(chain4.nodes[8].getAttribute("tabindex")).toBe("0");

      wrapper.unmount();
      isUnmounted = true;
      expect(chain4.nodes[8].getAttribute("tabindex")).toBe("0");
      staleUnmountCb!();
      expect(chain4.nodes[8].getAttribute("tabindex")).toBe("0");
    } finally {
      globalThis.queueMicrotask = origQueueMicrotask;
      if (!isUnmounted) wrapper.unmount();
    }
  });

  it("a13.1: bounds repeat inert removal in microtasks without starving macrotasks and stops fighting after the cap", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "double-rogue-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const rowRoot = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const host = wrapper.get("#double-rogue-host").element as HTMLElement;
      const rogue = document.createElement("button");
      rogue.type = "button";
      rogue.id = "double-rogue-control";
      rogue.setAttribute("tabindex", "0");

      let tabindexWrites = 0;
      let inertWrites = 0;
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1" && tabindexWrites < 100) {
          tabindexWrites += 1;
          queueMicrotask(() => {
            origSetAttr("tabindex", "0");
          });
        } else if (name === "inert" && inertWrites < 100) {
          inertWrites += 1;
          queueMicrotask(() => {
            rogue.removeAttribute("inert");
            origSetAttr("tabindex", "0");
          });
        }
      };

      let macrotaskRan = false;
      const macrotaskDone = new Promise<void>((resolve) => {
        setTimeout(() => {
          macrotaskRan = true;
          resolve();
        }, 0);
      });

      host.appendChild(rogue);

      await macrotaskDone;
      expect(macrotaskRan).toBe(true);

      for (let i = 0; i < 5; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
      expect(tabindexWrites).toBeGreaterThan(0);
      expect(tabindexWrites).toBeLessThanOrEqual(4);
      expect(inertWrites).toBe(2);
      expect(rowRoot.hasAttribute("inert")).toBe(false);

      // Once exhausted, subsequent mutations on the rogue element while still disabled trigger zero writes.
      const totalAfterCap = tabindexWrites + inertWrites;
      origSetAttr("tabindex", "0");
      for (let i = 0; i < 3; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
      expect(tabindexWrites + inertWrites).toBe(totalAfterCap);
    } finally {
      wrapper.unmount();
    }
  });

  it("a13.2: preserves fallback-pass mutations from an inert setter, suppressing new siblings and restoring detached controls", async () => {
    const wrapper = mount(J3ListRow, {
      props: { title: "Row", disabled: true },
      slots: {
        leading: () =>
          h("div", { id: "fallback-host" }, [
            h("button", { id: "pre-suppressed-btn", type: "button", tabindex: "0" }, "Pre"),
          ]),
      },
      attachTo: document.body,
    });
    try {
      await new Promise((r) => setTimeout(r, 0));
      const host = wrapper.get("#fallback-host").element as HTMLElement;
      const preSuppressed = wrapper.get("#pre-suppressed-btn").element as HTMLButtonElement;
      expect(preSuppressed.getAttribute("tabindex")).toBe("-1");

      let fallbackInertWrites = 0;
      const fallbackRogue = document.createElement("button");
      fallbackRogue.type = "button";
      fallbackRogue.id = "fallback-rogue-btn";
      fallbackRogue.textContent = "Fallback Rogue";
      const origRogueSetAttr = fallbackRogue.setAttribute.bind(fallbackRogue);
      fallbackRogue.setAttribute = (name: string, value: string) => {
        origRogueSetAttr(name, value);
        if (name === "inert") {
          fallbackInertWrites += 1;
          if (!document.getElementById("fallback-sibling-btn")) {
            const sibling = document.createElement("button");
            sibling.type = "button";
            sibling.id = "fallback-sibling-btn";
            sibling.textContent = "Fallback Sibling";
            host.appendChild(sibling);
          }
          if (preSuppressed.isConnected) {
            preSuppressed.remove();
          }
        }
      };

      // 48 synchronous chain steps exhaust observer + 3 microtask continuations + 2 macrotask continuations (6 * 8 passes)
      // so fallbackRogue is appended on pass 7 of macrotask 2 and handled by the final fallback pass.
      const CHAIN_LEN = 48;
      const attachStep = (idx: number) => {
        const el = document.createElement("button");
        el.type = "button";
        el.id = `fb-chain-${idx}`;
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") {
            if (idx + 1 < CHAIN_LEN && !document.getElementById(`fb-chain-${idx + 1}`)) {
              attachStep(idx + 1);
            } else if (idx + 1 === CHAIN_LEN && !fallbackRogue.isConnected) {
              host.appendChild(fallbackRogue);
            }
          }
        };
        host.appendChild(el);
      };

      attachStep(0);
      for (let i = 0; i < 6; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      expect(fallbackInertWrites).toBe(1);
      expect(fallbackRogue.hasAttribute("inert")).toBe(true);
      const sibling = document.getElementById("fallback-sibling-btn") as HTMLButtonElement | null;
      expect(sibling).not.toBeNull();
      expect(sibling!.getAttribute("tabindex")).toBe("-1");
      expect(sibling!.hasAttribute("inert")).toBe(false);
      expect(preSuppressed.isConnected).toBe(false);
      expect(preSuppressed.getAttribute("tabindex")).toBe("0");
    } finally {
      wrapper.unmount();
    }
  });

  it("a13.3: never quarantines a restoring focusable wrapper with inert and skips focus past the disabled row in both directions", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "sec-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Frozen summary", disabled: disabled.value },
              {
                default: () => h("section", { id: "rogue-section", tabindex: "0" }, [h("p", "Static row text")]),
              },
            ),
            h("button", { id: "sec-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#sec-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#sec-after").element as HTMLButtonElement;
      const section = wrapper.get("#rogue-section").element as HTMLElement;
      let inertWrites = 0;
      const origSetAttr = section.setAttribute.bind(section);
      section.setAttribute = (name: string, value: string) => {
        if (name === "inert") inertWrites += 1;
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };

      disabled.value = true;
      await nextTick();
      await new Promise((r) => setTimeout(r, 15));

      // Static text wrapper must never be marked inert or placed inside an inert ancestor.
      expect(inertWrites).toBe(0);
      expect(section.hasAttribute("inert")).toBe(false);
      expect(section.closest("[inert]")).toBeNull();
      expect(section.textContent).toContain("Static row text");
      expect(section.getAttribute("tabindex")).toBe("0");

      // Forward keyboard Tab traversal from preceding button moves focus past the disabled row to the following button.
      beforeBtn.focus();
      expect(document.activeElement).toBe(beforeBtn);
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      section.focus();
      expect(document.activeElement).toBe(afterBtn);

      // Backward keyboard Shift+Tab traversal from following button moves focus before the disabled row to the preceding button.
      afterBtn.focus();
      expect(document.activeElement).toBe(afterBtn);
      afterBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      section.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a13.4: never writes inert onto a restoring SVGElement focus target and skips focus past the disabled row", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "svg-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Frozen chart row", disabled: disabled.value },
              {
                leading: () =>
                  h("svg", { id: "rogue-svg", tabindex: "0", viewBox: "0 0 16 16" }, [
                    h("circle", { cx: "8", cy: "8", r: "4" }),
                  ]),
              },
            ),
            h("button", { id: "svg-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#svg-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#svg-after").element as HTMLButtonElement;
      const svg = wrapper.get("#rogue-svg").element as SVGElement & { focus: () => void };
      expect(svg instanceof HTMLElement).toBe(false);

      let inertWrites = 0;
      const origSetAttr = svg.setAttribute.bind(svg);
      svg.setAttribute = (name: string, value: string) => {
        if (name === "inert") inertWrites += 1;
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };

      disabled.value = true;
      await nextTick();
      await new Promise((r) => setTimeout(r, 15));

      expect(inertWrites).toBe(0);
      expect(svg.hasAttribute("inert")).toBe(false);
      expect(svg.getAttribute("tabindex")).toBe("0");

      beforeBtn.focus();
      expect(document.activeElement).toBe(beforeBtn);
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      svg.focus();
      expect(document.activeElement).toBe(afterBtn);

      afterBtn.focus();
      expect(document.activeElement).toBe(afterBtn);
      afterBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      svg.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a15.1: services second-generation insertions triggered during fallback follow-up suppression", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "gen2-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      await new Promise((r) => setTimeout(r, 0));
      const host = wrapper.get("#gen2-host").element as HTMLElement;

      const gen1 = document.createElement("x-followup-gen1");
      gen1.id = "followup-gen1";
      gen1.setAttribute("tabindex", "0");
      const origGen1SetAttr = gen1.setAttribute.bind(gen1);
      gen1.setAttribute = (name: string, value: string) => {
        origGen1SetAttr(name, value);
        if (name === "tabindex" && value === "-1" && !document.getElementById("followup-gen2-btn")) {
          const gen2 = document.createElement("button");
          gen2.type = "button";
          gen2.id = "followup-gen2-btn";
          gen2.textContent = "Gen 2";
          host.appendChild(gen2);
        }
      };

      // Exhaust the 6 * 8 = 48 sync/microtask/macrotask passes so the 48th element's tabindex suppression
      // appends gen1 into the fallback path, and suppressing gen1 in follow-up appends gen2.
      const CHAIN_LEN = 48;
      const attachStep = (idx: number) => {
        const el = document.createElement("button");
        el.type = "button";
        el.id = `gen2-chain-${idx}`;
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") {
            if (idx + 1 < CHAIN_LEN && !document.getElementById(`gen2-chain-${idx + 1}`)) {
              attachStep(idx + 1);
            } else if (idx + 1 === CHAIN_LEN && !gen1.isConnected) {
              host.appendChild(gen1);
            }
          }
        };
        host.appendChild(el);
      };

      attachStep(0);
      for (let i = 0; i < 8; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      expect(gen1.getAttribute("tabindex")).toBe("-1");
      expect(gen1.hasAttribute("inert")).toBe(false);
      const gen2 = document.getElementById("followup-gen2-btn") as HTMLButtonElement | null;
      expect(gen2).not.toBeNull();
      expect(gen2!.getAttribute("tabindex")).toBe("-1");
      expect(gen2!.hasAttribute("inert")).toBe(false);

      // Re-enabling restores both gen1 and gen2 cleanly.
      disabled.value = false;
      await nextTick();
      expect(gen1.getAttribute("tabindex")).toBe("0");
      expect(gen2!.getAttribute("tabindex")).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("a15.2: never writes inert to a restoring custom element host (open or unknown shadow DOM) and skips it on Tab", async () => {
    const disabled = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "ce-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Shadow row", disabled: disabled.value },
              { leading: () => h("div", { id: "ce-shadow-slot" }) },
            ),
            h("button", { id: "ce-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#ce-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#ce-after").element as HTMLButtonElement;
      const slotHost = wrapper.get("#ce-shadow-slot").element as HTMLElement;

      const ceOpen = document.createElement("x-shadow-details");
      ceOpen.id = "ce-open-shadow";
      ceOpen.setAttribute("tabindex", "0");
      const shadow = ceOpen.attachShadow({ mode: "open" });
      const shadowP = document.createElement("p");
      shadowP.textContent = "Shadow details";
      shadow.appendChild(shadowP);

      let openInertWrites = 0;
      let openTabWrites = 0;
      const origOpenSetAttr = ceOpen.setAttribute.bind(ceOpen);
      ceOpen.setAttribute = (name: string, value: string) => {
        if (name === "inert") openInertWrites += 1;
        origOpenSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          openTabWrites += 1;
          origOpenSetAttr("tabindex", "0");
        }
      };

      const ceUnknown = document.createElement("x-closed-or-unknown");
      ceUnknown.id = "ce-unknown-host";
      ceUnknown.setAttribute("tabindex", "0");
      let unknownInertWrites = 0;
      const origUnknownSetAttr = ceUnknown.setAttribute.bind(ceUnknown);
      ceUnknown.setAttribute = (name: string, value: string) => {
        if (name === "inert") unknownInertWrites += 1;
        origUnknownSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origUnknownSetAttr("tabindex", "0");
        }
      };

      slotHost.append(ceOpen, ceUnknown);

      disabled.value = true;
      await nextTick();
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Neither custom host may ever receive inert; static shadow text remains exposed.
      expect(openInertWrites).toBe(0);
      expect(unknownInertWrites).toBe(0);
      expect(ceOpen.hasAttribute("inert")).toBe(false);
      expect(ceOpen.closest("[inert]")).toBeNull();
      expect(ceOpen.shadowRoot?.textContent).toBe("Shadow details");
      expect(ceUnknown.hasAttribute("inert")).toBe(false);
      expect(ceOpen.getAttribute("tabindex")).toBe("0");

      // Exhausted custom host stops receiving further tabindex writes on subsequent mutations.
      const writesAtCap = openTabWrites;
      expect(writesAtCap).toBeGreaterThan(0);
      expect(writesAtCap).toBeLessThanOrEqual(4);
      origOpenSetAttr("tabindex", "0");
      await new Promise((r) => setTimeout(r, 0));
      expect(openTabWrites).toBe(writesAtCap);

      // Keyboard Tab skips cleanly past the disabled row in both directions.
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      ceOpen.focus();
      expect(document.activeElement).toBe(afterBtn);

      afterBtn.focus();
      afterBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      ceOpen.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a15.3: blurs programmatic focus without redirecting and follows native sequential Tab order for radio groups and positive tabindex", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "seq-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: disabled.value },
              {
                leading: () =>
                  h("div", { id: "seq-slot" }, [
                    h("button", { id: "seq-suppressed", type: "button" }, "Suppressed"),
                  ]),
              },
            ),
            h("button", { id: "seq-pos-tab", type: "button", tabindex: "2" }, "Positive tab"),
            h("input", { id: "seq-radio-1", type: "radio", name: "seq-group", value: "one" }),
            h("input", { id: "seq-radio-2", type: "radio", name: "seq-group", value: "two", checked: true }),
            h("input", { id: "seq-radio-3", type: "radio", name: "seq-group", value: "three" }),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#seq-before").element as HTMLButtonElement;
      const suppressedBtn = wrapper.get("#seq-suppressed").element as HTMLButtonElement;
      const radio1 = wrapper.get("#seq-radio-1").element as HTMLInputElement;
      const radio2 = wrapper.get("#seq-radio-2").element as HTMLInputElement;
      const slot = wrapper.get("#seq-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-seq-rogue");
      restoringCe.id = "seq-rogue-ce";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      expect(suppressedBtn.getAttribute("tabindex")).toBe("-1");
      expect(radio1.checked).toBe(false);
      expect(radio2.checked).toBe(true);

      // (a) Programmatic .focus() on a suppressed control blurs it and does NOT redirect to external controls.
      beforeBtn.focus();
      expect(document.activeElement).toBe(beforeBtn);
      suppressedBtn.focus();
      expect(document.activeElement).not.toBe(suppressedBtn);
      expect(document.activeElement).not.toBe(radio1);
      expect(document.activeElement).not.toBe(radio2);
      expect(document.activeElement).not.toBe(beforeBtn);

      // Programmatic .focus() without Tab keydown on an exhausted custom element also blurs without redirecting.
      beforeBtn.focus();
      restoringCe.focus();
      expect(document.activeElement).not.toBe(restoringCe);
      expect(document.activeElement).not.toBe(radio1);
      expect(document.activeElement).not.toBe(radio2);

      // (b) Keyboard Tab skips positive-tabindex elements already earlier in sequential order and lands on the CHECKED radio2 (not radio1).
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(radio2);

      // Keyboard Shift+Tab from radio2 lands back on beforeBtn.
      radio2.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a17.1: does not redirect focus when a consumer cancels Tab keydown and programmatically focuses a restoring host", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "cancel-tab-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "cancel-tab-slot" }) },
            ),
            h("button", { id: "cancel-tab-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#cancel-tab-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#cancel-tab-after").element as HTMLButtonElement;
      const slot = wrapper.get("#cancel-tab-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-cancel-tab-rogue");
      restoringCe.id = "cancel-tab-ce";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
      expect(restoringCe.getAttribute("tabindex")).toBe("0");

      let handlerCalled = false;
      const onKeydown = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          handlerCalled = true;
          event.preventDefault();
          restoringCe.focus();
        }
      };
      beforeBtn.addEventListener("keydown", onKeydown);
      beforeBtn.focus();
      expect(document.activeElement).toBe(beforeBtn);
      const tabEv = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      beforeBtn.dispatchEvent(tabEv);
      expect(handlerCalled).toBe(true);
      expect(tabEv.defaultPrevented).toBe(true);
      // Canceled Tab must NOT redirect focus to the external control, nor leave focus on the restoring host.
      expect(document.activeElement).not.toBe(restoringCe);
      expect(document.activeElement).not.toBe(afterBtn);

      // Once the consumer stops canceling Tab, normal Tab traversal still redirects past the disabled row.
      beforeBtn.removeEventListener("keydown", onKeydown);
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(afterBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a17.2: traverses open shadow roots and exits a shadow-mounted disabled row in composed sequential Tab order", async () => {
    // Part 1: enabled custom-element host (no tabindex, open shadow root with button) immediately after disabled row
    const Host1 = defineComponent({
      setup() {
        return () =>
          h("div", { id: "shadow-order-wrap" }, [
            h("button", { id: "shadow-order-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "shadow-order-slot" }) },
            ),
            h("button", { id: "shadow-order-light-after", type: "button" }, "Light After"),
          ]);
      },
    });
    const wrapper1 = mount(Host1, { attachTo: document.body });
    try {
      const beforeBtn = wrapper1.get("#shadow-order-before").element as HTMLButtonElement;
      const lightAfterBtn = wrapper1.get("#shadow-order-light-after").element as HTMLButtonElement;
      const slot = wrapper1.get("#shadow-order-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-shadow-order-rogue");
      restoringCe.id = "shadow-order-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // Insert an enabled custom-element host (no tabindex) with an open shadow root containing a button
      // immediately before lightAfterBtn.
      const enabledHost = document.createElement("x-enabled-shadow-widget");
      enabledHost.id = "shadow-order-enabled-host";
      const enabledShadow = enabledHost.attachShadow({ mode: "open" });
      const shadowBtn = document.createElement("button");
      shadowBtn.id = "shadow-order-shadow-btn";
      shadowBtn.type = "button";
      shadowBtn.textContent = "Shadow button";
      enabledShadow.appendChild(shadowBtn);
      lightAfterBtn.before(enabledHost);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Forward Tab skips the disabled row and lands on the shadow button (NOT the farther light-DOM button).
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(enabledShadow.activeElement).toBe(shadowBtn);
      expect(document.activeElement).not.toBe(lightAfterBtn);

      // Backward Shift+Tab from the shadow button skips the disabled row and lands on beforeBtn.
      shadowBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper1.unmount();
    }

    // Part 2: disabled row mounted INSIDE an open shadow root redirects Tab cleanly to light-DOM controls outside
    const outerWrap = document.createElement("div");
    const outerBefore = document.createElement("button");
    outerBefore.id = "shadow-mounted-before";
    outerBefore.type = "button";
    outerBefore.textContent = "Outer Before";
    const shadowBox = document.createElement("div");
    shadowBox.id = "shadow-mounted-host";
    const outerShadow = shadowBox.attachShadow({ mode: "open" });
    const shadowMountTarget = document.createElement("div");
    outerShadow.appendChild(shadowMountTarget);
    const outerAfter = document.createElement("button");
    outerAfter.id = "shadow-mounted-after";
    outerAfter.type = "button";
    outerAfter.textContent = "Outer After";
    outerWrap.append(outerBefore, shadowBox, outerAfter);
    document.body.appendChild(outerWrap);

    const wrapper2 = mount(J3ListRow, {
      props: { title: "Shadow-mounted locked row", disabled: true },
      slots: { leading: () => h("div", { id: "shadow-mounted-slot" }) },
      attachTo: shadowMountTarget,
    });
    try {
      const slot = outerShadow.getElementById("shadow-mounted-slot") as HTMLElement;
      const restoringCe = document.createElement("x-shadow-mounted-rogue");
      restoringCe.id = "shadow-mounted-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      outerBefore.focus();
      outerBefore.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(outerAfter);

      outerAfter.focus();
      outerAfter.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(outerBefore);
    } finally {
      wrapper2.unmount();
      outerWrap.remove();
    }
  });

  it("a17.3: final (6th) fallback follow-up pass suppresses newly appended unseen ordinary buttons before stopping", async () => {
    const disabled = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            J3ListRow,
            { title: "Row", disabled: disabled.value },
            { leading: () => h("div", { id: "cap-host" }) },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      await new Promise((r) => setTimeout(r, 0));
      const host = wrapper.get("#cap-host").element as HTMLElement;

      // Chain 6 generations of custom-element hosts across the 6 fallback follow-up steps;
      // suppressing generation 6 on the 6th (final) follow-up pass appends an unseen ordinary button (gen7).
      const makeGenHost = (gen: number): HTMLElement => {
        const el = document.createElement("x-cap-gen");
        el.id = `cap-gen-${gen}`;
        el.setAttribute("tabindex", "0");
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") {
            if (gen < 6 && !document.getElementById(`cap-gen-${gen + 1}`)) {
              host.appendChild(makeGenHost(gen + 1));
            } else if (gen === 6 && !document.getElementById("cap-final-btn")) {
              const finalBtn = document.createElement("button");
              finalBtn.type = "button";
              finalBtn.id = "cap-final-btn";
              finalBtn.textContent = "Final unseen button";
              host.appendChild(finalBtn);
            }
          }
        };
        return el;
      };

      const gen1 = makeGenHost(1);
      const CHAIN_LEN = 48;
      const attachStep = (idx: number) => {
        const el = document.createElement("button");
        el.type = "button";
        el.id = `cap-chain-${idx}`;
        const origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = (name: string, value: string) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") {
            if (idx + 1 < CHAIN_LEN && !document.getElementById(`cap-chain-${idx + 1}`)) {
              attachStep(idx + 1);
            } else if (idx + 1 === CHAIN_LEN && !gen1.isConnected) {
              host.appendChild(gen1);
            }
          }
        };
        host.appendChild(el);
      };

      attachStep(0);
      for (let i = 0; i < 12; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      const finalBtn = document.getElementById("cap-final-btn") as HTMLButtonElement | null;
      expect(finalBtn).not.toBeNull();
      expect(finalBtn!.getAttribute("tabindex")).toBe("-1");
      expect(finalBtn!.hasAttribute("inert")).toBe(false);

      // Re-enabling restores the final button cleanly.
      disabled.value = false;
      await nextTick();
      expect(finalBtn!.getAttribute("tabindex")).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("a19.1: rejects programmatic focus raised synchronously during Tab keydown in both preventDefault/focus call orders", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a19-1-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a19-1-slot" }) },
            ),
            h("button", { id: "a19-1-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a19-1-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a19-1-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a19-1-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a19-1-rogue");
      restoringCe.id = "a19-1-ce";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
      expect(restoringCe.getAttribute("tabindex")).toBe("0");

      // Order 1: event.preventDefault(); ce.focus();
      const preventFirst = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          event.preventDefault();
          restoringCe.focus();
        }
      };
      beforeBtn.addEventListener("keydown", preventFirst);
      beforeBtn.focus();
      const ev1 = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      beforeBtn.dispatchEvent(ev1);
      expect(ev1.defaultPrevented).toBe(true);
      expect(document.activeElement).not.toBe(restoringCe);
      expect(document.activeElement).not.toBe(afterBtn);
      beforeBtn.removeEventListener("keydown", preventFirst);

      // Order 2: ce.focus(); event.preventDefault();
      const focusFirst = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          restoringCe.focus();
          event.preventDefault();
        }
      };
      beforeBtn.addEventListener("keydown", focusFirst);
      beforeBtn.focus();
      const ev2 = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      beforeBtn.dispatchEvent(ev2);
      expect(ev2.defaultPrevented).toBe(true);
      expect(document.activeElement).not.toBe(restoringCe);
      expect(document.activeElement).not.toBe(afterBtn);
      beforeBtn.removeEventListener("keydown", focusFirst);

      // Also reject synchronous focus in a window bubble-phase handler before preventDefault().
      const windowBubbleFocusFirst = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          restoringCe.focus();
          event.preventDefault();
        }
      };
      window.addEventListener("keydown", windowBubbleFocusFirst);
      beforeBtn.focus();
      const ev3 = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      beforeBtn.dispatchEvent(ev3);
      expect(ev3.defaultPrevented).toBe(true);
      expect(document.activeElement).not.toBe(restoringCe);
      expect(document.activeElement).not.toBe(afterBtn);
      window.removeEventListener("keydown", windowBubbleFocusFirst);

      // Normal Tab after dispatch completes (including when stopPropagation() was called without preventDefault()) redirects.
      const stopOnly = (event: KeyboardEvent) => {
        if (event.key === "Tab") event.stopPropagation();
      };
      beforeBtn.addEventListener("keydown", stopOnly);
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(afterBtn);
      beforeBtn.removeEventListener("keydown", stopOnly);
    } finally {
      wrapper.unmount();
    }
  });

  it("a19.2: preserves closed-shadow-root sibling traversal when the disabled row lives inside a mode='closed' shadow root", async () => {
    const outerWrap = document.createElement("div");
    const outerBefore = document.createElement("button");
    outerBefore.id = "a19-2-outer-before";
    outerBefore.type = "button";
    outerBefore.textContent = "Outer Before";

    const closedHost = document.createElement("div");
    closedHost.id = "a19-2-closed-host";
    const closedShadow = closedHost.attachShadow({ mode: "closed" });
    expect(closedHost.shadowRoot).toBeNull();

    const innerBefore = document.createElement("button");
    innerBefore.id = "a19-2-inner-before";
    innerBefore.type = "button";
    innerBefore.textContent = "Inner Before";
    const mountTarget = document.createElement("div");
    const innerAfter = document.createElement("button");
    innerAfter.id = "a19-2-inner-after";
    innerAfter.type = "button";
    innerAfter.textContent = "Inner After";
    closedShadow.append(innerBefore, mountTarget, innerAfter);

    const outerAfter = document.createElement("button");
    outerAfter.id = "a19-2-outer-after";
    outerAfter.type = "button";
    outerAfter.textContent = "Outer After";

    outerWrap.append(outerBefore, closedHost, outerAfter);
    document.body.appendChild(outerWrap);

    const wrapper = mount(J3ListRow, {
      props: { title: "Closed shadow locked row", disabled: true },
      slots: { leading: () => h("div", { id: "a19-2-slot" }) },
      attachTo: mountTarget,
    });
    try {
      const slot = closedShadow.getElementById("a19-2-slot") as HTMLElement;
      const restoringCe = document.createElement("x-a19-2-rogue");
      restoringCe.id = "a19-2-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Forward Tab inside closed shadow root lands on innerAfter (NOT outerAfter or dropped focus).
      innerBefore.focus();
      expect(closedShadow.activeElement).toBe(innerBefore);
      innerBefore.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(closedShadow.activeElement).toBe(innerAfter);
      expect(document.activeElement).not.toBe(outerAfter);

      // Reverse Shift+Tab inside closed shadow root lands back on innerBefore.
      innerAfter.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(closedShadow.activeElement).toBe(innerBefore);
      expect(document.activeElement).not.toBe(outerBefore);

      // Removing innerAfter lets forward Tab exit the closed shadow root to outerAfter.
      innerAfter.remove();
      innerBefore.focus();
      innerBefore.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(outerAfter);
    } finally {
      wrapper.unmount();
      outerWrap.remove();
    }
  });

  it("a19.3: skips external negative-tabindex non-delegating shadow hosts in both Tab and Shift+Tab directions", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a19-3-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a19-3-slot" }) },
            ),
            h("button", { id: "a19-3-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a19-3-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a19-3-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a19-3-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a19-3-rogue");
      restoringCe.id = "a19-3-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // Open, non-delegating custom-element host with tabindex="-1" placed between the disabled row and afterBtn.
      const negHost = document.createElement("x-a19-3-neg-host");
      negHost.id = "a19-3-neg-host";
      negHost.setAttribute("tabindex", "-1");
      const negShadow = negHost.attachShadow({ mode: "open", delegatesFocus: false });
      const negShadowBtn = document.createElement("button");
      negShadowBtn.id = "a19-3-neg-shadow-btn";
      negShadowBtn.type = "button";
      negShadowBtn.textContent = "Inside negative tabindex host";
      negShadow.appendChild(negShadowBtn);
      afterBtn.before(negHost);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Forward Tab skips both the disabled row and the tabindex="-1" host's shadow button, landing on afterBtn.
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(afterBtn);
      expect(negShadow.activeElement).toBeNull();

      // Reverse Shift+Tab from afterBtn skips the tabindex="-1" host's shadow button and disabled row, landing on beforeBtn.
      afterBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
      expect(negShadow.activeElement).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it("a19.4: walks unflattened slot scopes respecting hidden/inert nested fallback slots and slot tabindex", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a19-4-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a19-4-slot" }) },
            ),
            h("button", { id: "a19-4-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a19-4-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a19-4-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a19-4-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a19-4-rogue");
      restoringCe.id = "a19-4-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // 1. Nested fallback slots: hidden inner fallback slot, inert inner fallback slot, and cross-shadow hidden fallback slot.
      const fallbackHost = document.createElement("x-a19-4-fallback");
      const fallbackShadow = fallbackHost.attachShadow({ mode: "open" });

      const directOuterSlot = document.createElement("slot");
      directOuterSlot.name = "empty-direct";
      const hiddenInnerSlot = document.createElement("slot");
      hiddenInnerSlot.name = "empty-hidden";
      hiddenInnerSlot.setAttribute("hidden", "");
      const hiddenFallbackBtn = document.createElement("button");
      hiddenFallbackBtn.id = "a19-4-hidden-fb-btn";
      hiddenFallbackBtn.type = "button";
      hiddenFallbackBtn.textContent = "Hidden fallback";
      hiddenInnerSlot.appendChild(hiddenFallbackBtn);

      const inertInnerSlot = document.createElement("slot");
      inertInnerSlot.name = "empty-inert";
      inertInnerSlot.setAttribute("inert", "");
      const inertFallbackBtn = document.createElement("button");
      inertFallbackBtn.id = "a19-4-inert-fb-btn";
      inertFallbackBtn.type = "button";
      inertFallbackBtn.textContent = "Inert fallback";
      inertInnerSlot.appendChild(inertFallbackBtn);

      directOuterSlot.append(hiddenInnerSlot, inertInnerSlot);

      // Cross-shadow nested slot: outer hidden slot with fallback button assigned to an inner shadow root's slot.
      const nestedInnerHost = document.createElement("x-a19-4-nested-inner");
      const crossHiddenSlot = document.createElement("slot");
      crossHiddenSlot.name = "empty-cross";
      crossHiddenSlot.setAttribute("hidden", "");
      const crossFallbackBtn = document.createElement("button");
      crossFallbackBtn.id = "a19-4-cross-fb-btn";
      crossFallbackBtn.type = "button";
      crossFallbackBtn.textContent = "Cross-shadow hidden fallback";
      crossHiddenSlot.appendChild(crossFallbackBtn);
      nestedInnerHost.appendChild(crossHiddenSlot);
      const nestedInnerShadow = nestedInnerHost.attachShadow({ mode: "open" });
      const nestedInnerSlot = document.createElement("slot");
      nestedInnerShadow.appendChild(nestedInnerSlot);

      fallbackShadow.append(directOuterSlot, nestedInnerHost);

      // 2. <slot tabindex="-1"> with both an assigned light-DOM button and a fallback button.
      const negSlotHost = document.createElement("x-a19-4-neg-slot");
      const negAssignedBtn = document.createElement("button");
      negAssignedBtn.id = "a19-4-neg-assigned";
      negAssignedBtn.type = "button";
      negAssignedBtn.slot = "neg-assigned";
      negAssignedBtn.textContent = "Negative slot assigned";
      negSlotHost.appendChild(negAssignedBtn);

      const negSlotShadow = negSlotHost.attachShadow({ mode: "open" });
      const negAssignedSlot = document.createElement("slot");
      negAssignedSlot.name = "neg-assigned";
      negAssignedSlot.setAttribute("tabindex", "-1");

      const negFallbackSlot = document.createElement("slot");
      negFallbackSlot.name = "neg-fallback";
      negFallbackSlot.setAttribute("tabindex", "-1");
      const negFallbackBtn = document.createElement("button");
      negFallbackBtn.id = "a19-4-neg-fallback";
      negFallbackBtn.type = "button";
      negFallbackBtn.textContent = "Negative slot fallback";
      negFallbackSlot.appendChild(negFallbackBtn);

      negSlotShadow.append(negAssignedSlot, negFallbackSlot);

      afterBtn.before(fallbackHost, negSlotHost);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Forward Tab skips hidden/inert fallback slots and tabindex="-1" slots, landing directly on afterBtn.
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(afterBtn);

      // Reverse Shift+Tab from afterBtn skips all of them back to beforeBtn.
      afterBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);

      // 3. <slot tabindex="1"> positive tab order precedes shadow-root tabindex="0" siblings.
      const posSlotHost = document.createElement("x-a19-4-pos-slot");
      const posAssignedBtn = document.createElement("button");
      posAssignedBtn.id = "a19-4-pos-assigned";
      posAssignedBtn.type = "button";
      posAssignedBtn.slot = "pos";
      posAssignedBtn.textContent = "Positive slot button";
      posSlotHost.appendChild(posAssignedBtn);

      const posSlotShadow = posSlotHost.attachShadow({ mode: "open" });
      const shadowZeroBtn = document.createElement("button");
      shadowZeroBtn.id = "a19-4-shadow-zero";
      shadowZeroBtn.type = "button";
      shadowZeroBtn.textContent = "Shadow zero";
      const posSlot = document.createElement("slot");
      posSlot.name = "pos";
      posSlot.setAttribute("tabindex", "1");
      posSlotShadow.append(shadowZeroBtn, posSlot);

      afterBtn.before(posSlotHost);

      // Forward Tab lands on posAssignedBtn (from <slot tabindex="1">) BEFORE shadowZeroBtn!
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(posAssignedBtn);

      // Reverse Shift+Tab from posAssignedBtn skips back over the disabled row to beforeBtn.
      posAssignedBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a21.1: focuses a rendered focusable <slot> itself before its assigned button and when empty", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a21-1-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a21-1-slot" }) },
            ),
            h("button", { id: "a21-1-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a21-1-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a21-1-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a21-1-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a21-1-rogue");
      restoringCe.id = "a21-1-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // 1. Rendered <slot tabindex="1" style="display:block"> WITH an assigned button (and a tabindex="0" shadow sibling).
      const assignedHost = document.createElement("x-a21-1-assigned-host");
      const assignedBtn = document.createElement("button");
      assignedBtn.id = "a21-1-assigned-btn";
      assignedBtn.type = "button";
      assignedBtn.slot = "rendered";
      assignedBtn.textContent = "Assigned button";
      assignedHost.appendChild(assignedBtn);

      const assignedShadow = assignedHost.attachShadow({ mode: "open" });
      const shadowZeroBtn = document.createElement("button");
      shadowZeroBtn.id = "a21-1-shadow-zero";
      shadowZeroBtn.type = "button";
      shadowZeroBtn.textContent = "Shadow zero";
      const renderedSlot = document.createElement("slot");
      renderedSlot.id = "a21-1-rendered-slot";
      renderedSlot.name = "rendered";
      renderedSlot.setAttribute("tabindex", "1");
      renderedSlot.style.display = "block";
      assignedShadow.append(shadowZeroBtn, renderedSlot);

      afterBtn.before(assignedHost);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Forward Tab lands on the rendered <slot> itself BEFORE its assigned button and BEFORE shadowZeroBtn.
      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(assignedShadow.activeElement).toBe(renderedSlot);
      expect(document.activeElement).not.toBe(assignedBtn);

      // Reverse Shift+Tab from the rendered <slot> skips the disabled row back to beforeBtn.
      renderedSlot.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);

      // 2. Empty rendered <slot tabindex="1" style="display:block"> (no assigned or fallback nodes).
      assignedHost.remove();
      const emptyHost = document.createElement("x-a21-1-empty-host");
      const emptyShadow = emptyHost.attachShadow({ mode: "open" });
      const emptyShadowZero = document.createElement("button");
      emptyShadowZero.id = "a21-1-empty-shadow-zero";
      emptyShadowZero.type = "button";
      emptyShadowZero.textContent = "Empty host shadow zero";
      const emptyRenderedSlot = document.createElement("slot");
      emptyRenderedSlot.id = "a21-1-empty-slot";
      emptyRenderedSlot.name = "empty";
      emptyRenderedSlot.setAttribute("tabindex", "1");
      emptyRenderedSlot.style.display = "block";
      emptyShadow.append(emptyShadowZero, emptyRenderedSlot);

      afterBtn.before(emptyHost);

      beforeBtn.focus();
      beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(emptyShadow.activeElement).toBe(emptyRenderedSlot);

      // Reverse Shift+Tab from the empty rendered <slot> returns across the disabled row to beforeBtn.
      emptyRenderedSlot.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true, composed: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
    } finally {
      wrapper.unmount();
    }
  });

  it("a23.1: hides restoring controls in capture phase on trusted Tab even with stopPropagation and never skips light-DOM custom elements in synthetic fallback", async () => {
    const lightTagName = "x-a23-1-light-neg-host";
    if (!customElements.get(lightTagName)) {
      class LightNegHost extends HTMLElement {}
      customElements.define(lightTagName, LightNegHost);
    }

    const Host = defineComponent({
      setup() {
        return () =>
          h("div", { id: "a23-1-wrap" }, [
            h("button", { id: "a23-1-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a23-1-slot" }) },
            ),
            h("button", { id: "a23-1-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const wrapEl = wrapper.get("#a23-1-wrap").element as HTMLElement;
      const beforeBtn = wrapper.get("#a23-1-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a23-1-after").element as HTMLButtonElement;
      const rowEl = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const slot = wrapper.get("#a23-1-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a23-1-rogue");
      restoringCe.id = "a23-1-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // Registered light-DOM-only custom elements (NO shadow root) with tabindex="-1" containing ordinary buttons
      // placed BEFORE and AFTER the disabled row.
      const lightBefore = document.createElement(lightTagName);
      lightBefore.id = "a23-1-light-before";
      lightBefore.setAttribute("tabindex", "-1");
      const lightBeforeBtn = document.createElement("button");
      lightBeforeBtn.id = "a23-1-light-before-btn";
      lightBeforeBtn.type = "button";
      lightBeforeBtn.textContent = "Light CE before button";
      lightBefore.appendChild(lightBeforeBtn);
      rowEl.before(lightBefore);

      const lightAfter = document.createElement(lightTagName);
      lightAfter.id = "a23-1-light-after";
      lightAfter.setAttribute("tabindex", "-1");
      const lightAfterBtn = document.createElement("button");
      lightAfterBtn.id = "a23-1-light-after-btn";
      lightAfterBtn.type = "button";
      lightAfterBtn.textContent = "Light CE after button";
      lightAfter.appendChild(lightAfterBtn);
      afterBtn.before(lightAfter);

      expect(Boolean(customElements.get(lightTagName))).toBe(true);
      expect(lightBefore.shadowRoot).toBeNull();
      expect(lightAfter.shadowRoot).toBeNull();

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Part 1: Synthetic fallback must NOT skip an ordinary button inside a registered light-DOM-only custom element.
      lightBeforeBtn.focus();
      lightBeforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
      restoringCe.focus();
      expect(document.activeElement).toBe(lightAfterBtn);

      lightAfterBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(lightBeforeBtn);

      // Part 2: Trusted Tab / Shift+Tab hides restoring controls in CAPTURE phase even when an intermediate listener
      // calls stopPropagation() without preventDefault(), so native browser Tab runs without hitting the disabled row.
      const makeTrustedTab = (shiftKey = false): KeyboardEvent => {
        const ev = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
        Object.defineProperty(ev, "isTrusted", { value: true, configurable: true });
        return ev;
      };

      let stoppedCount = 0;
      let windowBubbleCount = 0;
      let hiddenAtStop = false;
      let preventOnStop = false;
      const onWrapKeydown = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          stoppedCount += 1;
          hiddenAtStop =
            restoringCe.getAttribute("data-j3-tab-hide") === "1" && !restoringCe.hasAttribute("style");
          event.stopPropagation();
          if (preventOnStop) event.preventDefault();
        }
      };
      const onWindowBubbleKeydown = (event: KeyboardEvent) => {
        if (event.key === "Tab") windowBubbleCount += 1;
      };
      wrapEl.addEventListener("keydown", onWrapKeydown);
      window.addEventListener("keydown", onWindowBubbleKeydown);
      try {
        // Forward trusted Tab stopped before window bubble -> hidden via data-j3-tab-hide during capture, restored on focusin.
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(stoppedCount).toBe(1);
        expect(windowBubbleCount).toBe(0);
        expect(hiddenAtStop).toBe(true);
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        expect(restoringCe.hasAttribute("style")).toBe(false);

        afterBtn.focus();
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.hasAttribute("style")).toBe(false);

        // Reverse trusted Shift+Tab stopped before window bubble -> hidden during capture, restored on keyup.
        hiddenAtStop = false;
        afterBtn.dispatchEvent(makeTrustedTab(true));
        expect(stoppedCount).toBe(2);
        expect(windowBubbleCount).toBe(0);
        expect(hiddenAtStop).toBe(true);
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        expect(restoringCe.hasAttribute("style")).toBe(false);

        window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.hasAttribute("style")).toBe(false);

        // Trusted Tab with BOTH stopPropagation() and preventDefault() -> restored cleanly on microtask.
        preventOnStop = true;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(stoppedCount).toBe(3);
        expect(windowBubbleCount).toBe(0);
        await Promise.resolve();
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.hasAttribute("style")).toBe(false);

        // Trusted Tab with stopPropagation() and no focusin/keyup -> restored by timer.
        preventOnStop = false;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        expect(restoringCe.hasAttribute("style")).toBe(false);
        await new Promise((r) => setTimeout(r, 0));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.hasAttribute("style")).toBe(false);

        // Trusted Tab with preventDefault() (without stopPropagation()) -> restored immediately on bubble.
        wrapEl.removeEventListener("keydown", onWrapKeydown);
        const onPreventOnly = (event: KeyboardEvent) => {
          if (event.key === "Tab") event.preventDefault();
        };
        beforeBtn.addEventListener("keydown", onPreventOnly);
        try {
          beforeBtn.focus();
          beforeBtn.dispatchEvent(makeTrustedTab(false));
          expect(windowBubbleCount).toBe(1);
          expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
          expect(restoringCe.hasAttribute("style")).toBe(false);
        } finally {
          beforeBtn.removeEventListener("keydown", onPreventOnly);
        }
      } finally {
        wrapEl.removeEventListener("keydown", onWrapKeydown);
        window.removeEventListener("keydown", onWindowBubbleKeydown);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("a23.2 / a25.2: keeps temporary Tab suppression separate from caller-owned inline style including full style replacement", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a23-2-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a23-2-slot" }) },
            ),
            h("button", { id: "a23-2-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a23-2-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a23-2-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a23-2-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a23-2-rogue");
      restoringCe.id = "a23-2-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      const makeTrustedTab = (): KeyboardEvent => {
        const ev = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
        Object.defineProperty(ev, "isTrusted", { value: true, configurable: true });
        return ev;
      };

      // Case 1: Later listener sets el.style.visibility = "visible" during Tab -> preserved on focusin.
      let action: (() => void) | null = null;
      const laterListener = (event: KeyboardEvent) => {
        if (event.key === "Tab") action?.();
      };
      window.addEventListener("keydown", laterListener);
      try {
        action = () => {
          restoringCe.style.visibility = "visible";
        };
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        afterBtn.focus();
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.style.getPropertyValue("visibility")).toBe("visible");
        expect(restoringCe.style.getPropertyPriority("visibility")).toBe("");

        // Case 2: Later listener sets el.style.visibility = "hidden" (non-important) during Tab -> preserved on keyup.
        restoringCe.removeAttribute("style");
        action = () => {
          restoringCe.style.visibility = "hidden";
        };
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.style.getPropertyValue("visibility")).toBe("hidden");
        expect(restoringCe.style.getPropertyPriority("visibility")).toBe("");

        // Case 3: Element started with inline visibility: visible; later listener removes visibility during Tab -> preserved on timer.
        restoringCe.style.visibility = "visible";
        action = () => {
          restoringCe.style.removeProperty("visibility");
        };
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        await new Promise((r) => setTimeout(r, 0));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.style.getPropertyValue("visibility")).toBe("");
        expect(restoringCe.style.getPropertyPriority("visibility")).toBe("");

        // Case 4: Pre-existing inline visibility: hidden !important -> inline style stays 100% untouched.
        restoringCe.style.setProperty("visibility", "hidden", "important");
        action = null;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        afterBtn.focus();
        window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));
        await new Promise((r) => setTimeout(r, 0));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.style.getPropertyValue("visibility")).toBe("hidden");
        expect(restoringCe.style.getPropertyPriority("visibility")).toBe("important");

        // Case 5: Later listener sets an unrelated inline style (color) -> color is preserved and data-j3-tab-hide is removed.
        restoringCe.removeAttribute("style");
        action = () => {
          restoringCe.style.color = "red";
        };
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        afterBtn.focus();
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
        expect(restoringCe.style.getPropertyValue("visibility")).toBe("");
        expect(restoringCe.style.color).toBe("red");

        // Case 6 (a25.2): Later keydown listener replaces the entire inline style attribute with
        // "visibility: hidden !important; opacity: 0.5;" -> preserved verbatim across focusin, keyup, AND timer!
        const replacedStyle = "visibility: hidden !important; opacity: 0.5;";
        for (const restoreVia of ["focusin", "keyup", "timer"] as const) {
          restoringCe.removeAttribute("style");
          action = () => {
            restoringCe.setAttribute("style", replacedStyle);
          };
          beforeBtn.focus();
          beforeBtn.dispatchEvent(makeTrustedTab());
          expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
          expect(restoringCe.getAttribute("style")).toBe(replacedStyle);

          if (restoreVia === "focusin") {
            afterBtn.focus();
          } else if (restoreVia === "keyup") {
            window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));
          } else {
            await new Promise((r) => setTimeout(r, 0));
          }

          expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);
          expect(restoringCe.getAttribute("style")).toBe(replacedStyle);
          expect(restoringCe.style.getPropertyValue("visibility")).toBe("hidden");
          expect(restoringCe.style.getPropertyPriority("visibility")).toBe("important");
          expect(restoringCe.style.getPropertyValue("opacity")).toBe("0.5");
        }

        // Case 7 (a25.2): Pre-existing data-j3-tab-hide attribute is skipped by RowCore and never cleared.
        restoringCe.removeAttribute("style");
        restoringCe.setAttribute("data-j3-tab-hide", "1");
        action = null;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab());
        afterBtn.focus();
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");
        restoringCe.removeAttribute("data-j3-tab-hide");
      } finally {
        window.removeEventListener("keydown", laterListener);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("a25.1: preserves outer Tab suppression and direction state during nested synchronous keydown dispatch", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", { id: "a25-1-wrap" }, [
            h("button", { id: "a25-1-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a25-1-slot" }) },
            ),
            h("button", { id: "a25-1-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const wrapEl = wrapper.get("#a25-1-wrap").element as HTMLElement;
      const beforeBtn = wrapper.get("#a25-1-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a25-1-after").element as HTMLButtonElement;
      const slot = wrapper.get("#a25-1-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a25-1-rogue");
      restoringCe.id = "a25-1-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      const makeTrustedTab = (shiftKey = false): KeyboardEvent => {
        const ev = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
        Object.defineProperty(ev, "isTrusted", { value: true, configurable: true });
        return ev;
      };

      let nestedMode: "arrow" | "arrow+prevent" | "nested-canceled-tab" = "arrow";
      let nestedDispatched = 0;
      let hiddenAfterNested = false;
      const onWrapKeydown = (event: KeyboardEvent) => {
        if (event.key !== "Tab") return;
        if (nestedMode === "nested-canceled-tab" && !event.isTrusted) {
          event.preventDefault();
          return;
        }
        nestedDispatched += 1;
        if (nestedMode === "nested-canceled-tab") {
          wrapEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
        } else {
          wrapEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
        }
        hiddenAfterNested = restoringCe.getAttribute("data-j3-tab-hide") === "1";
        if (nestedMode === "arrow+prevent") {
          event.preventDefault();
        }
      };
      wrapEl.addEventListener("keydown", onWrapKeydown);
      try {
        // 1. Trusted outer Tab + synchronous nested ArrowDown keydown -> suppression stays active until focusin!
        nestedMode = "arrow";
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(nestedDispatched).toBe(1);
        expect(hiddenAfterNested).toBe(true);
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");

        // Native focusin after outer Tab finishes restores suppression cleanly.
        afterBtn.focus();
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);

        // 2. Trusted outer Tab + nested canceled synthetic Tab -> outer suppression stays active until keyup!
        nestedMode = "nested-canceled-tab";
        hiddenAfterNested = false;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(nestedDispatched).toBe(2);
        expect(hiddenAfterNested).toBe(true);
        expect(restoringCe.getAttribute("data-j3-tab-hide")).toBe("1");

        window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);

        // 3. Trusted outer Tab + nested ArrowDown + outer preventDefault() -> suppression restored on outer bubble!
        nestedMode = "arrow+prevent";
        hiddenAfterNested = false;
        beforeBtn.focus();
        beforeBtn.dispatchEvent(makeTrustedTab(false));
        expect(nestedDispatched).toBe(3);
        expect(hiddenAfterNested).toBe(true);
        expect(restoringCe.hasAttribute("data-j3-tab-hide")).toBe(false);

        // 4. Synthetic outer Tab + nested ArrowDown -> outer tabDirection stays intact so fallback redirects to afterBtn!
        nestedMode = "arrow";
        beforeBtn.focus();
        beforeBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
        restoringCe.focus();
        expect(document.activeElement).toBe(afterBtn);
      } finally {
        wrapEl.removeEventListener("keydown", onWrapKeydown);
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("a27.3: a synchronous nested keyup or focusin during an outer Tab keeps suppression and direction until that Tab ends", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", { id: "a27-3-wrap" }, [
            h("button", { id: "a27-3-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a27-3-slot" }) },
            ),
            h("button", { id: "a27-3-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const wrapEl = wrapper.get("#a27-3-wrap").element as HTMLElement;
      const rowEl = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const beforeBtn = wrapper.get("#a27-3-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a27-3-after").element as HTMLButtonElement;

      const restoringCe = document.createElement("x-a27-3-rogue");
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      wrapper.get("#a27-3-slot").element.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      const isSuppressed = () => restoringCe.getAttribute("data-j3-tab-hide") === "1" && rowEl.hasAttribute("inert");
      const isClean = () => !restoringCe.hasAttribute("data-j3-tab-hide") && !rowEl.hasAttribute("inert");
      const nested = {
        keyup: () => new KeyboardEvent("keyup", { key: "Shift", bubbles: true }),
        focusin: () => new FocusEvent("focusin", { bubbles: true }),
      };

      for (const type of ["keyup", "focusin"] as const) {
        let preventOuter = false;
        let suppressedAfterNested: boolean | null = null;
        const onWrapKeydown = (event: KeyboardEvent) => {
          if (event.key !== "Tab") return;
          if (preventOuter) event.preventDefault();
          wrapEl.dispatchEvent(nested[type]());
          suppressedAfterNested = isSuppressed();
        };
        wrapEl.addEventListener("keydown", onWrapKeydown);
        try {
          const pressTab = (trusted: boolean, shiftKey = false) => {
            const ev = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
            if (trusted) Object.defineProperty(ev, "isTrusted", { value: true, configurable: true });
            (document.activeElement as HTMLElement).dispatchEvent(ev);
          };

          // 1. The nested event leaves the outer Tab's suppression in place; the same event after the Tab ends it.
          beforeBtn.focus();
          pressTab(true);
          expect(suppressedAfterNested, type).toBe(true);
          expect(isSuppressed(), type).toBe(true);
          wrapEl.dispatchEvent(nested[type]());
          expect(isClean(), type).toBe(true);

          // 2. An outer Tab that is already canceled has nothing left to protect, so the nested event restores at once.
          preventOuter = true;
          beforeBtn.focus();
          pressTab(true);
          expect(suppressedAfterNested, type).toBe(false);
          expect(isClean(), type).toBe(true);
          preventOuter = false;

          // 3. The outer Tab's direction survives the nested event, so the focus fallback still leaves the right way.
          beforeBtn.focus();
          pressTab(false);
          restoringCe.focus();
          expect(document.activeElement, type).toBe(afterBtn);
          pressTab(false, true);
          restoringCe.focus();
          expect(document.activeElement, type).toBe(beforeBtn);
        } finally {
          wrapEl.removeEventListener("keydown", onWrapKeydown);
        }
      }
    } finally {
      wrapper.unmount();
    }
  });

  it("a27.1: the temporary inert during Tab never removes or replaces an inert the caller owns", async () => {
    const wrapper = mount(J3ListRow, {
      attachTo: document.body,
      props: { title: "Locked row", disabled: true },
      slots: { default: () => h("div", { id: "a27-1-slot" }) },
    });
    try {
      const rowEl = wrapper.element as HTMLElement;
      const restoringCe = document.createElement("x-a27-1-rogue");
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      wrapper.get("#a27-1-slot").element.appendChild(restoringCe);
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }
      const pressTab = () => {
        const ev = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
        Object.defineProperty(ev, "isTrusted", { value: true, configurable: true });
        document.body.dispatchEvent(ev);
      };
      const keyup = () => window.dispatchEvent(new KeyboardEvent("keyup", { key: "Tab", bubbles: true }));

      pressTab();
      expect(rowEl.hasAttribute("inert")).toBe(true);
      expect(restoringCe.hasAttribute("inert")).toBe(false);
      keyup();
      expect(rowEl.hasAttribute("inert")).toBe(false);

      // The caller takes the attribute over while the Tab is running.
      pressTab();
      rowEl.setAttribute("inert", "");
      keyup();
      expect(rowEl.getAttribute("inert")).toBe("");

      // Already inert before the Tab: left exactly as it is.
      pressTab();
      expect(rowEl.getAttribute("inert")).toBe("");
      keyup();
      expect(rowEl.getAttribute("inert")).toBe("");
    } finally {
      wrapper.unmount();
    }
  });

  it("a21.3: reverse Shift+Tab skips a preceding negative-tabindex non-delegating shadow host before the disabled row", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "a21-3-before", type: "button" }, "Before"),
            h(
              J3ListRow,
              { title: "Locked row", disabled: true },
              { leading: () => h("div", { id: "a21-3-slot" }) },
            ),
            h("button", { id: "a21-3-after", type: "button" }, "After"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    try {
      const beforeBtn = wrapper.get("#a21-3-before").element as HTMLButtonElement;
      const afterBtn = wrapper.get("#a21-3-after").element as HTMLButtonElement;
      const rowEl = wrapper.get('[data-j3-cmp="J3ListRow"]').element as HTMLElement;
      const slot = wrapper.get("#a21-3-slot").element as HTMLElement;

      const restoringCe = document.createElement("x-a21-3-rogue");
      restoringCe.id = "a21-3-rogue";
      restoringCe.setAttribute("tabindex", "0");
      const origSetAttr = restoringCe.setAttribute.bind(restoringCe);
      restoringCe.setAttribute = (name: string, value: string) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      slot.appendChild(restoringCe);

      // Place the negative-tabindex non-delegating shadow host immediately BEFORE the disabled row.
      const negHostBefore = document.createElement("x-a21-3-neg-before");
      negHostBefore.id = "a21-3-neg-before";
      negHostBefore.setAttribute("tabindex", "-1");
      const negShadowBefore = negHostBefore.attachShadow({ mode: "open", delegatesFocus: false });
      const negShadowBtn = document.createElement("button");
      negShadowBtn.id = "a21-3-neg-before-btn";
      negShadowBtn.type = "button";
      negShadowBtn.textContent = "Preceding negative shadow button";
      negShadowBefore.appendChild(negShadowBtn);
      rowEl.before(negHostBefore);

      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 0));
      }

      // Reverse Shift+Tab from afterBtn skips the disabled row AND the preceding tabindex="-1" host to land on beforeBtn.
      afterBtn.focus();
      afterBtn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
      );
      restoringCe.focus();
      expect(document.activeElement).toBe(beforeBtn);
      expect(negShadowBefore.activeElement).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });
});
