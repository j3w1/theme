import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Avatar,
  J3Button,
  J3MessageBubble,
  J3MessageList,
  J3Provider,
  J3Status,
  type J3MessageItem,
  type J3MessageLink,
  type J3MessageQuote,
} from "../src/index";
import { buildRowOffsets, computeMessageWindow, linkAttrs, safeUrl, senderColour, unreadText } from "../src/primitives/messages";

const repoFile = (file: string) =>
  readFileSync(fileURLToPath(new URL(path.posix.join("../../..", file), import.meta.url)), "utf8");

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("messaging primitives (safeUrl, linkAttrs, senderColour, unreadText)", () => {
  it("safeUrl allows safe schemes and relative URLs and refuses unsafe schemes, network paths and controls", () => {
    expect(safeUrl("https://example.com/a?b=1#c")).toBe("https://example.com/a?b=1#c");
    expect(safeUrl("HTTP://example.com")).toBe("HTTP://example.com");
    expect(safeUrl("mailto:ops@example.com")).toBe("mailto:ops@example.com");
    expect(safeUrl("#section")).toBe("#section");
    expect(safeUrl("?q=1")).toBe("?q=1");
    expect(safeUrl("/docs/guide")).toBe("/docs/guide");
    expect(safeUrl("./local.md")).toBe("./local.md");
    expect(safeUrl("../up.md")).toBe("../up.md");
    expect(safeUrl("bare/path.md")).toBe("bare/path.md");

    for (const bad of [
      "",
      "   ",
      "javascript:alert(1)",
      "  JavaScript:alert(1)",
      "\tjavascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://example.com/a",
      "tel:+1234567",
      "blob:https://example.com/id",
      "//evil.example/path",
      "\\\\evil.example\\share",
      "/\\evil.example",
      "https://example.com/a\nb",
      "https://example.com/a\u0007b",
      "mailto:",
      "https://",
      "https:///no-host",
    ]) {
      expect(safeUrl(bad), `refuse ${JSON.stringify(bad)}`).toBeNull();
    }
    expect(safeUrl(null)).toBeNull();
    expect(safeUrl(undefined)).toBeNull();
    expect(safeUrl({} as unknown as string)).toBeNull();
  });

  it("linkAttrs marks external http(s) links with target=_blank and noopener noreferrer", () => {
    expect(linkAttrs("https://j3w1.github.io/theme/")).toEqual({
      href: "https://j3w1.github.io/theme/",
      external: true,
      target: "_blank",
      rel: "noopener noreferrer",
    });
    expect(linkAttrs("/components/j3messagebubble/")).toEqual({
      href: "/components/j3messagebubble/",
      external: false,
    });
    expect(linkAttrs("javascript:alert(1)")).toBeNull();
  });

  it("senderColour hashes deterministically to the 6 approved v5 sender tokens", () => {
    const allowed = new Set([
      "var(--color-v5-bright)",
      "var(--color-v5-rose)",
      "var(--color-v5-heading)",
      "var(--color-v5-status-quiet)",
      "var(--color-v5-string)",
      "var(--color-v5-violet)",
    ]);
    for (const name of ["Ana", "Lin", "Luis", "Customs", "Warehouse", "Ops", ""]) {
      const colour = senderColour(name);
      expect(allowed.has(colour), `${name} -> ${colour}`).toBe(true);
      expect(senderColour(name)).toBe(colour);
    }
  });

  it("unreadText formats singular, plural and zero counts with Intl.PluralRules", () => {
    expect(unreadText(0)).toBe("Unread messages");
    expect(unreadText(undefined)).toBe("Unread messages");
    expect(unreadText(1)).toBe("1 unread message");
    expect(unreadText(3)).toBe("3 unread messages");
    expect(unreadText(1200)).toBe("1,200 unread messages");
  });
});

describe("J3MessageBubble", () => {
  it("renders incoming, own, grouped positions and tail rules with ARIA metadata", () => {
    const incoming = mount(J3MessageBubble, {
      props: { text: "Please confirm.", time: "15:20", sender: "Ana", senderNote: "+51 999 000" },
    });
    expect(incoming.attributes("role")).toBe("listitem");
    expect(incoming.attributes("data-j3-cmp")).toBe("J3MessageBubble");
    expect(incoming.attributes("data-j3-selectable")).toBe("true");
    expect(incoming.classes()).toContain("j3-message-bubble");
    expect(incoming.classes()).toContain("j3-message-bubble--tail");
    expect(incoming.classes()).not.toContain("j3-message-bubble--own");
    expect(incoming.attributes("aria-label")).toBe("Ana · +51 999 000 · 15:20");
    expect(incoming.get(".j3-message-bubble-sender strong").text()).toBe("Ana");
    expect(incoming.get(".j3-message-bubble-sender small").text()).toBe("+51 999 000");
    expect(incoming.get(".j3-message-bubble-text").text()).toContain("Please confirm.");
    expect(incoming.get(".j3-message-bubble-meta").classes()).toContain("j3-message-bubble-meta--trailing");
    expect(incoming.find(".j3-message-bubble-meta-spacer").attributes("aria-hidden")).toBe("true");

    const own = mount(J3MessageBubble, {
      props: { text: "Confirmed.", own: true, state: "read", time: "15:21", position: "first" },
    });
    expect(own.classes()).toContain("j3-message-bubble--own");
    expect(own.classes()).toContain("j3-message-bubble--tail");
    expect(own.classes()).toContain("j3-message-bubble--first");
    expect(own.find(".j3-message-bubble-sender").exists()).toBe(false);
    expect(own.get(".j3-message-bubble-meta .j3-message-bubble-ticks").classes()).toContain("j3-message-bubble-ticks--read");
    expect(own.get(".j3-message-bubble-meta .j3-message-bubble-ticks").attributes("aria-label")).toBe("Read");

    const middle = mount(J3MessageBubble, {
      props: { text: "Second line", sender: "Ana", position: "middle", time: "15:22" },
    });
    expect(middle.classes()).toContain("j3-message-bubble--grouped");
    expect(middle.classes()).not.toContain("j3-message-bubble--tail");
    expect(middle.find(".j3-message-bubble-sender").exists()).toBe(false);

    const last = mount(J3MessageBubble, {
      props: { text: "Third line", sender: "Ana", position: "last", time: "15:22" },
    });
    expect(last.classes()).toContain("j3-message-bubble--grouped");
    expect(last.classes()).not.toContain("j3-message-bubble--tail");
  });

  it("renders system notice pill when system is true", () => {
    const sys = mount(J3MessageBubble, { props: { system: true, text: "Ana created this group" } });
    expect(sys.attributes("role")).toBe("listitem");
    expect(sys.classes()).toContain("j3-message-bubble--system");
    expect(sys.get("span").text()).toBe("Ana created this group");
    expect(sys.find(".j3-message-bubble-card").exists()).toBe(false);
  });

  it("renders all delivery tick states and status badge states", () => {
    const sending = mount(J3MessageBubble, { props: { text: "Hi", own: true, state: "sending", time: "09:00" } });
    expect(sending.find(".j3-message-bubble-meta [data-j3-cmp='J3LoadingIndicator']").exists()).toBe(true);

    const sent = mount(J3MessageBubble, { props: { text: "Hi", own: true, state: "sent", time: "09:00" } });
    expect(sent.get(".j3-message-bubble-meta .j3-message-bubble-ticks").text()).toBe("✓");
    expect(sent.get(".j3-message-bubble-meta .j3-message-bubble-ticks").attributes("aria-label")).toBe("Sent");

    const delivered = mount(J3MessageBubble, { props: { text: "Hi", own: true, state: "delivered", time: "09:00" } });
    expect(delivered.get(".j3-message-bubble-meta .j3-message-bubble-ticks").text()).toBe("✓✓");
    expect(delivered.get(".j3-message-bubble-meta .j3-message-bubble-ticks").attributes("aria-label")).toBe("Delivered");

    const edited = mount(J3MessageBubble, { props: { text: "Updated", state: "edited", time: "09:05" } });
    expect(edited.get(".j3-message-bubble-edited").text()).toBe("edited");

    for (const [state, word] of [
      ["held", "On hold"],
      ["failed", "Failed"],
      ["unclear", "Unclear"],
      ["marked", "Marked sent by you"],
      ["draft", "Draft"],
      ["stopped", "Stopped"],
    ] as const) {
      const w = mount(J3MessageBubble, { props: { text: "Item", state, time: "09:10" } });
      expect(w.get(".j3-message-bubble-meta [data-j3-cmp='J3Status']").text()).toContain(word);
    }
  });

  it("renders failed row with error reason and emits retry", async () => {
    const w = mount(J3MessageBubble, {
      props: { text: "Uploading build", own: true, state: "failed", time: "09:18", error: "Network timeout" },
    });
    expect(w.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--failed");
    expect(w.get(".j3-message-bubble-failed-reason").attributes("role")).toBe("status");
    expect(w.get(".j3-message-bubble-failed-reason").text()).toBe("× Network timeout");
    await w.get(".j3-message-bubble-failed-row button").trigger("click");
    expect(w.emitted("retry")).toHaveLength(1);
  });

  it("renders reply quote (string or object) and emits quote on click", async () => {
    const q: J3MessageQuote = { sender: "Lin", text: "Ships today.", image: "/thumb.png" };
    const w = mount(J3MessageBubble, { props: { text: "Got it", quote: q, time: "09:15" } });
    const btn = w.get("button.j3-message-bubble-quote");
    expect(btn.get("strong").text()).toBe("Lin");
    expect(btn.get(".j3-message-bubble-quote-text span").text()).toBe("Ships today.");
    expect(btn.get("img").attributes("src")).toBe("/thumb.png");
    await btn.trigger("click");
    expect(w.emitted("quote")?.[0]).toEqual([q]);

    const strReply = mount(J3MessageBubble, { props: { text: "Sure", reply: "Earlier note" } });
    expect(strReply.get("button.j3-message-bubble-quote strong").text()).toBe("You");
    expect(strReply.get("button.j3-message-bubble-quote .j3-message-bubble-quote-text span").text()).toBe("Earlier note");
  });

  it("renders 2x2 media grid with +N overflow and respects onZoom listener vs built-in viewer", async () => {
    const images = ["/a.png", "/b.png", "/c.png", "/d.png", "/e.png", "/f.png"];
    const withListener = mount(J3MessageBubble, {
      props: { images, alt: "Parcel", time: "10:00", onZoom: vi.fn() },
    });
    expect(withListener.get(".j3-message-bubble-media-grid").classes()).toContain("j3-message-bubble-media-grid--n4");
    const cells = withListener.findAll("button.j3-message-bubble-media-cell");
    expect(cells).toHaveLength(4);
    expect(cells[3].get(".j3-message-bubble-media-more").text()).toBe("+2");
    expect(cells[3].attributes("aria-label")).toBe("Open photo 4 of 6 (+2 more)");
    await cells[0].trigger("click");
    expect(withListener.emitted("zoom")?.[0]).toEqual(["/a.png"]);
    expect(withListener.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    const noListener = mount(J3MessageBubble, { props: { image: "/single.png", alt: "Receipt" } });
    await noListener.get("button.j3-message-bubble-media-cell").trigger("click");
    expect(noListener.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(noListener.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/single.png");
    await noListener.get(".j3-message-bubble-lightbox-close").trigger("click");
    expect(noListener.find(".j3-message-bubble-lightbox").exists()).toBe(false);
  });

  it("renders file attachment, translation with lang, reactions, forward, deleted state, and slots", async () => {
    const w = mount(J3MessageBubble, {
      props: {
        text: "今天可以发货。",
        lang: "zh",
        translation: "Can ship today.",
        file: "packing-list.pdf",
        size: "148 KB",
        forward: true,
        reactions: ["✓ 2", { label: "👍 1" }],
        time: "10:31",
      },
    });
    expect(w.get(".j3-message-bubble-file strong").text()).toBe("packing-list.pdf");
    expect(w.get(".j3-message-bubble-file small").text()).toBe("148 KB");
    expect(w.get(".j3-message-bubble-text").attributes("lang")).toBe("zh");
    expect(w.get(".j3-message-bubble-translation").text()).toContain("Can ship today.");
    await w.get("button.j3-message-bubble-forward").trigger("click");
    expect(w.emitted("forward")).toHaveLength(1);
    const chips = w.findAll("button.j3-message-bubble-reaction");
    expect(chips.map(c => c.text())).toEqual(["✓ 2", "👍 1"]);
    await chips[0].trigger("click");
    expect(w.emitted("react")?.[0]).toEqual(["✓ 2"]);

    const delOwn = mount(J3MessageBubble, { props: { text: "Hidden", own: true, state: "deleted", time: "10:32", forward: true, reactions: ["✓"] } });
    expect(delOwn.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--deleted");
    expect(delOwn.get(".j3-message-bubble-deleted").text()).toContain("You deleted this message");
    expect(delOwn.find(".j3-message-bubble-forward").exists()).toBe(false);
    expect(delOwn.find(".j3-message-bubble-reactions").exists()).toBe(false);

    const actions = mount(J3MessageBubble, {
      props: { text: "Please confirm.", state: "held", time: "15:20" },
      slots: {
        actions: () => [
          h(J3Button, { variant: "primary" }, () => "Approve"),
          h(J3Button, null, () => "Hold"),
        ],
      },
    });
    expect(actions.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--square");
    expect(actions.find(".j3-message-bubble-actions > .j3-message-bubble-meta--in-actions").exists()).toBe(true);
  });

  it("refuses unsafe link card URLs (javascript:, data:, //host, control chars) and renders plain group", () => {
    const safeLink: J3MessageLink = {
      url: "https://j3w1.github.io/theme/",
      title: "Theme guide",
      description: "Tokens and components",
    };
    const ok = mount(J3MessageBubble, { props: { text: "Read this", link: safeLink } });
    const a = ok.get("a.j3-message-bubble-link-card");
    expect(a.attributes("href")).toBe("https://j3w1.github.io/theme/");
    expect(a.attributes("target")).toBe("_blank");
    expect(a.attributes("rel")).toBe("noopener noreferrer");

    for (const url of ["javascript:alert(1)", "data:text/html,hi", "//evil.example/x", "https://example.com/a\nb"]) {
      const bad = mount(J3MessageBubble, {
        props: { text: "Untrusted", link: { url, title: "Bad link", description: "Should not link" } },
      });
      expect(bad.find("a.j3-message-bubble-link-card").exists(), url).toBe(false);
      const plain = bad.get("div.j3-message-bubble-link-card--plain");
      expect(plain.attributes("role")).toBe("group");
      expect(plain.text()).toContain("Bad link");
    }
  });
});

describe("J3MessageList", () => {
  const sample: J3MessageItem[] = [
    { id: 1, day: "Dec 11", sender: "Ana", text: "First in group", time: "09:12" },
    { id: 2, day: "Dec 11", sender: "Ana", text: "Second in group", time: "09:12" },
    { id: 3, day: "Dec 12", sender: "Lin", text: "Next day", time: "10:00", own: false },
    { id: 4, day: "Dec 12", sender: "You", text: "Own reply", time: "10:01", own: true, state: "read" },
  ];

  it("groups messages by day and sender, renders day and unread dividers, typing indicator and jump-to-latest", async () => {
    const w = mount(J3MessageList, {
      props: {
        messages: sample,
        unread: 3,
        unreadCount: 2,
        typing: "Lin",
        hasMore: true,
        height: 240,
      },
    });
    expect(w.attributes("data-j3-cmp")).toBe("J3MessageList");
    expect(w.get('[role="log"]').attributes("aria-live")).toBe("polite");
    expect(w.find('[role="list"]').exists()).toBe(true);

    const days = w.findAll(".j3-message-list-day:not(.j3-message-list-day--unread) > span").map(d => d.text());
    expect(days).toEqual(["Dec 11", "Dec 12"]);
    expect(w.get(".j3-message-list-day--unread > span").text()).toBe("2 unread messages");

    const bubbles = w.findAll("[data-j3-cmp='J3MessageBubble']");
    expect(bubbles).toHaveLength(4);
    expect(bubbles[0].classes()).toContain("j3-message-bubble--first");
    expect(bubbles[1].classes()).toContain("j3-message-bubble--last");
    expect(bubbles[1].classes()).toContain("j3-message-bubble--grouped");
    expect(bubbles[2].classes()).toContain("j3-message-bubble--single");
    expect(bubbles[3].classes()).toContain("j3-message-bubble--own");

    expect(w.get(".j3-message-list-typing-name").text()).toBe("Lin is typing");
    expect(w.findAll(".j3-message-list-typing-dots i")).toHaveLength(3);

    const latestBtn = w.get("button.j3-message-list-latest");
    expect(latestBtn.attributes("aria-label")).toBe("Jump to latest · 2 unread messages");
    expect(w.get(".j3-message-list-latest-count").text()).toBe("2");
    await latestBtn.trigger("click");
    expect(w.emitted("latest")?.length).toBeGreaterThanOrEqual(1);

    await w.get(".j3-message-list-older").trigger("click");
    expect(w.emitted("older")).toHaveLength(1);
  });

  it("supports loading skeleton, empty state, selection mode and bubble event forwarding", async () => {
    const loading = mount(J3MessageList, { props: { messages: [], loading: true } });
    expect(loading.find("[data-j3-cmp='J3Skeleton']").exists()).toBe(true);
    expect(loading.find(".j3-message-list-empty").exists()).toBe(false);

    const empty = mount(J3MessageList, { props: { messages: [] } });
    expect(empty.get(".j3-message-list-empty").text()).toContain("No messages");

    const sel = mount(J3MessageList, {
      props: {
        messages: [
          { id: "m1", sender: "Ana", text: "Fail me", state: "failed", time: "09:00", forward: true, reactions: ["✓"] },
        ],
        selection: true,
        selected: [],
      },
    });
    await sel.get("[data-j3-cmp='J3Checkbox'] button").trigger("click");
    expect(sel.emitted("update:selected")?.[0]).toEqual([["m1"]]);
    await sel.get(".j3-message-bubble-failed-row button").trigger("click");
    expect(sel.emitted("retry")?.[0]?.[0]).toMatchObject({ id: "m1" });
    await sel.get("button.j3-message-bubble-forward").trigger("click");
    expect(sel.emitted("forward")?.[0]?.[0]).toMatchObject({ id: "m1" });
    await sel.get("button.j3-message-bubble-reaction").trigger("click");
    expect(sel.emitted("react")?.[0]?.[0]).toMatchObject({ id: "m1" });
    expect(sel.emitted("react")?.[0]?.[1]).toBe("✓");
  });

  it("hydrates SSR markup cleanly for both J3MessageBubble and J3MessageList with zero mismatches", async () => {
    const tree = () =>
      h(J3Provider, null, () => [
        h(J3MessageBubble, { text: "Please confirm.", own: true, state: "read", time: "15:20" }),
        h(J3MessageList, {
          messages: sample,
          unread: 3,
          unreadCount: 2,
          typing: "Ana",
          height: 220,
        }),
      ]);
    const html = await renderToString(createSSRApp(tree).use(UI));
    expect(html).toContain("Please confirm.");
    expect(html).toContain("2 unread messages");
    expect(html).toContain("Ana is typing");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const warnings: string[] = [];
    const spy = vi.spyOn(console, "warn").mockImplementation((...args) => {
      warnings.push(args.map(String).join(" "));
    });
    const app = createSSRApp(tree).use(UI);
    app.mount(host);
    await nextTick();
    expect(warnings.filter(w => /hydrat/i.test(w))).toEqual([]);
    app.unmount();
    spy.mockRestore();
  });

  it("CSS contract: message styles use zero literal colours and zero px font-size or line-height", () => {
    const block =
      repoFile("packages/ui/src/styles/components/j3messagebubble.css") +
      "\n" +
      repoFile("packages/ui/src/styles/components/j3messagelist.css");
    expect(block).toContain("/* J3MessageBubble");
    expect(block).toContain("/* J3MessageList");
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(block).not.toMatch(/\b(?:font-size|line-height)\s*:\s*[^;]*\b\d+(?:\.\d+)?px\b/i);
    expect(block).toContain("@media (prefers-reduced-motion: reduce)");
    expect(block).toContain(':where(.j3-provider[data-j3-motion="reduce"])');
    expect(block).toContain("@media (forced-colors: active)");
    expect(block).toContain("font-optical-sizing: none;");
    expect(block).toContain(".j3-message-bubble-meta--in-actions");
    expect(block).toContain("white-space: normal;");
  });

  it("a2.1: J3MessageBubble updates square state, actions container, default slot, and meta placement reactively when slots are added/removed after mount", async () => {
    const showActions = ref(false);
    const showMeta = ref(false);
    const showDefault = ref(false);
    const Host = defineComponent({
      setup() {
        return () => {
          const slots: Record<string, () => unknown> = {};
          if (showDefault.value) slots.default = () => h("strong", { class: "custom-body" }, "Slotted body");
          if (showActions.value) slots.actions = () => [h(J3Button, { variant: "primary" }, () => "Approve")];
          if (showMeta.value) slots.meta = () => h("span", { class: "custom-meta" }, "Custom meta");
          return h(
            J3MessageBubble,
            { image: "/photo.png", time: "15:20", state: "held" },
            slots,
          );
        };
      },
    });
    const w = mount(Host);
    // Initial: image only (no text, no default/actions/meta slots) -> media-only & overlay meta, no actions container.
    expect(w.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--media");
    expect(w.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--square");
    expect(w.find(".j3-message-bubble-actions").exists()).toBe(false);
    expect(w.find(".j3-message-bubble-text").exists()).toBe(false);
    expect(w.get(".j3-message-bubble-meta").classes()).toContain("j3-message-bubble-meta--overlay");

    // Dynamically add default slot -> no longer media-only, renders text with trailing meta.
    showDefault.value = true;
    await nextTick();
    expect(w.find(".j3-message-bubble-text").exists()).toBe(true);
    expect(w.get(".custom-body").text()).toBe("Slotted body");
    expect(w.get(".j3-message-bubble-card").classes()).not.toContain("j3-message-bubble-card--media");
    expect(w.get(".j3-message-bubble-meta").classes()).toContain("j3-message-bubble-meta--trailing");

    // Dynamically add actions slot -> actions container appears with meta moved inside actions.
    showActions.value = true;
    await nextTick();
    expect(w.find(".j3-message-bubble-actions").exists()).toBe(true);
    expect(w.find(".j3-message-bubble-actions > .j3-message-bubble-meta--in-actions").exists()).toBe(true);

    // Dynamically add meta slot -> replaces built-in meta inside actions and below card.
    showMeta.value = true;
    await nextTick();
    expect(w.find(".custom-meta").exists()).toBe(true);
    expect(w.find(".j3-message-bubble-meta--in-actions").exists()).toBe(false);

    // Dynamically remove all three slots -> reverts back to media-only with overlay meta and no actions container.
    showMeta.value = false;
    showActions.value = false;
    showDefault.value = false;
    await nextTick();
    expect(w.find(".j3-message-bubble-actions").exists()).toBe(false);
    expect(w.find(".custom-meta").exists()).toBe(false);
    expect(w.find(".j3-message-bubble-text").exists()).toBe(false);
    expect(w.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--media");
    expect(w.get(".j3-message-bubble-meta").classes()).toContain("j3-message-bubble-meta--overlay");

    // Text-only bubble: adding and removing actions slot toggles j3-message-bubble-card--square reactively.
    const textActions = ref(false);
    const TextHost = defineComponent({
      setup() {
        return () =>
          h(
            J3MessageBubble,
            { text: "Plain text", time: "15:21" },
            textActions.value ? { actions: () => h(J3Button, null, () => "Hold") } : {},
          );
      },
    });
    const tw = mount(TextHost);
    expect(tw.get(".j3-message-bubble-card").classes()).not.toContain("j3-message-bubble-card--square");
    expect(tw.find(".j3-message-bubble-actions").exists()).toBe(false);
    textActions.value = true;
    await nextTick();
    expect(tw.get(".j3-message-bubble-card").classes()).toContain("j3-message-bubble-card--square");
    expect(tw.find(".j3-message-bubble-actions").exists()).toBe(true);
    textActions.value = false;
    await nextTick();
    expect(tw.get(".j3-message-bubble-card").classes()).not.toContain("j3-message-bubble-card--square");
    expect(tw.find(".j3-message-bubble-actions").exists()).toBe(false);
  });

  it("a2.2: J3MessageList forwards selectable to J3ScrollArea, fallback J3MessageBubble, and slotted children including true override under J3Provider selectable=false", () => {
    for (const mode of [false, "all", true] as const) {
      const expected = String(mode);
      const fallback = mount(J3Provider, {
        props: { selectable: false },
        slots: {
          default: () =>
            h(J3MessageList, {
              selectable: mode,
              messages: [{ id: 1, sender: "Ana", text: "Hello", time: "09:00", state: "held" }],
            }),
        },
      });
      expect(fallback.get("[data-j3-cmp='J3MessageList']").attributes("data-j3-selectable"), `list ${expected}`).toBe(expected);
      expect(fallback.get("[data-j3-cmp='J3ScrollArea']").attributes("data-j3-selectable"), `scroll ${expected}`).toBe(expected);
      expect(fallback.get("[data-j3-cmp='J3MessageBubble']").attributes("data-j3-selectable"), `bubble ${expected}`).toBe(expected);
      expect(fallback.get("[data-j3-cmp='J3Status']").attributes("data-j3-selectable"), `status ${expected}`).toBe(expected);

      const slotted = mount(J3Provider, {
        props: { selectable: false },
        slots: {
          default: () =>
            h(
              J3MessageList,
              {
                selectable: mode,
                messages: [{ id: 1, sender: "Ana", text: "Custom", time: "09:00" }],
              },
              {
                message: () => [
                  h(J3Avatar, { name: "Ana" }),
                  h(J3Status, { state: "ok", label: "Synced" }),
                ],
              },
            ),
        },
      });
      expect(slotted.get("[data-j3-cmp='J3Avatar']").attributes("data-j3-selectable"), `slotted avatar ${expected}`).toBe(expected);
      expect(slotted.get("[data-j3-cmp='J3Status']").attributes("data-j3-selectable"), `slotted status ${expected}`).toBe(expected);
    }
  });

  it("a2.3: J3MessageBubble forwards selectable to J3Status, J3LoadingIndicator, slotted J3Avatar, and CSS omits forced user-select on quote text", () => {
    for (const mode of [false, "all", true] as const) {
      const expected = String(mode);
      const statusBubble = mount(J3Provider, {
        props: { selectable: false },
        slots: {
          default: () =>
            h(
              J3MessageBubble,
              { selectable: mode, state: "held", time: "09:10", quote: { sender: "Lin", text: "Quoted" } },
              { default: () => h(J3Avatar, { name: "Ana" }) },
            ),
        },
      });
      expect(statusBubble.get("[data-j3-cmp='J3MessageBubble']").attributes("data-j3-selectable")).toBe(expected);
      for (const st of statusBubble.findAll("[data-j3-cmp='J3Status']")) {
        expect(st.attributes("data-j3-selectable"), `bubble J3Status ${expected}`).toBe(expected);
      }
      expect(statusBubble.get("[data-j3-cmp='J3Avatar']").attributes("data-j3-selectable"), `bubble slotted J3Avatar ${expected}`).toBe(expected);

      const sendingBubble = mount(J3Provider, {
        props: { selectable: false },
        slots: {
          default: () =>
            h(J3MessageBubble, { selectable: mode, own: true, state: "sending", text: "Sending...", time: "09:11" }),
        },
      });
      expect(
        sendingBubble.get("[data-j3-cmp='J3LoadingIndicator']").attributes("data-j3-selectable"),
        `bubble J3LoadingIndicator ${expected}`,
      ).toBe(expected);
    }

    const css = repoFile("packages/ui/src/styles/components/j3messagebubble.css");
    const quoteRule = css.match(/\.j3-message-bubble \.j3-message-bubble-quote-text > span\s*\{[^}]*\}/);
    expect(quoteRule).not.toBeNull();
    expect(quoteRule![0]).not.toContain("user-select");
  });

  it("a2.4: J3MessageList renders all rows at <= 200 messages and windows > 200 messages with bounded DOM and aria-setsize/aria-posinset", async () => {
    const makeMessages = (count: number): J3MessageItem[] =>
      Array.from({ length: count }, (_, i) => ({
        id: `m-${i + 1}`,
        day: i < count / 2 ? "Day 1" : "Day 2",
        sender: i % 3 === 0 ? "Ana" : "Lin",
        text: `Message ${i + 1}`,
        time: "09:00",
      }));

    // At exactly 200 messages, windowing stays OFF: every message renders natively in the DOM.
    const exact200 = mount(J3MessageList, {
      props: { messages: makeMessages(200), height: 360 },
    });
    await nextTick();
    expect(exact200.findAll('[role="listitem"]')).toHaveLength(200);
    expect(exact200.find(".j3-message-list-spacer").exists()).toBe(false);

    // At 1,000 messages, windowing activates: renders a bounded subset (< 100 DOM rows) with accurate aria-setsize/aria-posinset.
    const big = mount(J3MessageList, {
      props: { messages: makeMessages(1000), height: 360 },
    });
    await nextTick();
    const items = big.findAll('[role="listitem"]');
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThan(100);
    for (const item of items) {
      expect(item.attributes("aria-setsize")).toBe("1000");
      const pos = Number(item.attributes("aria-posinset"));
      expect(pos).toBeGreaterThanOrEqual(1);
      expect(pos).toBeLessThanOrEqual(1000);
    }
    expect(big.findAll(".j3-message-list-spacer").length).toBe(2);
    expect(big.get(".j3-message-list-items").attributes("aria-live")).toBe("off");

    // Prefix sums & one-viewport overscan math for mixed heights.
    const heights = Array.from({ length: 1000 }, (_, i) => (i % 5 === 0 ? 140 : 48));
    const prefix = buildRowOffsets(heights);
    const win = computeMessageWindow(prefix, heights.length, prefix[500], 360);
    expect(prefix[win.start]).toBeLessThanOrEqual(prefix[500] - 360);
    expect(prefix[win.end]).toBeGreaterThanOrEqual(prefix[500] + 720);
    expect(win.topSpacer + (prefix[win.end] - prefix[win.start]) + win.bottomSpacer).toBe(win.totalHeight);

    // Polite live region announces only newly appended tail messages (not prepended older messages).
    const initial = makeMessages(250);
    const live = mount(J3MessageList, { props: { messages: initial, height: 360 } });
    await nextTick();
    expect(live.find(".j3-message-list-log > .j3-message-list-sr").exists()).toBe(false);
    // Prepend older message -> must not trigger live announcement.
    await live.setProps({ messages: [{ id: "older-0", sender: "Ana", text: "Older history", time: "08:00" }, ...initial] });
    await nextTick();
    expect(live.find(".j3-message-list-log > .j3-message-list-sr").exists()).toBe(false);
    // Append new message at tail -> announces politely.
    await live.setProps({
      messages: [
        { id: "older-0", sender: "Ana", text: "Older history", time: "08:00" },
        ...initial,
        { id: "tail-251", sender: "Lin", text: "Arrived now", time: "10:15" },
      ],
    });
    await nextTick();
    const sr = live.get(".j3-message-list-log > .j3-message-list-sr");
    expect(sr.attributes("aria-live")).toBe("polite");
    expect(sr.text()).toBe("Lin: Arrived now");
  });

  it("a2.5: J3MessageBubble preview modal traps Tab and Shift+Tab and Escape closes and restores focus", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const outsideBefore = document.createElement("button");
    outsideBefore.textContent = "Before";
    host.appendChild(outsideBefore);
    const mountTarget = document.createElement("div");
    host.appendChild(mountTarget);
    const outsideAfter = document.createElement("button");
    outsideAfter.textContent = "After";
    host.appendChild(outsideAfter);

    const w = mount(J3MessageBubble, {
      props: { image: "/single.png", alt: "Receipt" },
      attachTo: mountTarget,
    });
    const trigger = w.get("button.j3-message-bubble-media-cell").element as HTMLButtonElement;
    trigger.focus();
    await w.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    const closeBtn = w.get("button.j3-message-bubble-lightbox-close").element as HTMLButtonElement;
    expect(document.activeElement).toBe(closeBtn);

    const tabEvt = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    window.dispatchEvent(tabEvt);
    expect(tabEvt.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    const shiftTabEvt = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    window.dispatchEvent(shiftTabEvt);
    expect(shiftTabEvt.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    const escEvt = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    window.dispatchEvent(escEvt);
    await nextTick();
    expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    w.unmount();
  });

  it("a2.6: J3MessageList recovers focus deterministically on BOTH jump-to-latest disappearance paths", async () => {
    // Path 1: scrolled up (below = true) with unreadCount = 0 -> activating button unmounts it and moves focus inside the list (never document.body).
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 1000 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 240 : 0;
      },
    });
    try {
      const host1 = document.createElement("div");
      document.body.appendChild(host1);
      const w1 = mount(J3MessageList, {
        props: { messages: sample, height: 240 },
        attachTo: host1,
      });
      await nextTick();
      const view1 = w1.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      view1.scrollTop = 100;
      view1.dispatchEvent(new Event("scroll"));
      await nextTick();
      const btn1 = w1.get("button.j3-message-list-latest").element as HTMLButtonElement;
      btn1.focus();
      expect(document.activeElement).toBe(btn1);
      await w1.get("button.j3-message-list-latest").trigger("click");
      await nextTick();
      expect(w1.find("button.j3-message-list-latest").exists()).toBe(false);
      expect(document.activeElement).not.toBe(document.body);
      expect(w1.element.contains(document.activeElement)).toBe(true);
      w1.unmount();

      // Path 2: @latest handler resets unreadCount from > 0 to 0 while already at bottom -> button unmounts and focus recovers inside the list.
      const host2 = document.createElement("div");
      document.body.appendChild(host2);
      const unreadCount = ref(3);
      const Host2 = defineComponent({
        setup() {
          return () =>
            h(J3MessageList, {
              messages: sample,
              unreadCount: unreadCount.value,
              height: 240,
              onLatest: () => {
                unreadCount.value = 0;
              },
            });
        },
      });
      const w2 = mount(Host2, { attachTo: host2 });
      await nextTick();
      const btn2 = w2.get("button.j3-message-list-latest").element as HTMLButtonElement;
      btn2.focus();
      expect(document.activeElement).toBe(btn2);
      await w2.get("button.j3-message-list-latest").trigger("click");
      await nextTick();
      expect(w2.find("button.j3-message-list-latest").exists()).toBe(false);
      expect(document.activeElement).not.toBe(document.body);
      expect(w2.element.contains(document.activeElement)).toBe(true);
      w2.unmount();
    } finally {
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a2.7: J3MessageList owns one role=listitem per row for default fallback, custom #message slot, and selection mode with zero nested listitems", () => {
    // Default fallback
    const fallback = mount(J3MessageList, { props: { messages: sample } });
    const fallbackItems = fallback.findAll('[role="list"] [role="listitem"]');
    expect(fallbackItems).toHaveLength(sample.length);
    for (const item of fallbackItems) {
      expect(item.classes()).toContain("j3-message-list-slot");
      expect(item.findAll('[role="listitem"]')).toHaveLength(0);
    }

    // Custom #message slot (plain div)
    const custom = mount(J3MessageList, {
      props: { messages: sample },
      slots: {
        message: ({ message }: { message: J3MessageItem }) => h("div", { class: "custom-row" }, message.text),
      },
    });
    const customItems = custom.findAll('[role="list"] [role="listitem"]');
    expect(customItems).toHaveLength(sample.length);
    for (const item of customItems) {
      expect(item.find(".custom-row").exists()).toBe(true);
      expect(item.findAll('[role="listitem"]')).toHaveLength(0);
    }

    // Selection mode: checkbox lives inside the single listitem with zero nested listitems
    const sel = mount(J3MessageList, { props: { messages: sample, selection: true, selected: [] } });
    const selItems = sel.findAll('[role="list"] [role="listitem"]');
    expect(selItems).toHaveLength(sample.length);
    for (const item of selItems) {
      expect(item.find("[data-j3-cmp='J3Checkbox']").exists()).toBe(true);
      expect(item.find("[data-j3-cmp='J3MessageBubble']").exists()).toBe(true);
      expect(item.findAll('[role="listitem"]')).toHaveLength(0);
    }

    // Standalone J3MessageBubble keeps its own role="listitem"
    const standalone = mount(J3MessageBubble, { props: { text: "Solo", time: "10:00" } });
    expect(standalone.attributes("role")).toBe("listitem");
  });

  it("a2.8: J3MessageList preserves restored scrollTop from useScrollMemory fallback cache when history.state is opaque", async () => {
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 1200 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 240 : 0;
      },
    });
    try {
      // Opaque primitive history.state forces useScrollMemory into its internal fallback WeakMap cache (not history.state).
      window.history.replaceState("opaque-router-state", "");
      const first = mount(J3MessageList, {
        props: { messages: sample, height: 240, scrollKey: "opaque-chat-a28" },
      });
      await nextTick();
      const view1 = first.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      view1.scrollTop = 180;
      view1.dispatchEvent(new Event("scroll"));
      await nextTick();
      first.unmount();

      // Remount with the same scrollKey while history.state is still opaque: scrollTop must stay restored at 180, not clobbered to 1200.
      const second = mount(J3MessageList, {
        props: { messages: sample, height: 240, scrollKey: "opaque-chat-a28" },
      });
      await nextTick();
      await nextTick();
      const view2 = second.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(view2.scrollTop).toBe(180);
      second.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });
});
