import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Button, J3ChatRow, J3Provider, components } from "../src/index";

function mockMatchMedia(coarse: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  let matches = coarse;
  const mql = {
    get matches() {
      return matches;
    },
    media: "(pointer: coarse)",
    onchange: null,
    addEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
    removeEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  };
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  return {
    setCoarse(next: boolean) {
      matches = next;
      const ev = { matches: next, media: "(pointer: coarse)" } as MediaQueryListEvent;
      for (const cb of listeners) cb(ev);
    },
  };
}

function makeTouch(identifier: number, clientX: number, clientY: number, target: EventTarget): Touch {
  return {
    identifier,
    clientX,
    clientY,
    screenX: clientX,
    screenY: clientY,
    pageX: clientX,
    pageY: clientY,
    radiusX: 1,
    radiusY: 1,
    rotationAngle: 0,
    force: 1,
    target,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("J3ChatRow", () => {
  it("is exported from @j3w1/ui and registered globally by the plugin", () => {
    expect(J3ChatRow).toBeDefined();
    expect(components.J3ChatRow).toBe(J3ChatRow);
    const app = createSSRApp({ template: "<div />" });
    app.use(UI);
    expect(app.component("J3ChatRow")).toBe(J3ChatRow);
  });

  it("renders all 7 inventory states with exact semantics and no native title attribute", async () => {
    // 1. Unread · count · pinned
    const unread = mount(J3ChatRow, {
      props: {
        name: "Lin · Yiwu supplier",
        time: "10:31",
        preview: "今天可以发货。",
        unread: true,
        count: 2,
        pinned: true,
      },
    });
    expect(unread.classes()).toContain("j3-chat-row");
    expect(unread.classes()).toContain("j3-chat-row--unread");
    expect(unread.attributes("data-j3-cmp")).toBe("J3ChatRow");
    expect(unread.find(".j3-chat-row-avatar").text()).toBe("LY");
    expect(unread.find(".j3-chat-row-avatar").attributes("style")).toContain("--_j3-avatar-ink:");
    expect(unread.find(".j3-chat-row-name").text()).toBe("Lin · Yiwu supplier");
    expect(unread.find(".j3-chat-row-time").text()).toBe("10:31");
    expect(unread.find(".j3-chat-row-text").text()).toBe("今天可以发货。");
    expect(unread.find(".j3-chat-row-count").text()).toBe("2");
    expect(unread.find(".j3-chat-row-mark--pinned").exists()).toBe(true);
    const unreadHit = unread.find("button.j3-chat-row-hit");
    expect(unreadHit.attributes("title")).toBeUndefined();
    expect(unreadHit.attributes("aria-label")).toBe(
      "Lin · Yiwu supplier · 今天可以发货。 · 2 unread messages · 10:31 · pinned",
    );

    // 2. Read · own message ✓✓
    const read = mount(J3ChatRow, {
      props: {
        name: "Tienda Cayma",
        time: "09:58",
        own: true,
        delivery: "read",
        preview: "Llegan el lunes.",
      },
    });
    const ticks = read.find(".j3-chat-row-ticks");
    expect(ticks.exists()).toBe(true);
    expect(ticks.classes()).toContain("j3-chat-row-ticks--read");
    expect(ticks.text()).toBe("✓✓");
    expect(ticks.attributes("aria-label")).toBe("Read");
    expect(read.get(".j3-chat-row-hit").attributes("aria-label")).toBe("Tienda Cayma · Read · Llegan el lunes. · 09:58");

    // 3. Muted group · sender · media
    const muted = mount(J3ChatRow, {
      props: {
        name: "Warehouse team",
        time: "09:12",
        sender: "Luis",
        media: "photo",
        muted: true,
        unread: true,
        count: 5,
      },
    });
    expect(muted.find(".j3-chat-row-sender").element.textContent).toBe("Luis: ");
    expect(muted.find(".j3-chat-row-media").text()).toContain("Photo");
    expect(muted.find(".j3-chat-row-media svg").exists()).toBe(true);
    expect(muted.find(".j3-chat-row-mark--muted").exists()).toBe(true);
    expect(muted.find(".j3-chat-row-count").text()).toBe("5");
    expect(muted.find(".j3-chat-row-hit").attributes("aria-label")).toContain("muted");

    // 4. Typing
    const typing = mount(J3ChatRow, {
      props: { name: "Customs broker", time: "09:40", typing: true },
    });
    expect(typing.findAll(".j3-chat-row-typing-dots > i")).toHaveLength(3);
    expect(typing.find(".j3-chat-row-typing-dots").attributes("aria-hidden")).toBe("true");
    expect(typing.find(".j3-chat-row-typing").text()).toBe("typing");
    expect(typing.find(".j3-chat-row-hit").attributes("aria-label")).toContain("typing");

    // 5. Selected (and active alias)
    const selected = mount(J3ChatRow, {
      props: {
        name: "Pedidos Arequipa",
        time: "10:42",
        preview: "Las cajas ya están rotuladas.",
        selected: true,
      },
    });
    expect(selected.classes()).toContain("j3-chat-row--selected");
    expect(selected.find(".j3-chat-row-hit").attributes("aria-current")).toBe("true");

    const active = mount(J3ChatRow, { props: { name: "Ops", active: true } });
    expect(active.classes()).toContain("j3-chat-row--selected");
    expect(active.find(".j3-chat-row-hit").attributes("aria-current")).toBe("true");

    // 6. Archived row
    const archived = mount(J3ChatRow, {
      props: { archived: true, name: "Archived", unread: true, count: 6 },
    });
    expect(archived.classes()).toContain("j3-chat-row--archived");
    expect(archived.find(".j3-chat-row-avatar--archive").exists()).toBe(true);
    expect(archived.find(".j3-chat-row-name").text()).toBe("Archived");
    expect(archived.find(".j3-chat-row-archived-count").text()).toBe("6");
    expect(archived.find(".j3-chat-row-hit").attributes("aria-label")).toBe("Archived · 6 chats");
    await archived.setProps({ count: 1200 });
    expect(archived.find(".j3-chat-row-archived-count").text()).toBe("1,200");

    const archivedSingle = mount(J3ChatRow, { props: { archived: true, count: 1 } });
    expect(archivedSingle.find(".j3-chat-row-name").text()).toBe("Archived");
    expect(archivedSingle.find(".j3-chat-row-hit").attributes("aria-label")).toBe("Archived · 1 chat");

    // 7. Disabled (38%)
    const disabled = mount(J3ChatRow, {
      props: {
        name: "Closed chat",
        time: "Mon",
        preview: "This chat is read-only.",
        disabled: true,
        href: "https://example.com/chat",
      },
    });
    expect(disabled.classes()).toContain("j3-chat-row--disabled");
    expect(disabled.attributes("aria-disabled")).toBe("true");
    expect(disabled.attributes("inert")).toBeDefined();
    expect(disabled.find("a").exists()).toBe(false);
    expect(disabled.find("button.j3-chat-row-hit").attributes("disabled")).toBeDefined();
  });

  it("renders delivery tick states for own messages only and supports all media types", () => {
    for (const [delivery, glyph, label] of [
      ["sending", "◌", "Sending"],
      ["sent", "✓", "Sent"],
      ["delivered", "✓✓", "Delivered"],
      ["read", "✓✓", "Read"],
    ] as const) {
      const w = mount(J3ChatRow, { props: { name: "Ana", own: true, delivery, preview: "Hi" } });
      expect(w.find(".j3-chat-row-ticks").text()).toBe(glyph);
      expect(w.find(".j3-chat-row-ticks").attributes("aria-label")).toBe(label);
    }

    const incoming = mount(J3ChatRow, { props: { name: "Ana", own: false, delivery: "read", preview: "Hi" } });
    expect(incoming.find(".j3-chat-row-ticks").exists()).toBe(false);

    for (const [media, word] of [
      ["photo", "Photo"],
      ["video", "Video"],
      ["sticker", "Sticker"],
      ["voice", "Voice message"],
      ["document", "Document"],
      ["link", "Link"],
    ] as const) {
      const bare = mount(J3ChatRow, { props: { name: "Team", media } });
      expect(bare.find(".j3-chat-row-media").text()).toContain(word);
      const withCaption = mount(J3ChatRow, { props: { name: "Team", media, preview: "Caption text" } });
      expect(withCaption.find(".j3-chat-row-media").text().trim()).toBe("");
      expect(withCaption.find(".j3-chat-row-text").text()).toBe("Caption text");
    }
  });

  it("formats unread count overflow at 99+ and renders dot when unread has no count", () => {
    const over = mount(J3ChatRow, { props: { name: "Alerts", count: 142 } });
    expect(over.classes()).toContain("j3-chat-row--unread");
    expect(over.find(".j3-chat-row-count").text()).toBe("99+");
    expect(over.find(".j3-chat-row-hit").attributes("aria-label")).toContain("142 unread messages");

    const dot = mount(J3ChatRow, { props: { name: "Alerts", unread: true } });
    expect(dot.find(".j3-chat-row-count--dot").exists()).toBe(true);
    expect(dot.find(".j3-chat-row-count--dot").text()).toBe("");
  });

  it("validates href through row-url safe link rules and emits select and activate when enabled", async () => {
    const safeInternal = mount(J3ChatRow, { props: { name: "Orders", href: "/chats/14" } });
    const aInternal = safeInternal.find("a.j3-chat-row-hit");
    expect(aInternal.exists()).toBe(true);
    expect(aInternal.attributes("href")).toBe("/chats/14");
    expect(aInternal.attributes("target")).toBeUndefined();

    const safeExternal = mount(J3ChatRow, { props: { name: "Portal", href: "https://example.com/c" } });
    const aExternal = safeExternal.find("a.j3-chat-row-hit");
    expect(aExternal.exists()).toBe(true);
    expect(aExternal.classes()).toContain("j3-chat-row-hit--external");
    expect(aExternal.attributes("target")).toBe("_blank");
    expect(aExternal.attributes("rel")).toBe("noopener noreferrer");
    // The row draws no arrow, so its name says that it opens a new tab (#795).
    expect(aExternal.attributes("aria-label")).toBe("Portal (opens in a new tab)");
    expect(aInternal.attributes("aria-label")).toBe("Orders");
    const archivedExternal = mount(J3ChatRow, { props: { archived: true, count: 1, href: "https://example.com/c" } });
    expect(archivedExternal.get("a").attributes("aria-label")).toBe("Archived · 1 chat (opens in a new tab)");
    const slotted = mount(J3ChatRow, {
      props: { name: "Portal", time: "10:31", href: "https://example.com/c" }, slots: { default: () => "Portal" },
    });
    const named = slotted.get("a.j3-chat-row-hit").attributes("aria-labelledby")!.split(" ").at(-1);
    expect(slotted.get(`[id="${named}"]`).element.textContent).toBe("10:31 (opens in a new tab)");

    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "vbscript:x", "file:///etc/passwd", "//evil.test/x"]) {
      const refused = mount(J3ChatRow, { props: { name: "Refused", href: bad } });
      expect(refused.find("a").exists()).toBe(false);
      expect(refused.find("button.j3-chat-row-hit").exists()).toBe(true);
    }

    const enabled = mount(J3ChatRow, { props: { name: "Lin" } });
    await enabled.find("button.j3-chat-row-hit").trigger("click");
    expect(enabled.emitted("activate")).toHaveLength(1);
    expect(enabled.emitted("select")).toHaveLength(1);

    const disabledArchived = mount(J3ChatRow, { props: { archived: true, disabled: true, count: 3 } });
    expect(disabledArchived.attributes("aria-disabled")).toBe("true");
    expect(disabledArchived.attributes("inert")).toBeDefined();
    await disabledArchived.find("button.j3-chat-row-hit").trigger("click");
    expect(disabledArchived.emitted("activate")).toBeUndefined();
    expect(disabledArchived.emitted("select")).toBeUndefined();
  });

  it("supports query match highlighting, avatar images, row-API aliases, and all slots", () => {
    const highlighted = mount(J3ChatRow, {
      props: {
        name: "Café Lima",
        sender: "María",
        preview: "Envío rápido",
        query: "cafe maria rapido",
        avatar: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
      },
    });
    expect(highlighted.find(".j3-chat-row-avatar > img").attributes("alt")).toBe("");
    expect(highlighted.find(".j3-chat-row-name mark.j3-match").text()).toBe("Café");
    expect(highlighted.find(".j3-chat-row-sender mark.j3-match").text()).toBe("María");
    expect(highlighted.find(".j3-chat-row-text mark.j3-match").text()).toBe("rápido");

    const aliased = mount(J3ChatRow, {
      props: { title: "Order R14", detail: "18 labels", value: "$84", state: "ok" },
    });
    expect(aliased.find(".j3-chat-row-name").text()).toBe("Order R14");
    expect(aliased.find(".j3-chat-row-text").text()).toBe("18 labels");
    expect(aliased.find(".j3-chat-row-value").text()).toBe("$84");
    expect(aliased.find('[data-j3-cmp="J3Status"]').exists()).toBe(true);
    expect(aliased.get(".j3-chat-row-hit").attributes("aria-label")).toBe(`Order R14 · 18 labels · $84 · ${aliased.get('[data-j3-cmp="J3Status"]').text()}`);

    const slotted = mount(J3ChatRow, {
      props: { name: "Custom" },
      slots: {
        leading: () => h("span", { class: "slot-lead" }, "L"),
        default: () => h("span", { class: "slot-name" }, "Custom Name"),
        meta: () => h("span", { class: "slot-meta" }, "Custom Meta"),
        trailing: () => h("span", { class: "slot-trail" }, "T"),
        actions: () => h(J3Button, { variant: "tertiary" }, () => "Mute"),
      },
    });
    expect(slotted.find(".slot-lead").text()).toBe("L");
    expect(slotted.find(".slot-name").text()).toBe("Custom Name");
    expect(slotted.find(".slot-meta").text()).toBe("Custom Meta");
    expect(slotted.find(".slot-trail").text()).toBe("T");
    expect(slotted.find(".j3-chat-row-actions").text()).toContain("Mute");
  });

  it("reveals row actions via toggle and swipe on coarse pointers while staying inline on fine pointers", async () => {
    mockMatchMedia(true);
    const wrapper = mount(J3ChatRow, {
      props: { name: "Warehouse team" },
      slots: {
        actions: () => h(J3Button, { variant: "tertiary" }, () => "Archive"),
      },
    });
    await nextTick();
    const toggle = wrapper.find("button.j3-row-more");
    expect(toggle.exists()).toBe(true);
    expect(toggle.attributes("aria-label")).toBe("Actions for Warehouse team");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find(".j3-chat-row-actions").exists()).toBe(false);

    // Click toggle expands actions
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find(".j3-chat-row-actions").exists()).toBe(true);

    // Swipe right (> 48px) collapses actions
    const rootEl = wrapper.element;
    await wrapper.trigger("touchstart", { touches: [makeTouch(1, 40, 20, rootEl)] });
    await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(1, 120, 22, rootEl)] });
    expect(wrapper.find(".j3-chat-row-actions").exists()).toBe(false);

    // Swipe left (< -48px) expands actions
    await wrapper.trigger("touchstart", { touches: [makeTouch(2, 160, 20, rootEl)] });
    await wrapper.trigger("touchend", { touches: [], changedTouches: [makeTouch(2, 80, 24, rootEl)] });
    expect(wrapper.find(".j3-chat-row-actions").exists()).toBe(true);
  });

  it("renders cleanly under SSR with selectable semantics", async () => {
    const app = createSSRApp(
      defineComponent({
        render: () =>
          h(J3Provider, null, () => [
            h(J3ChatRow, { name: "Lin · Yiwu supplier", time: "10:31", preview: "今天可以发货。", unread: true, count: 2, pinned: true }),
            h(J3ChatRow, { archived: true, count: 4, selectable: false }),
          ]),
      }),
    );
    app.use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3ChatRow"');
    expect(html).toContain("Lin · Yiwu supplier");
    expect(html).toContain('data-j3-selectable="false"');
  });
});

it("uses the sender and media fallback in the accessible name", () => {
  const row = mount(J3ChatRow, { props: { name: "Team", sender: "Luis", media: "photo", count: 5 } });
  expect(row.get(".j3-chat-row-hit").attributes("aria-label")).toContain("Luis: Photo");
  row.unmount();
});

it("associates the rendered slotted title and preview with the hit target", () => {
  const row = mount(J3ChatRow, {
    props: { name: "Old", count: 2 },
    slots: { default: () => "New title", meta: () => "New preview" },
  });
  const ids = row.get(".j3-chat-row-hit").attributes("aria-labelledby")?.split(" ") ?? [];
  const text = ids.map(id => row.get('[id="' + id + '"]').text()).join(" ");
  expect(text).toContain("New title");
  expect(text).toContain("New preview");
  expect(text).toContain("2 unread messages");
  row.unmount();
});

it("keeps selected focus visible and respects the row selection policy", () => {
  const css = readUiStyles();
  expect(css).toMatch(/\.j3-chat-row--selected[^{}]*\.j3-chat-row-hit:focus-visible\s*\{[^}]*outline-color:\s*HighlightText/);
  expect(css).toContain('.j3-chat-row[data-j3-selectable="false"] .j3-chat-row-text');
});
