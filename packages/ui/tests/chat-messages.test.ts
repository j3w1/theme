import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref, type PropType } from "vue";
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
  J3Popover,
  J3Provider,
  J3Status,
  type J3MessageItem,
  type J3MessageLink,
  type J3MessageQuote,
} from "../src/index";
import {
  buildMessageRowKeys,
  buildRowOffsets,
  computeMessageWindow,
  linkAttrs,
  safeUrl,
  senderColour,
  unreadText,
} from "../src/primitives/messages";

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
    // The link is named by its own text, so the spoken name holds what is on screen (A489).
    expect(a.attributes("aria-label")).toBeUndefined();
    expect(a.element.lastElementChild!.className).toBe("j3-message-bubble-sr");
    expect(a.element.lastElementChild!.textContent).toBe(" (opens in a new tab)");
    const internal = mount(J3MessageBubble, { props: { text: "Read this", link: { ...safeLink, url: "#guide" } } });
    expect(internal.get("a.j3-message-bubble-link-card").attributes("aria-label")).toBeUndefined();
    expect(internal.get("a.j3-message-bubble-link-card").text()).not.toContain("new tab");

    for (const url of ["javascript:alert(1)", "data:text/html,hi", "//evil.example/x", "https://example.com/a\nb"]) {
      const bad = mount(J3MessageBubble, {
        props: { text: "Untrusted", link: { url, title: "Bad link", description: "Should not link" } },
      });
      expect(bad.find("a.j3-message-bubble-link-card").exists(), url).toBe(false);
      const plain = bad.get("div.j3-message-bubble-link-card--plain");
      expect(plain.attributes("role")).toBe("group");
      expect(plain.text()).toContain("Bad link");
      expect(plain.attributes("aria-label")).toMatch(/^Bad link · Should not link/);
      expect(plain.attributes("aria-label")).not.toContain("new tab");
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
    await w.setProps({ unreadCount: 1200 });
    expect(w.get(".j3-message-list-latest-count").text()).toBe("1,200");
    await w.setProps({ unreadCount: 2 });
    await latestBtn.trigger("click");
    expect(w.emitted("latest")?.length).toBeGreaterThanOrEqual(1);

    await w.get(".j3-message-list-older").trigger("click");
    expect(w.emitted("older")).toHaveLength(1);
  });

  it("supports loading skeleton, empty state, selection mode and bubble event forwarding", async () => {
    const loading = mount(J3MessageList, { props: { messages: [], loading: true } });
    expect(loading.find("[data-j3-cmp='J3Skeleton']").exists()).toBe(true);
    expect(loading.find("[data-j3-cmp='J3EmptyState']").exists()).toBe(false);

    const empty = mount(J3MessageList, { props: { messages: [] } });
    expect(empty.get("[data-j3-cmp='J3EmptyState'] .j3-empty-state-title").text()).toBe("No messages");

    // The slot is drawn as it is, without a wrapper around it, and only while there is nothing to show.
    const slots = { empty: '<p id="own-empty">Start the thread below.</p>' };
    const own = mount(J3MessageList, { props: { messages: [] }, slots });
    expect(own.get("#own-empty").element.parentElement).toBe(own.get(".j3-message-list-log").element);
    expect(own.find("[data-j3-cmp='J3EmptyState']").exists()).toBe(false);
    const busy = mount(J3MessageList, { props: { messages: [], loading: true }, slots });
    expect(busy.find("#own-empty").exists()).toBe(false);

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
    // A418: the day label has no band behind it; an earlier label under the one that shows is transparent, so a wider one never peeks out.
    const dayRule = block.match(/\.j3-message-list \.j3-message-list-day\s*\{[^}]*\}/);
    expect(dayRule).not.toBeNull();
    expect(dayRule![0]).toContain("width: 100%;");
    expect(dayRule![0]).not.toContain("background");
    expect(block).toMatch(/\.j3-message-list-day--past\s*\{\s*opacity: 0;\s*\}/);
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

    // Polite live region is mounted ahead of updates (a4.4) and announces only newly appended tail messages (not prepended older messages).
    const initial = makeMessages(250);
    const live = mount(J3MessageList, { props: { messages: initial, height: 360 } });
    await nextTick();
    const sr = live.get(".j3-message-list-log > .j3-message-list-sr");
    expect(sr.attributes("aria-live")).toBe("polite");
    expect(sr.text()).toBe("");
    // Prepend older message -> must not trigger live announcement.
    await live.setProps({ messages: [{ id: "older-0", sender: "Ana", text: "Older history", time: "08:00" }, ...initial] });
    await nextTick();
    expect(sr.text()).toBe("");
    // Append new message at tail -> announces politely.
    await live.setProps({
      messages: [
        { id: "older-0", sender: "Ana", text: "Older history", time: "08:00" },
        ...initial,
        { id: "tail-251", sender: "Lin", text: "Arrived now", time: "10:15" },
      ],
    });
    await nextTick();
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

  it("a4.1: J3MessageList preserves viewport anchor across 200->201 transition and windowed prepends", async () => {
    const makeList = (count: number, prefix = "m"): J3MessageItem[] =>
      Array.from({ length: count }, (_, i) => ({
        id: `${prefix}-${i + 1}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Message ${prefix}-${i + 1}`,
        time: "09:00",
      }));

    const ROW_H = 100;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) {
        return new DOMRect(0, 0, 320, ROW_H);
      }
      if (this.classList?.contains("j3-scroll-area-viewport")) {
        return new DOMRect(0, 0, 320, VIEW_H);
      }
      return new DOMRect(0, 0, 0, 0);
    });

    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        if (!this.classList?.contains("j3-scroll-area-viewport")) return 0;
        const items = this.querySelector(".j3-message-list-items");
        if (!items) return 0;
        let total = 0;
        for (const child of Array.from(items.children)) {
          if (!(child instanceof HTMLElement)) continue;
          if (child.classList.contains("j3-message-list-spacer")) {
            total += parseFloat(child.style.height) || 0;
          } else if (child.classList.contains("j3-message-list-slot")) {
            total += ROW_H;
          }
        }
        return total;
      },
    });

    try {
      // Part A: 200 -> 201 transition while scrolled up to row 80 (m-81) at offset 25.
      const list200 = makeList(200);
      const w = mount(J3MessageList, { props: { messages: list200, height: VIEW_H } });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      view.scrollTop = 80 * ROW_H + 25; // 8025: row index 80 (m-81) at offsetInRow = 25
      view.dispatchEvent(new Event("scroll"));
      await nextTick();

      await w.setProps({ messages: [...list200, { id: "m-201", sender: "Ana", text: "Message m-201", time: "09:05" }] });
      await nextTick();
      await nextTick();

      const textsAfter201 = w.findAll(".j3-message-bubble-text").map(n => n.text());
      expect(textsAfter201.some(t => t.includes("Message m-81"))).toBe(true);
      expect(view.scrollTop).toBe(80 * ROW_H + 25);

      // Part B: Prepending 10 older rows onto an already windowed thread compensates scrollTop so m-81 stays anchored.
      const older = makeList(10, "old");
      const beforePrependTop = view.scrollTop;
      await w.setProps({
        messages: [...older, ...list200, { id: "m-201", sender: "Ana", text: "Message m-201", time: "09:05" }],
      });
      await nextTick();
      await nextTick();

      const textsAfterPrepend = w.findAll(".j3-message-bubble-text").map(n => n.text());
      expect(textsAfterPrepend.some(t => t.includes("Message m-81"))).toBe(true);
      expect(view.scrollTop).toBeGreaterThan(beforePrependTop + 400);
      w.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a4.2: J3MessageList observes individual mounted rows and viewport with ResizeObserver for neutral-total deltas and viewport resize", async () => {
    const observed = new Set<Element>();
    const callbacks = new Set<ResizeObserverCallback>();
    const OrigRO = window.ResizeObserver;
    class MockResizeObserver implements ResizeObserver {
      private cb: ResizeObserverCallback;
      private mine = new Set<Element>();
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.add(cb);
      }
      observe(target: Element) {
        this.mine.add(target);
        observed.add(target);
      }
      unobserve(target: Element) {
        this.mine.delete(target);
        observed.delete(target);
      }
      disconnect() {
        for (const el of this.mine) observed.delete(el);
        this.mine.clear();
        callbacks.delete(this.cb);
      }
    }
    const triggerRO = (targets: Element[]) => {
      const entries = targets.map(
        target =>
          ({
            target,
            contentRect: target.getBoundingClientRect(),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          }) as unknown as ResizeObserverEntry,
      );
      for (const cb of callbacks) cb(entries, {} as ResizeObserver);
    };

    const rowHeights = new Map<string, number>();
    let currentViewH = 200;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) {
        const pos = this.getAttribute("aria-posinset") ?? "";
        const h = rowHeights.get(pos) ?? 100;
        return new DOMRect(0, 0, 320, h);
      }
      if (this.classList?.contains("j3-scroll-area-viewport")) {
        return new DOMRect(0, 0, 320, currentViewH);
      }
      return new DOMRect(0, 0, 0, 0);
    });

    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? currentViewH : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 30000 : 0;
      },
    });
    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      const msgs: J3MessageItem[] = Array.from({ length: 250 }, (_, i) => ({
        id: `r-${i}`,
        sender: "Ana",
        text: `Row ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, { props: { messages: msgs, height: 200 } });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Scroll up to middle of thread so rows around index 100 mount and measure.
      view.scrollTop = 100 * 56;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      const slots = w.findAll(".j3-message-list-slot");
      expect(slots.length).toBeGreaterThan(4);
      // Individual mounted row elements AND viewport must be observed.
      expect(observed.has(view)).toBe(true);
      expect(slots.some(s => observed.has(s.element))).toBe(true);

      // Find a mounted row strictly above the current scroll anchor and a mounted row below it.
      const aboveSlot = slots[0];
      const belowSlot = slots[slots.length - 1];
      const abovePos = aboveSlot.attributes("aria-posinset")!;
      const belowPos = belowSlot.attributes("aria-posinset")!;
      const scrollBefore = view.scrollTop;

      // Change heights by opposite amounts (+40 above, -40 below) -> total content height unchanged!
      rowHeights.set(abovePos, 140);
      rowHeights.set(belowPos, 60);
      triggerRO([aboveSlot.element, belowSlot.element]);
      await nextTick();
      expect(view.scrollTop).toBe(scrollBefore + 40);

      // Part B: Viewport resize updates 1-viewport overscan immediately without any scroll event.
      const countAt200 = w.findAll('[role="listitem"]').length;
      currentViewH = 700;
      await w.setProps({ height: 700 });
      triggerRO([view]);
      await nextTick();
      await nextTick();
      const countAt700 = w.findAll('[role="listitem"]').length;
      expect(countAt700).toBeGreaterThan(countAt200);

      w.unmount();
      expect(observed.size).toBe(0);
    } finally {
      window.ResizeObserver = OrigRO;
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a4.3: J3MessageList restores variable-height windowed thread scroll position via message anchor across remount without clamping loss", async () => {
    const ROW_H = 220; // 250 * 220 = 55,000px >> initial estimate 250 * 56 = 14,000px
    const VIEW_H = 360;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const protoScrollTop = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTop");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const scrollTopStore = new WeakMap<Element, number>();

    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };

    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });
    // Realistic browser scrollTop clamping against live scrollHeight - clientHeight.
    Object.defineProperty(HTMLElement.prototype, "scrollTop", {
      configurable: true,
      get() {
        if (!this.classList?.contains("j3-scroll-area-viewport")) return protoScrollTop?.get?.call(this) ?? 0;
        return scrollTopStore.get(this) ?? 0;
      },
      set(val: number) {
        if (!this.classList?.contains("j3-scroll-area-viewport")) {
          protoScrollTop?.set?.call(this, val);
          return;
        }
        const max = Math.max(0, computeScrollHeight(this) - VIEW_H);
        scrollTopStore.set(this, Math.max(0, Math.min(val, max)));
      },
    });

    try {
      const tallMsgs: J3MessageItem[] = Array.from({ length: 250 }, (_, i) => ({
        id: `tall-${i + 1}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Tall message ${i + 1}`,
        time: "10:00",
      }));

      const first = mount(J3MessageList, {
        props: { messages: tallMsgs, height: VIEW_H, scrollKey: "tall-remount-a43" },
      });
      await nextTick();
      await nextTick();
      const view1 = first.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Walk forward from top in viewport steps so rows 0..150 measure at 220px and posinset 151 is the anchored visible row.
      let pos = 0;
      for (let step = 0; step < 80; step += 1) {
        view1.scrollTop = pos;
        view1.dispatchEvent(new Event("scroll"));
        await nextTick();
        await nextTick();
        await nextTick();
        const firstPos = Number(first.get('[role="listitem"]').attributes("aria-posinset"));
        if (firstPos >= 149 && first.find('[aria-posinset="151"]').exists() && view1.scrollTop > 250 * 56) {
          break;
        }
        pos += 550;
      }
      expect(first.find('[aria-posinset="151"]').exists()).toBe(true);
      // Confirm saved scrollTop exceeds initial remount estimate (250 * 56 = 14,000).
      expect(view1.scrollTop).toBeGreaterThan(250 * 56);
      first.unmount();

      // Remount fresh instance with unmeasured rows (initial estimated height = 14,000px).
      const second = mount(J3MessageList, {
        props: { messages: tallMsgs, height: VIEW_H, scrollKey: "tall-remount-a43" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();

      // Must recover tall-151 (posinset 151), NOT clamp to the estimated tail (~posinset 244-250)!
      expect(second.find('[aria-posinset="151"]').exists()).toBe(true);
      expect(second.find('[aria-posinset="250"]').exists()).toBe(false);
      second.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollTop) Object.defineProperty(HTMLElement.prototype, "scrollTop", protoScrollTop);
      else delete (HTMLElement.prototype as { scrollTop?: number }).scrollTop;
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a4.4: J3MessageList keeps polite live region mounted ahead of updates and announces in-place push and batch appends while ignoring prepends", async () => {
    const messages = ref<J3MessageItem[]>(
      Array.from({ length: 250 }, (_, i) => ({
        id: `live-${i + 1}`,
        sender: "Ana",
        text: `Init ${i + 1}`,
        time: "09:00",
      })),
    );
    const Host = defineComponent({
      setup() {
        return () => h(J3MessageList, { messages: messages.value, height: 360 });
      },
    });
    const w = mount(Host);
    await nextTick();

    // Live region must be mounted ahead of updates with empty text so AT registers it before text changes.
    const srBefore = w.find('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]');
    expect(srBefore.exists()).toBe(true);
    expect(srBefore.text()).toBe("");
    const srNode = srBefore.element;

    // In-place reactive push (single message) must announce without replacing the array reference.
    messages.value.push({ id: "live-251", sender: "Lin", text: "Pushed single", time: "09:10" });
    await nextTick();
    expect(w.get('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]').element).toBe(srNode);
    expect(srBefore.text()).toContain("Lin: Pushed single");

    // In-place reactive push (batch of two messages) must announce BOTH messages.
    messages.value.push(
      { id: "live-252", sender: "Ana", text: "Batch alpha", time: "09:11" },
      { id: "live-253", sender: "Lin", text: "Batch beta", time: "09:12" },
    );
    await nextTick();
    expect(srBefore.text()).toContain("Ana: Batch alpha");
    expect(srBefore.text()).toContain("Lin: Batch beta");

    // In-place unshift (prepend history) must NOT announce prepended messages.
    messages.value.unshift({ id: "old-0", sender: "Ops", text: "Older history", time: "08:00" });
    await nextTick();
    expect(srBefore.text()).not.toContain("Older history");

    // Array reference replacement with batch of two new tail messages must announce BOTH messages.
    messages.value = [
      ...messages.value,
      { id: "live-254", sender: "Ana", text: "Replace one", time: "09:13" },
      { id: "live-255", sender: "Lin", text: "Replace two", time: "09:14" },
    ];
    await nextTick();
    expect(srBefore.text()).toContain("Ana: Replace one");
    expect(srBefore.text()).toContain("Lin: Replace two");
    w.unmount();
  });

  it("a4.5: J3MessageList keeps focused row pinned when scrolling past overscan and recovers focus if the focused message is removed", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const msgs = Array.from({ length: 250 }, (_, i) => ({
      id: `f-${i + 1}`,
      sender: "Ana",
      text: `Focus row ${i + 1}`,
      time: "09:00",
    }));
    const w = mount(J3MessageList, {
      props: { messages: msgs, selection: true, selected: [], height: 360 },
      attachTo: host,
    });
    await nextTick();
    const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

    // Scroll to top so row 0 is rendered, then focus its checkbox button.
    view.scrollTop = 0;
    view.dispatchEvent(new Event("scroll"));
    await nextTick();
    const firstSlot = w.get('[aria-posinset="1"]');
    const firstCheckbox = firstSlot.get("[data-j3-cmp='J3Checkbox'] button").element as HTMLButtonElement;
    firstCheckbox.focus();
    expect(document.activeElement).toBe(firstCheckbox);

    // Scroll far past 1-viewport overscan (row 0 would normally unmount).
    view.scrollTop = 10000;
    view.dispatchEvent(new Event("scroll"));
    await nextTick();
    await nextTick();

    // Focus must NEVER drop to document.body; the focused checkbox stays mounted and focused.
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(firstCheckbox);

    // If the backing message of the focused row is removed, focus moves deterministically inside the list.
    await w.setProps({ messages: msgs.slice(1) });
    await nextTick();
    await nextTick();
    expect(document.activeElement).not.toBe(document.body);
    expect(w.element.contains(document.activeElement)).toBe(true);
    w.unmount();
  });

  it("a4.6: J3MessageList separates internal row identity namespace for explicit ids, id-less indices, and duplicate ids", async () => {
    const warnings: string[] = [];
    const warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
      warnings.push(args.map(String).join(" "));
    });
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) {
        const text = this.querySelector(".j3-message-bubble-text")?.textContent ?? "";
        if (text.includes("Explicit id 1")) return new DOMRect(0, 0, 320, 180);
        if (text.includes("Anonymous index 1")) return new DOMRect(0, 0, 320, 60);
        return new DOMRect(0, 0, 320, 56);
      }
      return new DOMRect(0, 0, 0, 0);
    });

    try {
      const msgs: J3MessageItem[] = [
        { id: 1, sender: "Ana", text: "Explicit id 1", time: "09:00" },
        { sender: "Lin", text: "Anonymous index 1", time: "09:01" },
        { id: "dup", sender: "Ana", text: "Dup A", time: "09:02" },
        { id: "dup", sender: "Lin", text: "Dup B", time: "09:03" },
        ...Array.from({ length: 210 }, (_, i) => ({
          id: `rest-${i}`,
          sender: i % 2 === 0 ? "Ana" : "Lin",
          text: `Rest ${i}`,
          time: "09:05",
        })),
      ];
      const w = mount(J3MessageList, { props: { messages: msgs, selection: true, selected: [], height: 360 } });
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      view.scrollTop = 0;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      // Zero duplicate key warnings from Vue.
      expect(warnings.filter(m => /duplicate key/i.test(m))).toEqual([]);

      // Verify row 0 (180px) and row 1 (60px) did not overwrite each other in the height cache:
      // scroll down past row 1 so topSpacer includes rows 0 and 1 (180 + 60 = 240, not 60 + 60 = 120).
      view.scrollTop = 2000;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      const topSpacer = w.findAll(".j3-message-list-spacer")[0];
      const spacerHeight = parseFloat((topSpacer.element as HTMLElement).style.height);
      const startIndex = Number(w.get('[role="listitem"]').attributes("aria-posinset")) - 1;
      // Expected topSpacer = 180 (row 0) + 60 (row 1) + (startIndex - 2) * 56
      expect(spacerHeight).toBe(180 + 60 + (startIndex - 2) * 56);

      // Public selection contract remains untouched (id: 1 emits 1).
      view.scrollTop = 0;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await w.get('[aria-posinset="1"] [data-j3-cmp="J3Checkbox"] button').trigger("click");
      expect(w.emitted("update:selected")?.[0]).toEqual([[1]]);
      w.unmount();
    } finally {
      warnSpy.mockRestore();
      bcrSpy.mockRestore();
    }
  });

  it("a4.7: J3MessageBubble inside J3MessageList uses a nameable ARIA role while keeping role=listitem only on the list row and standalone bubble", () => {
    const w = mount(J3MessageList, { props: { messages: sample } });
    const bubbles = w.findAll('[data-j3-cmp="J3MessageBubble"]');
    expect(bubbles).toHaveLength(sample.length);
    for (const bubble of bubbles) {
      const role = bubble.attributes("role");
      expect(role === "group" || role === "article").toBe(true);
      expect(bubble.attributes("aria-label")).toBeTruthy();
    }
    // Grouped bubble (index 1, Ana) omits visible sender block but exposes sender via aria-label on a nameable role.
    expect(bubbles[1].find(".j3-message-bubble-sender").exists()).toBe(false);
    expect(bubbles[1].attributes("aria-label")).toContain("Ana");
    expect(w.findAll('[role="list"] [role="listitem"]')).toHaveLength(sample.length);
    for (const item of w.findAll('[role="list"] [role="listitem"]')) {
      expect(item.findAll('[role="listitem"]')).toHaveLength(0);
    }

    // Standalone J3MessageBubble retains role="listitem".
    const solo = mount(J3MessageBubble, { props: { sender: "Ana", text: "Solo", time: "10:00" } });
    expect(solo.attributes("role")).toBe("listitem");
    expect(solo.attributes("aria-label")).toBe("Ana · 10:00");
  });

  it("a4.8: J3MessageBubble preview modal Escape closes only the preview and restores focus inside an open J3Popover", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const bcrSpy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.classList?.contains("j3-popover-panel")) {
        return new DOMRect(0, 0, 240, 180);
      }
      return new DOMRect(300, 200, 80, 24);
    });
    const wSpy = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
    const hSpy = vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
    try {
      const w = mount(J3Popover, {
        props: { label: "Attachments" },
        slots: {
          default: () => h(J3MessageBubble, { image: "/single.png", alt: "Receipt", time: "10:00" }),
        },
        attachTo: host,
      });
      // Open the popover via its trigger button (uncontrolled so Escape closing popover truly unmounts panel).
      await w.get(".j3-popover-trigger button").trigger("click");
      await nextTick();
      await nextTick();
      expect(w.find(".j3-popover-panel").exists()).toBe(true);

      const triggerPhoto = w.get("button.j3-message-bubble-media-cell").element as HTMLButtonElement;
      triggerPhoto.focus();
      await w.get("button.j3-message-bubble-media-cell").trigger("click");
      await nextTick();

      const closeBtn = w.get("button.j3-message-bubble-lightbox-close").element as HTMLButtonElement;
      expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(true);
      expect(document.activeElement).toBe(closeBtn);

      // First Escape closes ONLY the preview modal, keeps J3Popover OPEN, and restores focus to the photo trigger.
      const esc1 = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      closeBtn.dispatchEvent(esc1);
      await nextTick();

      expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(false);
      expect(w.find(".j3-popover-panel").exists()).toBe(true);
      expect(document.activeElement).toBe(triggerPhoto);

      // Second Escape (now that preview modal is closed) closes the containing J3Popover normally.
      const esc2 = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      triggerPhoto.dispatchEvent(esc2);
      await nextTick();
      expect(w.find(".j3-popover-panel").exists()).toBe(false);
      w.unmount();
    } finally {
      bcrSpy.mockRestore();
      wSpy.mockRestore();
      hSpy.mockRestore();
    }
  });

  it("a6.2: J3MessageList preserves scroll anchor (+56 px) and checkbox focus on original id-less message 80 across prepend", async () => {
    const ROW_H = 56;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        if (!this.classList?.contains("j3-scroll-area-viewport")) return 0;
        const items = this.querySelector(".j3-message-list-items");
        if (!items) return 0;
        let total = 0;
        for (const child of Array.from(items.children)) {
          if (!(child instanceof HTMLElement)) continue;
          if (child.classList.contains("j3-message-list-spacer")) {
            total += parseFloat(child.style.height) || 0;
          } else if (child.classList.contains("j3-message-list-slot")) {
            total += ROW_H;
          }
        }
        return total;
      },
    });

    const host = document.createElement("div");
    document.body.appendChild(host);
    try {
      const anonymous: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Anonymous message ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, {
        props: { messages: anonymous, selection: true, selected: [], height: VIEW_H },
        attachTo: host,
      });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Scroll up to message 80 (row 80 starts at 80 * 56 = 4480; offsetInRow = 10 -> 4490).
      view.scrollTop = 4490;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      const row80Before = w.get('[aria-posinset="81"]');
      expect(row80Before.text()).toContain("Anonymous message 80");
      const checkbox80 = row80Before.get('[data-j3-cmp="J3Checkbox"] button').element as HTMLButtonElement;
      checkbox80.focus();
      expect(document.activeElement).toBe(checkbox80);

      // Prepend 1 id-less row.
      await w.setProps({
        messages: [{ sender: "Ops", text: "Prepended older", time: "08:59" }, ...anonymous],
      });
      await nextTick();
      await nextTick();

      // ScrollTop must shift accurately by +56 px (4490 -> 4546) and focus must remain on original message 80's checkbox.
      expect(view.scrollTop).toBe(4546);
      const row80After = w.get('[aria-posinset="82"]');
      expect(row80After.text()).toContain("Anonymous message 80");
      expect(document.activeElement).toBe(checkbox80);
      expect(row80After.element.contains(document.activeElement)).toBe(true);
      w.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a6.3: J3MessageList keeps 0 px anchor shift when moving unread divider from row 77 to row 79 above the viewport", async () => {
    const callbacks = new Set<ResizeObserverCallback>();
    const OrigRO = window.ResizeObserver;
    class MockResizeObserver implements ResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.add(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        callbacks.delete(this.cb);
      }
    }
    const triggerRO = (targets: Element[]) => {
      const entries = targets.map(
        target =>
          ({
            target,
            contentRect: target.getBoundingClientRect(),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          }) as unknown as ResizeObserverEntry,
      );
      for (const cb of callbacks) cb(entries, {} as ResizeObserver);
    };

    // Total extent: 218 slots * 56 + 2 slots (rows 77 & 79) * 57 + 1 day pill * 24 + 1 unread divider * 34 = 12380 px before AND after move.
    const ROW_H = 56;
    const TALL_ROW_H = 57;
    const DAY_H = 24;
    const UNREAD_H = 34;
    const VIEW_H = 360;
    const slotHeightOf = (el: HTMLElement): number => {
      const idx = el.getAttribute("data-j3-row-index");
      return idx === "77" || idx === "79" ? TALL_ROW_H : ROW_H;
    };
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightOf(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightOf(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });
    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      const msgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `u-${i}`,
        day: "Dec 12",
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Message ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, {
        props: { messages: msgs, unread: "u-77", unreadCount: 143, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Measure row 0's day pill first so total extent reaches 12380 px.
      view.scrollTop = 0;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      // Scroll so row 82 is anchored in the viewport while rows 77 and 79 are both mounted above it in overscan.
      const targetTop = 82 * ROW_H + DAY_H + UNREAD_H;
      view.scrollTop = targetTop;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      expect(w.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(w.find('[data-j3-row-index="79"]').exists()).toBe(true);
      expect(measureTotal(view)).toBe(12380);
      const scrollBefore = view.scrollTop;

      // Move unread divider from row 77 to row 79 (both above viewport) and deliver ResizeObserver for new divider.
      await w.setProps({ unread: "u-79", unreadCount: 141 });
      await nextTick();
      const newUnreadEl = w.get('[data-j3-row-unread="79"]').element;
      triggerRO([newUnreadEl]);
      await nextTick();
      await nextTick();

      expect(measureTotal(view)).toBe(12380);
      expect(view.scrollTop).toBe(scrollBefore);
      w.unmount();
    } finally {
      window.ResizeObserver = OrigRO;
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a6.4: J3MessageList restores saved scrollKey anchor across the 200-row threshold in BOTH directions (220->200 and 200->220)", async () => {
    const ROW_H = 56;
    const VIEW_H = 360;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });

    try {
      const all220: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `cross-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Cross message ${i}`,
        time: "10:00",
      }));
      const first200 = all220.slice(0, 200);
      const row79Top = 79 * ROW_H + 14;

      // Direction 1: 220 (windowed) -> 200 (non-windowed)
      const w220 = mount(J3MessageList, {
        props: { messages: all220, height: VIEW_H, scrollKey: "threshold-220-to-200-a64" },
      });
      await nextTick();
      await nextTick();
      const v220 = w220.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      v220.scrollTop = row79Top;
      v220.dispatchEvent(new Event("scroll"));
      await nextTick();
      w220.unmount();

      const w200 = mount(J3MessageList, {
        props: { messages: first200, height: VIEW_H, scrollKey: "threshold-220-to-200-a64" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      const v200 = w200.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(v200.scrollTop).toBe(row79Top);
      w200.unmount();

      // Direction 2: 200 (non-windowed) -> 220 (windowed)
      const w200First = mount(J3MessageList, {
        props: { messages: first200, height: VIEW_H, scrollKey: "threshold-200-to-220-a64" },
      });
      await nextTick();
      await nextTick();
      const v200First = w200First.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      v200First.scrollTop = row79Top;
      v200First.dispatchEvent(new Event("scroll"));
      await nextTick();
      w200First.unmount();

      const w220Second = mount(J3MessageList, {
        props: { messages: all220, height: VIEW_H, scrollKey: "threshold-200-to-220-a64" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      const v220Second = w220Second.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(v220Second.scrollTop).toBe(row79Top);
      expect(w220Second.find('[aria-posinset="80"]').exists()).toBe(true);
      expect(w220Second.find('[aria-posinset="220"]').exists()).toBe(false);
      w220Second.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a6.5: J3MessageList announces BOTH messages when two synchronous push() calls happen in the same tick", async () => {
    const messages = ref<J3MessageItem[]>(
      Array.from({ length: 250 }, (_, i) => ({
        id: `sync-${i + 1}`,
        sender: "Ana",
        text: `Init ${i + 1}`,
        time: "09:00",
      })),
    );
    const Host = defineComponent({
      setup() {
        return () => h(J3MessageList, { messages: messages.value, height: 360 });
      },
    });
    const w = mount(Host);
    await nextTick();

    const sr = w.get('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]');
    expect(sr.text()).toBe("");

    messages.value.push({ id: "sync-251", sender: "Lin", text: "first new", time: "09:10" });
    messages.value.push({ id: "sync-252", sender: "Lin", text: "second new", time: "09:11" });
    await nextTick();

    expect(sr.text()).toContain("Lin: first new");
    expect(sr.text()).toContain("Lin: second new");
    w.unmount();
  });

  it("a6.6: J3MessageList lets fallback J3MessageBubble open its built-in lightbox when no zoom listener is passed, and forwards zoom when one is passed", async () => {
    const photoMsg: J3MessageItem = { id: "p1", sender: "Ana", image: "/parcel.png", alt: "Parcel", time: "10:00" };

    const withoutListener = mount(J3MessageList, { props: { messages: [photoMsg] } });
    await withoutListener.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(withoutListener.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(withoutListener.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/parcel.png");
    withoutListener.unmount();

    const onZoom = vi.fn();
    const withListener = mount(J3MessageList, { props: { messages: [photoMsg], onZoom } });
    await withListener.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(withListener.find(".j3-message-bubble-lightbox").exists()).toBe(false);
    expect(onZoom).toHaveBeenCalledTimes(1);
    expect(onZoom).toHaveBeenCalledWith(photoMsg, "/parcel.png");
    withListener.unmount();
  });

  it("a6.7: J3MessageList groups consecutive id-less messages from the same sender, side, and day under default props", () => {
    const w = mount(J3MessageList, {
      props: {
        messages: [
          { day: "Dec 11", sender: "Ana", text: "One", time: "09:00" },
          { day: "Dec 11", sender: "Ana", text: "Two", time: "09:01" },
          { day: "Dec 11", sender: "Ana", text: "Three", time: "09:02" },
        ],
      },
    });
    const bubbles = w.findAll('[data-j3-cmp="J3MessageBubble"]');
    expect(bubbles).toHaveLength(3);
    expect(bubbles[0].classes()).toContain("j3-message-bubble--first");
    expect(bubbles[1].classes()).toContain("j3-message-bubble--middle");
    expect(bubbles[1].classes()).toContain("j3-message-bubble--grouped");
    expect(bubbles[1].find(".j3-message-bubble-sender").exists()).toBe(false);
    expect(bubbles[2].classes()).toContain("j3-message-bubble--last");
    expect(bubbles[2].classes()).toContain("j3-message-bubble--grouped");
    expect(bubbles[2].find(".j3-message-bubble-sender").exists()).toBe(false);

    const slots = w.findAll(".j3-message-list-slot");
    expect(slots[0].classes()).not.toContain("j3-message-list-slot--grouped");
    expect(slots[1].classes()).toContain("j3-message-list-slot--grouped");
    expect(slots[2].classes()).toContain("j3-message-list-slot--grouped");
  });

  it("a8.1 / a10.1: J3MessageList keeps polite live region pre-mounted and empty at 199 messages, mutating the same DOM node across 199->201 and clearing below threshold", async () => {
    const messages = ref<J3MessageItem[]>(
      Array.from({ length: 199 }, (_, i) => ({
        id: `b-${i + 1}`,
        sender: "Ana",
        text: `Boundary init ${i + 1}`,
        time: "09:00",
      })),
    );
    const Host = defineComponent({
      setup() {
        return () => h(J3MessageList, { messages: messages.value, height: 360 });
      },
    });
    const w = mount(Host);
    await nextTick();
    const srBefore = w.find('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]');
    expect(srBefore.exists()).toBe(true);
    expect(srBefore.text()).toBe("");
    const srNode = srBefore.element;

    messages.value.push({ id: "b-200", sender: "Lin", text: "first boundary", time: "09:10" });
    messages.value.push({ id: "b-201", sender: "Lin", text: "second boundary", time: "09:11" });
    await nextTick();

    const sr = w.get('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]');
    expect(sr.element).toBe(srNode);
    expect(sr.text()).toContain("first boundary");
    expect(sr.text()).toContain("second boundary");

    // Returning below threshold clears the live region and keeps it empty on non-windowed appends (no double-announcement).
    messages.value.splice(198);
    await nextTick();
    expect(w.get('.j3-message-list-log > .j3-message-list-sr[aria-live="polite"]').element).toBe(srNode);
    expect(sr.text()).toBe("");
    messages.value.push({ id: "b-199b", sender: "Lin", text: "still non-windowed", time: "09:12" });
    await nextTick();
    expect(sr.text()).toBe("");
    w.unmount();
  });

  it("a8.2: J3MessageList restores scrollKey anchor on popstate/pageshow for mounted short threads and after async initial messages=[] arrival", async () => {
    const ROW_H = 56;
    const VIEW_H = 240;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });

    try {
      // (a) Mounted short thread with scrollKey restores viewport on popstate and pageshow.
      const shortMsgs: J3MessageItem[] = Array.from({ length: 20 }, (_, i) => ({
        id: `s-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Short ${i}`,
        time: "09:00",
      }));
      const mountedShort = mount(J3MessageList, {
        props: { messages: shortMsgs, height: VIEW_H, scrollKey: "short-nav-a82" },
      });
      await nextTick();
      await nextTick();
      const shortView = mountedShort.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(shortView.scrollTop).toBe(20 * ROW_H);

      window.history.replaceState(
        {
          "j3:msg-anchor:short-nav-a82": {
            rowKey: 'id:string:"s-5"',
            index: 5,
            offsetInRow: 12,
            below: true,
            top: 5 * ROW_H + 12,
          },
        },
        "",
      );
      window.dispatchEvent(new Event("popstate"));
      await nextTick();
      await nextTick();
      expect(shortView.scrollTop).toBe(5 * ROW_H + 12);

      window.history.replaceState(
        {
          "j3:msg-anchor:short-nav-a82": {
            rowKey: 'id:string:"s-11"',
            index: 11,
            offsetInRow: 8,
            below: true,
            top: 11 * ROW_H + 8,
          },
        },
        "",
      );
      window.dispatchEvent(new Event("pageshow"));
      await nextTick();
      await nextTick();
      expect(shortView.scrollTop).toBe(11 * ROW_H + 8);
      mountedShort.unmount();

      // (b) Mounting with messages=[] when a saved anchor exists restores once messages arrive (both <=200 and >200).
      window.history.replaceState(
        {
          "j3:msg-anchor:async-short-a82": {
            rowKey: 'id:string:"as-7"',
            index: 7,
            offsetInRow: 10,
            below: true,
            top: 7 * ROW_H + 10,
          },
          "j3:msg-anchor:async-windowed-a82": {
            rowKey: 'id:string:"aw-80"',
            index: 80,
            offsetInRow: 14,
            below: true,
            top: 80 * ROW_H + 14,
          },
        },
        "",
      );

      const asyncShort = mount(J3MessageList, {
        props: { messages: [], height: VIEW_H, scrollKey: "async-short-a82" },
      });
      await nextTick();
      await nextTick();
      const asyncShortMsgs: J3MessageItem[] = Array.from({ length: 20 }, (_, i) => ({
        id: `as-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Async short ${i}`,
        time: "09:00",
      }));
      await asyncShort.setProps({ messages: asyncShortMsgs });
      await nextTick();
      await nextTick();
      await nextTick();
      const asyncShortView = asyncShort.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(asyncShortView.scrollTop).toBe(7 * ROW_H + 10);
      asyncShort.unmount();

      const asyncWin = mount(J3MessageList, {
        props: { messages: [], height: VIEW_H, scrollKey: "async-windowed-a82" },
      });
      await nextTick();
      await nextTick();
      const asyncWinMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `aw-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Async windowed ${i}`,
        time: "09:00",
      }));
      await asyncWin.setProps({ messages: asyncWinMsgs });
      await nextTick();
      await nextTick();
      await nextTick();
      const asyncWinView = asyncWin.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(asyncWinView.scrollTop).toBe(80 * ROW_H + 14);
      expect(asyncWin.find('[aria-posinset="81"]').exists()).toBe(true);
      expect(asyncWin.find('[aria-posinset="220"]').exists()).toBe(false);
      asyncWin.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a8.3: J3MessageList falls back to saved index when restoring an anonymous anchor from a previous document across reload", async () => {
    const ROW_H = 56;
    const VIEW_H = 360;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });

    try {
      // Simulate another anonymous list allocating 20 keys first after reload so sequence numbers shift.
      const otherList: J3MessageItem[] = Array.from({ length: 20 }, (_, i) => ({
        sender: "Ops",
        text: `Other ${i}`,
        time: "08:00",
      }));
      buildMessageRowKeys(otherList);

      const anonMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Reload anon ${i}`,
        time: "09:00",
      }));
      const row100Seq = buildMessageRowKeys(anonMsgs)[100].split(":").pop()!;

      // Saved anchor from a previous document whose sequence collides with row 100 in the new document, while index is 80.
      window.history.replaceState(
        {
          "j3:msg-anchor:reload-anon-a83": {
            rowKey: `anon:prev-doc:${row100Seq}`,
            index: 80,
            offsetInRow: 10,
            below: true,
            top: 80 * ROW_H + 10,
          },
          "j3:msg-anchor:reload-legacy-anon-a83": {
            rowKey: `anon:${row100Seq}`,
            index: 80,
            offsetInRow: 10,
            below: true,
            top: 80 * ROW_H + 10,
          },
        },
        "",
      );

      const w = mount(J3MessageList, {
        props: { messages: anonMsgs, height: VIEW_H, scrollKey: "reload-anon-a83" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(view.scrollTop).toBe(80 * ROW_H + 10);
      expect(w.get('[aria-posinset="81"]').text()).toContain("Reload anon 80");
      expect(w.find('[aria-posinset="101"]').exists()).toBe(false);
      w.unmount();

      const wLegacy = mount(J3MessageList, {
        props: { messages: anonMsgs, height: VIEW_H, scrollKey: "reload-legacy-anon-a83" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const legacyView = wLegacy.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(legacyView.scrollTop).toBe(80 * ROW_H + 10);
      expect(wLegacy.get('[aria-posinset="81"]').text()).toContain("Reload anon 80");
      wLegacy.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a8.4: J3MessageList keeps 0 px shift when moving a 26 px measured unread divider to a never-mounted row and adjusts offscreen cached grouped spacing", async () => {
    const ROW_H = 56;
    const UNGROUPED_H = 64;
    const GROUPED_H = 58;
    const DAY_H = 24;
    const UNREAD_H = 26;
    const VIEW_H = 360;
    let groupedSpacingMode = false;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-list-slot")) {
        const h = groupedSpacingMode
          ? this.classList.contains("j3-message-list-slot--grouped")
            ? GROUPED_H
            : UNGROUPED_H
          : ROW_H;
        return new DOMRect(0, 0, 320, h);
      }
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += groupedSpacingMode
            ? child.classList.contains("j3-message-list-slot--grouped")
              ? GROUPED_H
              : UNGROUPED_H
            : ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      // Part A: 26 px measured unread divider moves from mounted row 77 to never-mounted row 10 above viewport -> 0 px shift.
      const msgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `m-${i}`,
        day: "Dec 12",
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Message ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, {
        props: { messages: msgs, unread: "m-77", unreadCount: 143, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      view.scrollTop = 82 * ROW_H + DAY_H + UNREAD_H;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(w.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(w.find('[data-j3-row-index="10"]').exists()).toBe(false);
      const scrollBefore = view.scrollTop;
      const totalBefore = measureTotal(view);

      await w.setProps({ unread: "m-10", unreadCount: 210 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(view.scrollTop).toBe(scrollBefore);
      expect(measureTotal(view)).toBe(totalBefore);
      w.unmount();

      // Part B: Offscreen cached same-sender own rows adjust for both 26 px unread divider and 6 px grouped spacing delta (no sender header).
      groupedSpacingMode = true;
      const sameSenderMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `g-${i}`,
        day: "Dec 12",
        sender: "Ana",
        own: true,
        text: `Grouped ${i}`,
        time: "09:00",
      }));
      const wg = mount(J3MessageList, {
        props: { messages: sameSenderMsgs, unread: "g-10", unreadCount: 210, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vg = wg.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Measure rows 10 (ungrouped 64 + unread 26) and 11 (grouped 58) first.
      vg.scrollTop = 12 * GROUPED_H;
      vg.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wg.find('[data-j3-row-unread="10"]').exists()).toBe(true);
      expect(wg.find('[data-j3-row-index="11"]').exists()).toBe(true);

      // Scroll down so rows 10 and 11 are offscreen but remain in the measured cache.
      vg.scrollTop = 82 * GROUPED_H;
      vg.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wg.find('[data-j3-row-index="10"]').exists()).toBe(false);
      expect(wg.find('[data-j3-row-index="11"]').exists()).toBe(false);

      const beforeOffscreenMove = vg.scrollTop;
      await wg.setProps({ unread: "g-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vg.scrollTop).toBe(beforeOffscreenMove);

      // Clearing unread on offscreen cached row 11 removes 26 px divider + 6 px ungrouped gap = -32 px total.
      await wg.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vg.scrollTop).toBe(beforeOffscreenMove - (UNREAD_H + (UNGROUPED_H - GROUPED_H)));
      wg.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a8.5: J3MessageList reacts live when onZoom is toggled dynamically even when Vue skips re-rendering the list", async () => {
    const enabled = ref(false);
    const handler = vi.fn();
    const photoMsg: J3MessageItem = { id: "p-dyn", sender: "Ana", image: "/parcel.png", alt: "Parcel", time: "10:00" };
    const messages = [photoMsg];
    const Host = defineComponent({
      setup() {
        return () => h(J3MessageList, { messages, onZoom: enabled.value ? handler : undefined });
      },
    });
    const w = mount(Host);
    await nextTick();

    await w.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(handler).not.toHaveBeenCalled();
    await w.get(".j3-message-bubble-lightbox-close").trigger("click");
    await nextTick();
    expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    enabled.value = true;
    await nextTick();
    await w.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(false);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(photoMsg, "/parcel.png");

    enabled.value = false;
    await nextTick();
    await w.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(w.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
    w.unmount();
  });

  it("a8.6: J3MessageList keeps height cache and rowOffsets consistent across repeated 0.3 px sub-threshold resize updates", async () => {
    const callbacks = new Set<ResizeObserverCallback>();
    const OrigRO = window.ResizeObserver;
    class MockResizeObserver implements ResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.add(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        callbacks.delete(this.cb);
      }
    }
    const triggerRO = (targets: Element[]) => {
      const entries = targets.map(
        target =>
          ({
            target,
            contentRect: target.getBoundingClientRect(),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          }) as unknown as ResizeObserverEntry,
      );
      for (const cb of callbacks) cb(entries, {} as ResizeObserver);
    };

    const rowHeights = new Map<string, number>();
    const VIEW_H = 200;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) {
        const pos = this.getAttribute("aria-posinset") ?? "";
        return new DOMRect(0, 0, 320, rowHeights.get(pos) ?? 100);
      }
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 30000 : 0;
      },
    });
    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      const msgs: J3MessageItem[] = Array.from({ length: 250 }, (_, i) => ({
        id: `sub-${i}`,
        sender: "Ana",
        text: `Subpixel ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, { props: { messages: msgs, height: VIEW_H } });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      view.scrollTop = 100 * 56;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();

      const aboveSlot = w.findAll(".j3-message-list-slot")[0];
      const abovePos = aboveSlot.attributes("aria-posinset")!;
      const scrollBefore = view.scrollTop;

      // Ten consecutive +0.3 px increments (100.0 -> 103.0): sub-threshold writes must not silently desync cache vs rowOffsets.
      for (let step = 1; step <= 10; step += 1) {
        rowHeights.set(abovePos, Math.round((100 + step * 0.3) * 10) / 10);
        triggerRO([aboveSlot.element]);
        await nextTick();
      }
      expect(view.scrollTop).toBeCloseTo(scrollBefore + 3, 5);
      w.unmount();
    } finally {
      window.ResizeObserver = OrigRO;
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a10.2: J3MessageList preserves pending saved anchor (id and index) across same-turn and multi-tick incremental initial loading, and clears on manual scroll", async () => {
    const ROW_H = 56;
    const VIEW_H = 240;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });

    try {
      const fullIdMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `inc-id-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Incremental ID ${i}`,
        time: "09:00",
      }));
      const fullAnonMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Incremental Anon ${i}`,
        time: "09:00",
      }));

      window.history.replaceState(
        {
          "j3:msg-anchor:inc-id-same-turn": {
            rowKey: 'id:string:"inc-id-80"',
            index: 80,
            offsetInRow: 14,
            below: true,
            top: 80 * ROW_H + 14,
          },
          "j3:msg-anchor:inc-id-two-ticks": {
            rowKey: 'id:string:"inc-id-80"',
            index: 80,
            offsetInRow: 14,
            below: true,
            top: 80 * ROW_H + 14,
          },
          "j3:msg-anchor:inc-idx-same-turn": {
            rowKey: "anon:prev-doc:999",
            index: 80,
            offsetInRow: 10,
            below: true,
            top: 80 * ROW_H + 10,
          },
          "j3:msg-anchor:inc-idx-two-ticks": {
            rowKey: "anon:prev-doc:999",
            index: 80,
            offsetInRow: 10,
            below: true,
            top: 80 * ROW_H + 10,
          },
          "j3:msg-anchor:inc-manual-cancel": {
            rowKey: 'id:string:"inc-id-80"',
            index: 80,
            offsetInRow: 14,
            below: true,
            top: 80 * ROW_H + 14,
          },
        },
        "",
      );

      // 1) Explicit id: push 1 row then remaining rows in the SAME turn.
      const idSameMsgs = ref<J3MessageItem[]>([]);
      const IdSameHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: idSameMsgs.value, height: VIEW_H, scrollKey: "inc-id-same-turn" });
        },
      });
      const wIdSame = mount(IdSameHost);
      await nextTick();
      await nextTick();
      idSameMsgs.value.push(fullIdMsgs[0]);
      idSameMsgs.value.push(...fullIdMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vIdSame = wIdSame.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vIdSame.scrollTop).toBe(80 * ROW_H + 14);
      expect(wIdSame.get('[aria-posinset="81"]').text()).toContain("Incremental ID 80");
      wIdSame.unmount();

      // 2) Explicit id: push 1 row on tick 1, then remaining rows on tick 2 (saved anchor must not be overwritten with row 0).
      const idTickMsgs = ref<J3MessageItem[]>([]);
      const IdTickHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: idTickMsgs.value, height: VIEW_H, scrollKey: "inc-id-two-ticks" });
        },
      });
      const wIdTick = mount(IdTickHost);
      await nextTick();
      await nextTick();
      idTickMsgs.value.push(fullIdMsgs[0]);
      await nextTick();
      await nextTick();
      await nextTick();
      expect((window.history.state as Record<string, { index?: number }>)["j3:msg-anchor:inc-id-two-ticks"]?.index).toBe(80);
      idTickMsgs.value.push(...fullIdMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vIdTick = wIdTick.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vIdTick.scrollTop).toBe(80 * ROW_H + 14);
      expect(wIdTick.get('[aria-posinset="81"]').text()).toContain("Incremental ID 80");
      wIdTick.unmount();

      // 3) Numeric index fallback (cross-reload anon key): push 1 row then remaining rows in SAME turn.
      const idxSameMsgs = ref<J3MessageItem[]>([]);
      const IdxSameHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: idxSameMsgs.value, height: VIEW_H, scrollKey: "inc-idx-same-turn" });
        },
      });
      const wIdxSame = mount(IdxSameHost);
      await nextTick();
      await nextTick();
      idxSameMsgs.value.push(fullAnonMsgs[0]);
      idxSameMsgs.value.push(...fullAnonMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vIdxSame = wIdxSame.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vIdxSame.scrollTop).toBe(80 * ROW_H + 10);
      expect(wIdxSame.get('[aria-posinset="81"]').text()).toContain("Incremental Anon 80");
      wIdxSame.unmount();

      // 4) Numeric index fallback: push 1 row on tick 1, remaining rows on tick 2.
      const idxTickMsgs = ref<J3MessageItem[]>([]);
      const IdxTickHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: idxTickMsgs.value, height: VIEW_H, scrollKey: "inc-idx-two-ticks" });
        },
      });
      const wIdxTick = mount(IdxTickHost);
      await nextTick();
      await nextTick();
      idxTickMsgs.value.push(fullAnonMsgs[0]);
      await nextTick();
      await nextTick();
      await nextTick();
      idxTickMsgs.value.push(...fullAnonMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vIdxTick = wIdxTick.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vIdxTick.scrollTop).toBe(80 * ROW_H + 10);
      expect(wIdxTick.get('[aria-posinset="81"]').text()).toContain("Incremental Anon 80");
      wIdxTick.unmount();

      // 5) Manual user scroll during partial loading clears pendingSavedAnchor so later chunks stay where user scrolled.
      const manualMsgs = ref<J3MessageItem[]>([]);
      const ManualHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: manualMsgs.value, height: VIEW_H, scrollKey: "inc-manual-cancel" });
        },
      });
      const wManual = mount(ManualHost);
      await nextTick();
      await nextTick();
      manualMsgs.value.push(...fullIdMsgs.slice(0, 50));
      await nextTick();
      await nextTick();
      await nextTick();
      const vManual = wManual.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vManual.scrollTop = 5 * ROW_H + 6;
      vManual.dispatchEvent(new Event("scroll"));
      await nextTick();
      manualMsgs.value.push(...fullIdMsgs.slice(50));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vManual.scrollTop).toBe(5 * ROW_H + 6);
      wManual.unmount();
    } finally {
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a10.3: J3MessageList accounts for grouping margin AND incoming sender-header height (default 18 px and wrapped 36 px) on never-mounted and offscreen cached rows", async () => {
    const GROUPED_H = 58;
    const GROUP_GAP = 6;
    const DEFAULT_SENDER_H = 18;
    const WRAPPED_SENDER_H = 36;
    const DAY_H = 24;
    const UNREAD_H = 26;
    const VIEW_H = 360;
    let mockSenderH = 0;
    let currentSenderDelta = DEFAULT_SENDER_H;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      const grouped = el.classList.contains("j3-message-list-slot--grouped");
      if (grouped) return GROUPED_H;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      return GROUPED_H + GROUP_GAP + (hasSender ? currentSenderDelta : 0);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) return new DOMRect(0, 0, 200, mockSenderH);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      const incomingSameSender: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `inc-${i}`,
        day: "Dec 12",
        sender: "Ana",
        text: `Incoming grouped ${i}`,
        time: "09:00",
      }));

      // Part 1: Moving unread from mounted incoming row 77 (above viewport) to NEVER-MOUNTED incoming row 40 (above viewport) -> 0 px drift.
      mockSenderH = DEFAULT_SENDER_H;
      currentSenderDelta = DEFAULT_SENDER_H;
      const wNever = mount(J3MessageList, {
        props: { messages: incomingSameSender, unread: "inc-77", unreadCount: 143, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vNever = wNever.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      // Anchor viewport around row 80 so row 77 is mounted above the viewport in overscan while row 40 was never mounted.
      vNever.scrollTop = 3260;
      vNever.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wNever.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(wNever.find('[data-j3-row-index="80"]').exists()).toBe(true);
      expect(wNever.find('[data-j3-row-index="40"]').exists()).toBe(false);
      const scrollBeforeNever = vNever.scrollTop;
      const totalBeforeNever = measureTotal(vNever);

      await wNever.setProps({ unread: "inc-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vNever.scrollTop).toBe(scrollBeforeNever);
      expect(measureTotal(vNever)).toBe(totalBeforeNever);
      wNever.unmount();

      // Part 1b: Same-sender own messages (no sender header) moving unread from mounted row 77 to never-mounted row 40 -> 0 px drift.
      const ownSameSender: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `own-${i}`,
        day: "Dec 12",
        sender: "You",
        own: true,
        text: `Own grouped ${i}`,
        time: "09:00",
      }));
      const wOwnNever = mount(J3MessageList, {
        props: { messages: ownSameSender, unread: "own-77", unreadCount: 143, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vOwnNever = wOwnNever.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vOwnNever.scrollTop = 3260;
      vOwnNever.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wOwnNever.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(wOwnNever.find('[data-j3-row-index="80"]').exists()).toBe(true);
      expect(wOwnNever.find('[data-j3-row-index="40"]').exists()).toBe(false);
      const scrollOwnBefore = vOwnNever.scrollTop;
      const totalOwnBefore = measureTotal(vOwnNever);

      await wOwnNever.setProps({ unread: "own-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vOwnNever.scrollTop).toBe(scrollOwnBefore);
      expect(measureTotal(vOwnNever)).toBe(totalOwnBefore);
      wOwnNever.unmount();

      // Part 2: Offscreen cached incoming rows toggle grouped -> accounts for BOTH 6 px margin AND 18 px default sender header.
      mockSenderH = 0; // unmeasured sender element falls back to 18 px default
      currentSenderDelta = DEFAULT_SENDER_H;
      const wDef = mount(J3MessageList, {
        props: { messages: incomingSameSender, unread: "inc-10", unreadCount: 210, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vDef = wDef.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vDef.scrollTop = 12 * 32;
      vDef.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wDef.find('[data-j3-row-unread="10"]').exists()).toBe(true);
      expect(wDef.find('[data-j3-row-index="11"]').exists()).toBe(true);

      vDef.scrollTop = 4200;
      vDef.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wDef.find('[data-j3-row-index="10"]').exists()).toBe(false);
      expect(wDef.find('[data-j3-row-index="11"]').exists()).toBe(false);

      const beforeDefMove = vDef.scrollTop;
      await wDef.setProps({ unread: "inc-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vDef.scrollTop).toBe(beforeDefMove);

      await wDef.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vDef.scrollTop).toBe(beforeDefMove - (UNREAD_H + GROUP_GAP + DEFAULT_SENDER_H));
      wDef.unmount();

      // Part 3: Wrapped 36 px measured .j3-message-bubble-sender refines both offscreen cached AND never-mounted incoming estimates.
      mockSenderH = WRAPPED_SENDER_H;
      currentSenderDelta = WRAPPED_SENDER_H;
      const wWrap = mount(J3MessageList, {
        props: { messages: incomingSameSender, unread: "inc-20", unreadCount: 200, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vWrap = wWrap.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vWrap.scrollTop = 22 * 32;
      vWrap.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wWrap.find('[data-j3-row-unread="20"]').exists()).toBe(true);
      expect(wWrap.find('[data-j3-row-index="21"]').exists()).toBe(true);
      expect(wWrap.find('[data-j3-row-index="40"]').exists()).toBe(false);

      vWrap.scrollTop = 4400;
      vWrap.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wWrap.find('[data-j3-row-index="20"]').exists()).toBe(false);
      expect(wWrap.find('[data-j3-row-index="21"]').exists()).toBe(false);
      expect(wWrap.find('[data-j3-row-index="40"]').exists()).toBe(false);

      // Move unread from offscreen cached row 20 (measured 36 px header) to NEVER-MOUNTED incoming row 40 above viewport -> 0 px shift!
      const beforeWrapMove = vWrap.scrollTop;
      await wWrap.setProps({ unread: "inc-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vWrap.scrollTop).toBe(beforeWrapMove);

      // Move unread to offscreen cached row 21, then clear unread -> removes UNREAD_H + 6 px margin + 36 px wrapped sender header.
      await wWrap.setProps({ unread: "inc-21", unreadCount: 199 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vWrap.scrollTop).toBe(beforeWrapMove);

      await wWrap.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vWrap.scrollTop).toBe(beforeWrapMove - (UNREAD_H + GROUP_GAP + WRAPPED_SENDER_H));
      wWrap.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a10.4: J3MessageBubble and J3MessageList open the built-in viewer on repeated clicks once an onZoomOnce listener is consumed", async () => {
    // 1) Standalone J3MessageBubble with @zoom.once (onZoomOnce).
    const bubbleOnce = vi.fn();
    const wBubble = mount(J3MessageBubble, {
      props: { image: "/parcel.png", alt: "Parcel", time: "10:00", onZoomOnce: bubbleOnce },
    });
    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(bubbleOnce).toHaveBeenCalledTimes(1);
    expect(bubbleOnce).toHaveBeenCalledWith("/parcel.png");
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    // Second click: spent onZoomOnce must not suppress built-in viewer or invoke callback again.
    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(bubbleOnce).toHaveBeenCalledTimes(1);
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wBubble.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/parcel.png");
    await wBubble.get(".j3-message-bubble-lightbox-close").trigger("click");
    await nextTick();
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(false);
    wBubble.unmount();

    // 2) J3MessageList with @zoom.once (onZoomOnce).
    const listOnce = vi.fn();
    const photo1: J3MessageItem = { id: "p1", sender: "Ana", image: "/p1.png", alt: "Photo 1", time: "10:00" };
    const photo2: J3MessageItem = { id: "p2", sender: "Lin", image: "/p2.png", alt: "Photo 2", time: "10:01" };
    const wList = mount(J3MessageList, {
      props: { messages: [photo1, photo2], onZoomOnce: listOnce },
    });
    const cells = wList.findAll("button.j3-message-bubble-media-cell");
    expect(cells).toHaveLength(2);

    // First click: consumes list @zoom.once and suppresses built-in viewer.
    await cells[0].trigger("click");
    await nextTick();
    expect(listOnce).toHaveBeenCalledTimes(1);
    expect(listOnce).toHaveBeenCalledWith(photo1, "/p1.png");
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    // Second click on same bubble: built-in viewer opens, spent callback is not called again.
    await cells[0].trigger("click");
    await nextTick();
    expect(listOnce).toHaveBeenCalledTimes(1);
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wList.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/p1.png");
    await wList.get(".j3-message-bubble-lightbox-close").trigger("click");
    await nextTick();
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    // Click on second bubble: list @zoom.once is already spent, so built-in viewer opens immediately.
    await cells[1].trigger("click");
    await nextTick();
    expect(listOnce).toHaveBeenCalledTimes(1);
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wList.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/p2.png");
    wList.unmount();
  });

  it("a10.5: J3MessageList refreshes individual cached part heights even when opposing part deltas stay within 0.5 px", async () => {
    const callbacks = new Set<ResizeObserverCallback>();
    const OrigRO = window.ResizeObserver;
    class MockResizeObserver implements ResizeObserver {
      private cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.add(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        callbacks.delete(this.cb);
      }
    }
    const triggerRO = (targets: Element[]) => {
      const entries = targets.map(
        target =>
          ({
            target,
            contentRect: target.getBoundingClientRect(),
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          }) as unknown as ResizeObserverEntry,
      );
      for (const cb of callbacks) cb(entries, {} as ResizeObserver);
    };

    const VIEW_H = 240;
    let row10UnreadH = 26;
    let row10SlotH = 74;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, row10UnreadH);
      if (this.classList?.contains("j3-message-list-slot")) {
        const idx = this.getAttribute("data-j3-row-index");
        return new DOMRect(0, 0, 320, idx === "10" ? row10SlotH : 56);
      }
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? 20000 : 0;
      },
    });
    window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      const msgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `opp-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Opposing ${i}`,
        time: "09:00",
      }));
      const w = mount(J3MessageList, { props: { messages: msgs, unread: "opp-10", unreadCount: 210, height: VIEW_H } });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Mount row 10 so cache records { total: 100, slot: 74, unread: 26 }.
      view.scrollTop = 10 * 56;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      const unreadEl = w.get('[data-j3-row-unread="10"]').element;
      const slotEl = w.get('[data-j3-row-index="10"]').element;

      // Change unread (+4 px -> 30) and slot (-3.8 px -> 70.2) in opposite directions so total delta is +0.2 px (< 0.5 px).
      row10UnreadH = 30;
      row10SlotH = 70.2;
      triggerRO([unreadEl, slotEl]);
      await nextTick();
      await nextTick();

      // Scroll down so row 10 is offscreen (cached).
      view.scrollTop = 90 * 56;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(w.find('[data-j3-row-index="10"]').exists()).toBe(false);

      // Removing the unread divider offscreen must retain fresh slot height 70.2 (delta = 70.2 - 100 = -29.8), NOT stale 74 (-26).
      const scrollBefore = view.scrollTop;
      await w.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(view.scrollTop).toBeCloseTo(scrollBefore - 29.8, 5);
      w.unmount();
    } finally {
      window.ResizeObserver = OrigRO;
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a12.1 / a12.5: replacing onZoomOnce on an already-clicked J3MessageBubble or J3MessageList opens the built-in viewer while keeping zoom events observable", async () => {
    // 1) Standalone J3MessageBubble: built-in viewer path still emits zoom without an external listener.
    const noListener = mount(J3MessageBubble, { props: { image: "/solo.png", alt: "Solo", time: "10:00" } });
    await noListener.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(noListener.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(noListener.emitted("zoom")).toEqual([["/solo.png"]]);
    noListener.unmount();

    // 2) Standalone J3MessageBubble: replacing onZoomOnce after first click does NOT re-arm suppression.
    const bubbleOnce1 = vi.fn();
    const bubbleOnce2 = vi.fn();
    const bubbleHandler = ref(bubbleOnce1);
    const BubbleHost = defineComponent({
      setup() {
        return () =>
          h(J3MessageBubble, {
            image: "/parcel.png",
            alt: "Parcel",
            time: "10:00",
            onZoomOnce: bubbleHandler.value,
          });
      },
    });
    const wBubble = mount(BubbleHost);
    const bubbleComp = wBubble.findComponent(J3MessageBubble);
    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(bubbleOnce1).toHaveBeenCalledTimes(1);
    expect(bubbleOnce1).toHaveBeenCalledWith("/parcel.png");
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    // Replace onZoomOnce prop with a brand-new function reference on the same instance.
    bubbleHandler.value = bubbleOnce2;
    await nextTick();
    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(bubbleOnce1).toHaveBeenCalledTimes(1);
    expect(bubbleOnce2).not.toHaveBeenCalled();
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wBubble.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/parcel.png");
    expect(bubbleComp.emitted("zoom")).toEqual([["/parcel.png"], ["/parcel.png"]]);
    wBubble.unmount();

    // 3) J3MessageList: replacing onZoomOnce after first click does NOT re-arm suppression, and built-in viewer opens.
    const listOnce1 = vi.fn();
    const listOnce2 = vi.fn();
    const listHandler = ref(listOnce1);
    const photo1: J3MessageItem = { id: "p1", sender: "Ana", image: "/p1.png", alt: "Photo 1", time: "10:00" };
    const photo2: J3MessageItem = { id: "p2", sender: "Lin", image: "/p2.png", alt: "Photo 2", time: "10:01" };
    const ListHost = defineComponent({
      setup() {
        return () =>
          h(J3MessageList, {
            messages: [photo1, photo2],
            onZoomOnce: listHandler.value,
          });
      },
    });
    const wList = mount(ListHost);
    const listComp = wList.findComponent(J3MessageList);
    const cells = wList.findAll("button.j3-message-bubble-media-cell");
    expect(cells).toHaveLength(2);

    await cells[0].trigger("click");
    await nextTick();
    expect(listOnce1).toHaveBeenCalledTimes(1);
    expect(listOnce1).toHaveBeenCalledWith(photo1, "/p1.png");
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    // Replace onZoomOnce prop with a new function reference on the same J3MessageList instance.
    listHandler.value = listOnce2;
    await nextTick();
    await cells[1].trigger("click");
    await nextTick();
    expect(listOnce1).toHaveBeenCalledTimes(1);
    expect(listOnce2).not.toHaveBeenCalled();
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wList.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/p2.png");
    expect(listComp.emitted("zoom")).toEqual([
      [photo1, "/p1.png"],
      [photo2, "/p2.png"],
    ]);
    wList.unmount();
  });

  it("a14.3: empty-array onZoomOnce: [] consumes Vue's .once slot on click 1 so replacing with a callable handler on click 2 still opens the built-in viewer on J3MessageBubble and J3MessageList", async () => {
    // 1) Standalone J3MessageBubble: onZoomOnce: [] -> click 1 opens viewer -> replace with fn -> click 2 still opens viewer.
    const bubbleFn = vi.fn();
    const bubbleOnceProp = ref<unknown>([]);
    const BubbleEmptyOnceHost = defineComponent({
      setup() {
        return () =>
          h(J3MessageBubble, {
            image: "/empty-once.png",
            alt: "Empty once",
            time: "10:00",
            onZoomOnce: bubbleOnceProp.value as never,
          });
      },
    });
    const wBubble = mount(BubbleEmptyOnceHost);
    const bubbleComp = wBubble.findComponent(J3MessageBubble);

    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wBubble.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/empty-once.png");
    expect(bubbleComp.emitted("zoom")).toEqual([["/empty-once.png"]]);

    // Close preview, replace onZoomOnce: [] with callable fn, click again.
    await wBubble.get("button.j3-message-bubble-lightbox-close").trigger("click");
    await nextTick();
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    bubbleOnceProp.value = bubbleFn;
    await nextTick();
    await wBubble.get("button.j3-message-bubble-media-cell").trigger("click");
    await nextTick();
    expect(bubbleFn).not.toHaveBeenCalled();
    expect(wBubble.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wBubble.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/empty-once.png");
    expect(bubbleComp.emitted("zoom")).toEqual([["/empty-once.png"], ["/empty-once.png"]]);
    wBubble.unmount();

    // 2) J3MessageList: onZoomOnce: [] -> click 1 opens viewer -> replace with fn -> click 2 still opens viewer.
    const listFn = vi.fn();
    const listOnceProp = ref<unknown>([]);
    const p1: J3MessageItem = { id: "eo-1", sender: "Ana", image: "/eo-1.png", alt: "EO 1", time: "10:00" };
    const p2: J3MessageItem = { id: "eo-2", sender: "Lin", image: "/eo-2.png", alt: "EO 2", time: "10:01" };
    const ListEmptyOnceHost = defineComponent({
      setup() {
        return () =>
          h(J3MessageList, {
            messages: [p1, p2],
            onZoomOnce: listOnceProp.value as never,
          });
      },
    });
    const wList = mount(ListEmptyOnceHost);
    const listComp = wList.findComponent(J3MessageList);
    const cells = wList.findAll("button.j3-message-bubble-media-cell");
    expect(cells).toHaveLength(2);

    await cells[0].trigger("click");
    await nextTick();
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wList.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/eo-1.png");
    expect(listComp.emitted("zoom")).toEqual([[p1, "/eo-1.png"]]);

    await wList.get("button.j3-message-bubble-lightbox-close").trigger("click");
    await nextTick();
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(false);

    listOnceProp.value = listFn;
    await nextTick();
    await cells[1].trigger("click");
    await nextTick();
    expect(listFn).not.toHaveBeenCalled();
    expect(wList.find(".j3-message-bubble-lightbox").exists()).toBe(true);
    expect(wList.get(".j3-message-bubble-lightbox-img").attributes("src")).toBe("/eo-2.png");
    expect(listComp.emitted("zoom")).toEqual([
      [p1, "/eo-1.png"],
      [p2, "/eo-2.png"],
    ]);
    wList.unmount();
  });

  it("a12.2: J3MessageList invalidates pendingSavedAnchor when scrollKey is removed or changed to a key held by another mounted list", async () => {
    const ROW_H = 56;
    const VIEW_H = 240;
    // Only list scroll anchors are under test and row heights are mocked, so skip about 800 full bubble trees (#531).
    const global = {
      stubs: { J3MessageBubble: defineComponent({ inheritAttrs: false, props: ["text"], setup: (p) => () => h("div", p.text as string) }) },
    };
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    try {
      const fullMsgs: J3MessageItem[] = Array.from({ length: 101 }, (_, i) => ({
        id: `rel-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Released key message ${i}`,
        time: "09:00",
      }));

      window.history.replaceState(
        {
          "j3:msg-anchor:chat-a-remove": {
            rowKey: 'id:string:"rel-40"',
            index: 40,
            offsetInRow: 12,
            below: true,
            top: 40 * ROW_H + 12,
          },
          "j3:msg-anchor:chat-a-held": {
            rowKey: 'id:string:"rel-40"',
            index: 40,
            offsetInRow: 12,
            below: true,
            top: 40 * ROW_H + 12,
          },
          "j3:msg-anchor:chat-a-same-remove": {
            rowKey: 'id:string:"rel-40"',
            index: 40,
            offsetInRow: 12,
            below: true,
            top: 40 * ROW_H + 12,
          },
          "j3:msg-anchor:chat-a-same-switch": {
            rowKey: 'id:string:"rel-40"',
            index: 40,
            offsetInRow: 12,
            below: true,
            top: 40 * ROW_H + 12,
          },
          "j3:msg-anchor:chat-b-saved": {
            rowKey: 'id:string:"b-24"',
            index: 24,
            offsetInRow: 12,
            below: true,
            top: 24 * ROW_H + 12, // 1356 px
          },
          "j3:msg-anchor:chat-a-same-held": {
            rowKey: 'id:string:"rel-40"',
            index: 40,
            offsetInRow: 12,
            below: true,
            top: 40 * ROW_H + 12,
          },
        },
        "",
      );

      // Case 1: Start empty on scrollKey="chat-a-remove", push 1 row, remove scrollKey (undefined), push 100 rows.
      const removeMsgs = ref<J3MessageItem[]>([]);
      const removeKey = ref<string | undefined>("chat-a-remove");
      const RemoveHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: removeMsgs.value, height: VIEW_H, scrollKey: removeKey.value });
        },
      });
      const wRemove = mount(RemoveHost, { global });
      await nextTick();
      await nextTick();

      removeMsgs.value.push(fullMsgs[0]);
      await nextTick();
      await nextTick();

      removeKey.value = undefined;
      await nextTick();
      await nextTick();

      removeMsgs.value.push(...fullMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vRemove = wRemove.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vRemove.scrollTop).not.toBe(40 * ROW_H + 12);
      expect(vRemove.scrollTop).toBe(101 * ROW_H);
      wRemove.unmount();

      // Case 2: Start empty on scrollKey="chat-a-held", push 1 row, switch scrollKey to "chat-b-held" owned by another mounted list, push 100 rows.
      const holder = mount(J3MessageList, {
        global,
        props: { messages: fullMsgs.slice(0, 5), height: VIEW_H, scrollKey: "chat-b-held" },
      });
      await nextTick();
      await nextTick();

      const heldMsgs = ref<J3MessageItem[]>([]);
      const heldKey = ref<string | undefined>("chat-a-held");
      const HeldHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: heldMsgs.value, height: VIEW_H, scrollKey: heldKey.value });
        },
      });
      const wHeld = mount(HeldHost, { global });
      await nextTick();
      await nextTick();

      heldMsgs.value.push(fullMsgs[0]);
      await nextTick();
      await nextTick();

      heldKey.value = "chat-b-held";
      await nextTick();
      await nextTick();

      heldMsgs.value.push(...fullMsgs.slice(1));
      await nextTick();
      await nextTick();
      await nextTick();
      const vHeld = wHeld.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vHeld.scrollTop).not.toBe(40 * ROW_H + 12);
      expect(vHeld.scrollTop).toBe(101 * ROW_H);
      wHeld.unmount();

      // Case 3 (a14.1): Same-render messages replacement + scrollKey removal scrolls cleanly to latest (never 0 px or old anchor).
      const sameRemoveMsgs = ref<J3MessageItem[]>([]);
      const sameRemoveKey = ref<string | undefined>("chat-a-same-remove");
      const SameRemoveHost = defineComponent({
        setup() {
          return () =>
            h(J3MessageList, { messages: sameRemoveMsgs.value, height: VIEW_H, scrollKey: sameRemoveKey.value });
        },
      });
      const wSameRemove = mount(SameRemoveHost, { global });
      await nextTick();
      await nextTick();

      sameRemoveMsgs.value = [fullMsgs[0]];
      await nextTick();
      await nextTick();

      // Update BOTH messages and scrollKey in the SAME render.
      sameRemoveMsgs.value = [...fullMsgs];
      sameRemoveKey.value = undefined;
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSameRemove = wSameRemove.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSameRemove.scrollTop).not.toBe(0);
      expect(vSameRemove.scrollTop).not.toBe(40 * ROW_H + 12);
      expect(vSameRemove.scrollTop).toBe(101 * ROW_H);
      wSameRemove.unmount();

      // Case 4 (a14.1): Same-render messages replacement + scrollKey switch to another saved key restores 1356 px without overwriting it.
      const chatBMsgs: J3MessageItem[] = Array.from({ length: 101 }, (_, i) => ({
        id: `b-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Chat B message ${i}`,
        time: "09:30",
      }));
      const sameSwitchMsgs = ref<J3MessageItem[]>([]);
      const sameSwitchKey = ref<string | undefined>("chat-a-same-switch");
      const SameSwitchHost = defineComponent({
        setup() {
          return () =>
            h(J3MessageList, { messages: sameSwitchMsgs.value, height: VIEW_H, scrollKey: sameSwitchKey.value });
        },
      });
      const wSameSwitch = mount(SameSwitchHost, { global });
      await nextTick();
      await nextTick();

      sameSwitchMsgs.value = [fullMsgs[0]];
      await nextTick();
      await nextTick();

      // Update BOTH messages and scrollKey in the SAME render.
      sameSwitchMsgs.value = chatBMsgs;
      sameSwitchKey.value = "chat-b-saved";
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSameSwitch = wSameSwitch.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSameSwitch.scrollTop).toBe(24 * ROW_H + 12); // 1356 px
      expect((window.history.state as Record<string, { top?: number; rowKey?: string }>)["j3:msg-anchor:chat-b-saved"]).toMatchObject({
        rowKey: 'id:string:"b-24"',
        top: 24 * ROW_H + 12,
      });
      wSameSwitch.unmount();

      // a16.3: remount on "chat-b-saved" to verify effective persisted anchor readback through the public restore path
      // even if history.state write throttling delayed the direct history.state write.
      const wSameSwitchReadback = mount(J3MessageList, {
        global,
        props: { messages: chatBMsgs, height: VIEW_H, scrollKey: "chat-b-saved" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSameSwitchReadback = wSameSwitchReadback.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSameSwitchReadback.scrollTop).toBe(24 * ROW_H + 12); // 1356 px
      wSameSwitchReadback.unmount();

      // Case 4b (a14.1): Same-render switch from a settled at-bottom thread (!below) to saved key "chat-b-saved"
      // with messages replaced in the same render must NOT queue an unguarded scrollToEnd that overwrites 1356 px.
      const settledMsgs = ref<J3MessageItem[]>(fullMsgs.slice(0, 10));
      const settledKey = ref<string | undefined>("chat-a-settled");
      const SettledSwitchHost = defineComponent({
        setup() {
          return () =>
            h(J3MessageList, { messages: settledMsgs.value, height: VIEW_H, scrollKey: settledKey.value });
        },
      });
      const wSettledSwitch = mount(SettledSwitchHost, { global });
      await nextTick();
      await nextTick();
      await nextTick();
      settledMsgs.value = chatBMsgs;
      settledKey.value = "chat-b-saved";
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSettledSwitch = wSettledSwitch.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSettledSwitch.scrollTop).toBe(24 * ROW_H + 12); // 1356 px
      expect((window.history.state as Record<string, { top?: number; rowKey?: string }>)["j3:msg-anchor:chat-b-saved"]).toMatchObject({
        rowKey: 'id:string:"b-24"',
        top: 24 * ROW_H + 12,
      });
      wSettledSwitch.unmount();

      // a16.3: remount on "chat-b-saved" to verify effective persisted anchor readback after settled-switch.
      const wSettledSwitchReadback = mount(J3MessageList, {
        global,
        props: { messages: chatBMsgs, height: VIEW_H, scrollKey: "chat-b-saved" },
      });
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSettledSwitchReadback = wSettledSwitchReadback.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSettledSwitchReadback.scrollTop).toBe(24 * ROW_H + 12); // 1356 px
      wSettledSwitchReadback.unmount();

      // Case 5 (a14.1): Same-render messages replacement + scrollKey switch to a key held by another mounted list scrolls cleanly to latest.
      const sameHeldMsgs = ref<J3MessageItem[]>([]);
      const sameHeldKey = ref<string | undefined>("chat-a-same-held");
      const SameHeldHost = defineComponent({
        setup() {
          return () =>
            h(J3MessageList, { messages: sameHeldMsgs.value, height: VIEW_H, scrollKey: sameHeldKey.value });
        },
      });
      const wSameHeld = mount(SameHeldHost, { global });
      await nextTick();
      await nextTick();

      sameHeldMsgs.value = [fullMsgs[0]];
      await nextTick();
      await nextTick();

      sameHeldMsgs.value = [...fullMsgs];
      sameHeldKey.value = "chat-b-held";
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      const vSameHeld = wSameHeld.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      expect(vSameHeld.scrollTop).not.toBe(0);
      expect(vSameHeld.scrollTop).not.toBe(40 * ROW_H + 12);
      expect(vSameHeld.scrollTop).toBe(101 * ROW_H);
      wSameHeld.unmount();
      holder.unmount();
    } finally {
      warnSpy.mockRestore();
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a12.3: J3MessageList custom headerless #message slot injects zero fictitious 18 px sender-header shift when toggling grouped offscreen", async () => {
    const GROUPED_H = 58;
    const GROUP_GAP = 6;
    const UNGROUPED_H = GROUPED_H + GROUP_GAP; // 64 px (slot margin-top 8px vs 2px, NO sender header)
    const DAY_H = 24;
    const UNREAD_H = 26;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number =>
      el.classList.contains("j3-message-list-slot--grouped") ? GROUPED_H : UNGROUPED_H;
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      const incomingSameSender: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `cus-${i}`,
        day: "Dec 12",
        sender: "Ana",
        text: `Custom row ${i}`,
        time: "09:00",
      }));
      const customSlots = {
        message: ({ message }: { message: J3MessageItem }) => h("div", { class: "custom-fixed-row" }, message.text),
      };

      // Part 1: Moving unread from mounted row 77 to NEVER-MOUNTED row 40 -> 0 px shift (no fictitious 18 px header).
      const wNever = mount(J3MessageList, {
        props: { messages: incomingSameSender, unread: "cus-77", unreadCount: 143, height: VIEW_H },
        slots: customSlots,
      });
      await nextTick();
      await nextTick();
      const vNever = wNever.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vNever.scrollTop = 3260;
      vNever.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wNever.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(wNever.find('[data-j3-row-index="40"]').exists()).toBe(false);
      const beforeNever = vNever.scrollTop;

      await wNever.setProps({ unread: "cus-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vNever.scrollTop).toBe(beforeNever);
      wNever.unmount();

      // Part 2: Offscreen cached rows 10 and 11 toggle grouped -> 0 px shift on move, and clearing removes ONLY UNREAD_H + 6 px (NOT + 18 px!).
      const wOff = mount(J3MessageList, {
        props: { messages: incomingSameSender, unread: "cus-10", unreadCount: 210, height: VIEW_H },
        slots: customSlots,
      });
      await nextTick();
      await nextTick();
      const vOff = wOff.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vOff.scrollTop = 12 * 32;
      vOff.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wOff.find('[data-j3-row-unread="10"]').exists()).toBe(true);
      expect(wOff.find('[data-j3-row-index="11"]').exists()).toBe(true);

      vOff.scrollTop = 4200;
      vOff.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wOff.find('[data-j3-row-index="10"]').exists()).toBe(false);
      expect(wOff.find('[data-j3-row-index="11"]').exists()).toBe(false);

      const beforeMove = vOff.scrollTop;
      await wOff.setProps({ unread: "cus-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vOff.scrollTop).toBe(beforeMove);

      await wOff.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vOff.scrollTop).toBe(beforeMove - (UNREAD_H + GROUP_GAP));
      wOff.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a14.2: mixed #message slot classifies J3MessageBubble rows per row without extrapolating sender headers onto headerless custom rows", async () => {
    const GROUPED_H = 58;
    const GROUP_GAP = 6;
    const SENDER_H = 18;
    const DAY_H = 24;
    const UNREAD_H = 34;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      const grouped = el.classList.contains("j3-message-list-slot--grouped");
      if (grouped) return GROUPED_H;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      return GROUPED_H + GROUP_GAP + (hasSender ? SENDER_H : 0);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) return new DOMRect(0, 0, 200, SENDER_H);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      const mixedMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `mix-${i}`,
        day: "Dec 12",
        sender: "Ana",
        text: `Mixed row ${i}`,
        time: "09:00",
      }));
      // Even rows render built-in J3MessageBubble; odd rows render a headerless custom element.
      const mixedSlots = {
        message: ({ message, position }: { message: J3MessageItem; position: "single" | "first" | "middle" | "last" }) => {
          const idx = Number(String(message.id).split("-")[1]);
          if (idx % 2 === 0) {
            return h(J3MessageBubble, {
              sender: message.sender,
              text: message.text,
              time: message.time,
              position,
            });
          }
          return h("div", { class: "custom-headerless-row" }, message.text);
        },
      };

      // Part 1: Cached grouped J3MessageBubble row (row 10, even) in a mixed #message slot gains full 58 px (34 + 6 + 18)
      // when ungrouped offscreen, even when NO other custom row has ever measured a sender header!
      const wBubbleRow = mount(J3MessageList, {
        props: { messages: mixedMsgs, height: VIEW_H },
        slots: mixedSlots,
      });
      await nextTick();
      await nextTick();
      const vBubbleRow = wBubbleRow.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Scroll to row 10 while grouped (avoid mounting row 0 so zero sender headers have been measured).
      vBubbleRow.scrollTop = 10 * 58 + 300;
      vBubbleRow.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wBubbleRow.find('[data-j3-row-index="0"]').exists()).toBe(false);
      expect(wBubbleRow.find('[data-j3-row-index="10"]').exists()).toBe(true);
      expect(wBubbleRow.find('[data-j3-row-index="10"] .j3-message-bubble-sender').exists()).toBe(false);
      expect(wBubbleRow.find('[data-j3-row-index="11"]').exists()).toBe(true);

      // Scroll far below so rows 10 and 11 are offscreen (cached).
      vBubbleRow.scrollTop = 5000;
      vBubbleRow.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wBubbleRow.find('[data-j3-row-index="10"]').exists()).toBe(false);
      expect(wBubbleRow.find('[data-j3-row-index="11"]').exists()).toBe(false);

      // Adding unread onto offscreen cached J3MessageBubble row 10 adds 34 + 6 + 18 = 58 px.
      const beforeBubbleUnread = vBubbleRow.scrollTop;
      await wBubbleRow.setProps({ unread: "mix-10", unreadCount: 210 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vBubbleRow.scrollTop).toBe(beforeBubbleUnread + UNREAD_H + GROUP_GAP + SENDER_H);

      // Moving unread from cached J3MessageBubble row 10 to cached headerless custom row 11 subtracts the 18 px sender header.
      await wBubbleRow.setProps({ unread: "mix-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vBubbleRow.scrollTop).toBe(beforeBubbleUnread + UNREAD_H + GROUP_GAP);
      wBubbleRow.unmount();

      // Part 2: Measuring a J3MessageBubble header (row 0 / row 76) in a mixed #message slot does NOT inject 18 px
      // onto never-mounted headerless custom rows when moving unread between two headerless rows (77 -> 41).
      const wHeaderless = mount(J3MessageList, {
        props: { messages: mixedMsgs, unread: "mix-77", unreadCount: 143, height: VIEW_H },
        slots: mixedSlots,
      });
      await nextTick();
      await nextTick();
      const vHeaderless = wHeaderless.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // First visit row 0 (ungrouped J3MessageBubble) so a built-in sender header IS measured.
      vHeaderless.scrollTop = 0;
      vHeaderless.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wHeaderless.find('[data-j3-row-index="0"] .j3-message-bubble-sender').exists()).toBe(true);

      // Scroll to row 77 (mounted headerless custom row) while row 41 (headerless custom row) was NEVER mounted.
      vHeaderless.scrollTop = 3260;
      vHeaderless.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wHeaderless.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(wHeaderless.find('[data-j3-row-index="41"]').exists()).toBe(false);

      const beforeHeaderlessMove = vHeaderless.scrollTop;
      await wHeaderless.setProps({ unread: "mix-41", unreadCount: 179 });
      await nextTick();
      await nextTick();
      await nextTick();
      // Zero fictitious 18 px shift when moving unread from mounted headerless row 77 to never-mounted headerless row 41!
      expect(vHeaderless.scrollTop).toBe(beforeHeaderlessMove);
      wHeaderless.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a12.4: J3MessageList includes the 4 px media-card grid gap alongside measured sender-header height when toggling grouped offscreen on built-in media bubbles", async () => {
    const GROUPED_MEDIA_H = 180;
    const GROUP_GAP = 6;
    const SENDER_H = 21; // 18 px line-height + 3 px media sender top padding
    const MEDIA_CARD_GAP = 4; // j3messagebubble.css:57-76 gap: var(--v5-size-space-4)
    const DAY_H = 24;
    const UNREAD_H = 26;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      const grouped = el.classList.contains("j3-message-list-slot--grouped");
      if (grouped) return GROUPED_MEDIA_H;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      return GROUPED_MEDIA_H + GROUP_GAP + (hasSender ? SENDER_H + MEDIA_CARD_GAP : 0);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) return new DOMRect(0, 0, 200, SENDER_H);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      const mediaMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `med-${i}`,
        day: "Dec 12",
        sender: "Ana",
        image: `/photo-${i}.png`,
        alt: `Photo ${i}`,
        time: "09:00",
      }));

      // Part 1: Moving unread from mounted media row 77 to never-mounted media row 40 -> 0 px shift (includes 4 px card gap).
      const wNever = mount(J3MessageList, {
        props: { messages: mediaMsgs, unread: "med-77", unreadCount: 143, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vNever = wNever.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vNever.scrollTop = 5730;
      vNever.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wNever.find('[data-j3-row-unread="77"]').exists()).toBe(true);
      expect(wNever.find('[data-j3-row-index="40"]').exists()).toBe(false);
      const beforeNever = vNever.scrollTop;

      await wNever.setProps({ unread: "med-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vNever.scrollTop).toBe(beforeNever);
      wNever.unmount();

      // Part 2: Offscreen cached media rows 10 and 11 toggle grouped -> includes 4 px card gap on move and clear.
      const wOff = mount(J3MessageList, {
        props: { messages: mediaMsgs, unread: "med-10", unreadCount: 210, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vOff = wOff.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vOff.scrollTop = 1900;
      vOff.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wOff.find('[data-j3-row-unread="10"]').exists()).toBe(true);
      expect(wOff.find('[data-j3-row-index="11"]').exists()).toBe(true);

      vOff.scrollTop = 7000;
      vOff.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wOff.find('[data-j3-row-index="10"]').exists()).toBe(false);
      expect(wOff.find('[data-j3-row-index="11"]').exists()).toBe(false);

      const beforeMove = vOff.scrollTop;
      await wOff.setProps({ unread: "med-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vOff.scrollTop).toBe(beforeMove);

      await wOff.setProps({ unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vOff.scrollTop).toBe(beforeMove - (UNREAD_H + GROUP_GAP + SENDER_H + MEDIA_CARD_GAP));
      wOff.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a14.4: mixed plain-text and media-only thread includes 3 px media-only sender top padding alongside 4 px card gap (full 65 px correction)", async () => {
    const GROUPED_TEXT_H = 58;
    const GROUPED_MEDIA_H = 180;
    const GROUP_GAP = 6;
    const PLAIN_SENDER_H = 18;
    const MEDIA_ONLY_SENDER_H = 21; // 18 px line-height + 3 px padding-top (.j3-message-bubble-card--media > .j3-message-bubble-sender)
    const MEDIA_CARD_GAP = 4; // j3messagebubble.css:57-76
    const DAY_H = 24;
    const UNREAD_H = 34;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      const isMedia = Boolean(el.querySelector(".j3-message-bubble-card--media"));
      const base = isMedia ? GROUPED_MEDIA_H : GROUPED_TEXT_H;
      if (el.classList.contains("j3-message-list-slot--grouped")) return base;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      if (!hasSender) return base + GROUP_GAP;
      return base + GROUP_GAP + (isMedia ? MEDIA_ONLY_SENDER_H + MEDIA_CARD_GAP : PLAIN_SENDER_H);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) {
        const isMedia = Boolean(this.parentElement?.classList.contains("j3-message-bubble-card--media"));
        return new DOMRect(0, 0, 200, isMedia ? MEDIA_ONLY_SENDER_H : PLAIN_SENDER_H);
      }
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      // Row 0 is plain text (ungrouped, measures 18 px plain sender header); row 11 is media-only (mounted grouped).
      const mixedMediaMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) =>
        i === 11 || i === 40
          ? { id: `tm-${i}`, day: "Dec 12", sender: "Ana", image: `/tm-${i}.png`, alt: `Media ${i}`, time: "09:00" }
          : { id: `tm-${i}`, day: "Dec 12", sender: "Ana", text: `Plain text ${i}`, time: "09:00" },
      );

      const w = mount(J3MessageList, {
        props: { messages: mixedMediaMsgs, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const view = w.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Mount row 0 (measures 18 px plain-text sender header) and row 11 (grouped media-only bubble, no sender header mounted).
      view.scrollTop = 0;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(w.find('[data-j3-row-index="0"] .j3-message-bubble-sender').exists()).toBe(true);
      expect(w.find('[data-j3-row-index="11"] .j3-message-bubble-card--media').exists()).toBe(true);
      expect(w.find('[data-j3-row-index="11"] .j3-message-bubble-sender').exists()).toBe(false);

      // Scroll down so both row 11 (cached grouped media-only) and row 40 (never-mounted media-only) are offscreen above viewport.
      view.scrollTop = 5000;
      view.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(w.find('[data-j3-row-index="11"]').exists()).toBe(false);
      expect(w.find('[data-j3-row-index="40"]').exists()).toBe(false);

      // Adding unread onto offscreen cached media-only row 11 applies full 65 px correction (34 + 6 + 18 + 3 + 4).
      const before = view.scrollTop;
      await w.setProps({ unread: "tm-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(view.scrollTop).toBe(before + UNREAD_H + GROUP_GAP + MEDIA_ONLY_SENDER_H + MEDIA_CARD_GAP); // +65 px

      // Moving unread from cached media-only row 11 to never-mounted media-only row 40 keeps 0 px net shift.
      await w.setProps({ unread: "tm-40", unreadCount: 180 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(view.scrollTop).toBe(before + UNREAD_H + GROUP_GAP + MEDIA_ONLY_SENDER_H + MEDIA_CARD_GAP);
      w.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a16.1: same-render messages replacement with identical length and reused IDs jumps to latest when scrollKey is removed or unavailable, without disrupting scroll when messages are not replaced", async () => {
    const ROW_H = 56;
    const VIEW_H = 240;
    const prevState = window.history.state;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, ROW_H);
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const computeScrollHeight = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += ROW_H;
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? computeScrollHeight(this) : 0;
      },
    });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    try {
      const threadA: J3MessageItem[] = Array.from({ length: 40 }, (_, i) => ({
        id: `shared-${i}`,
        sender: i % 2 === 0 ? "Ana" : "Lin",
        text: `Thread A message ${i}`,
        time: "09:00",
      }));
      const threadB: J3MessageItem[] = Array.from({ length: 40 }, (_, i) => ({
        id: `shared-${i}`,
        sender: i % 2 === 0 ? "Bo" : "Kai",
        text: `Thread B message ${i}`,
        time: "10:00",
      }));
      const SETTLED_TOP = 10 * ROW_H + 12;

      // Case 1: Settled above latest + no pending anchor -> same-render messages replacement (same length & reused IDs) + scrollKey removed (undefined) -> jumps to latest.
      const removeMsgs = ref<J3MessageItem[]>(threadA);
      const removeKey = ref<string | undefined>("a16-chat-remove");
      const RemoveHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: removeMsgs.value, height: VIEW_H, scrollKey: removeKey.value });
        },
      });
      const wRemove = mount(RemoveHost);
      await nextTick();
      await nextTick();
      await nextTick();

      const vRemove = wRemove.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vRemove.scrollTop = SETTLED_TOP;
      vRemove.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      expect(wRemove.find(".j3-message-list-latest").exists()).toBe(true);

      removeMsgs.value = threadB;
      removeKey.value = undefined;
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vRemove.scrollTop).toBe(40 * ROW_H);
      expect(wRemove.find(".j3-message-list-latest").exists()).toBe(false);
      wRemove.unmount();

      // Case 2: Settled above latest + no pending anchor -> same-render messages replacement (same length & reused IDs) + scrollKey switched to a key held by another mounted list -> jumps to latest.
      const holder = mount(J3MessageList, {
        props: { messages: threadA.slice(0, 5), height: VIEW_H, scrollKey: "a16-chat-held" },
      });
      await nextTick();
      await nextTick();

      const heldMsgs = ref<J3MessageItem[]>(threadA);
      const heldKey = ref<string | undefined>("a16-chat-switch-held");
      const HeldHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: heldMsgs.value, height: VIEW_H, scrollKey: heldKey.value });
        },
      });
      const wHeld = mount(HeldHost);
      await nextTick();
      await nextTick();
      await nextTick();

      const vHeld = wHeld.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vHeld.scrollTop = SETTLED_TOP;
      vHeld.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      expect(wHeld.find(".j3-message-list-latest").exists()).toBe(true);

      heldMsgs.value = threadB;
      heldKey.value = "a16-chat-held";
      await nextTick();
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vHeld.scrollTop).toBe(40 * ROW_H);
      expect(wHeld.find(".j3-message-list-latest").exists()).toBe(false);
      wHeld.unmount();
      holder.unmount();

      // Case 3: Removing scrollKey WITHOUT replacing messages (same reference or shallow copy of the same items) preserves the settled scroll position.
      const keepMsgs = ref<J3MessageItem[]>(threadA);
      const keepKey = ref<string | undefined>("a16-chat-keep");
      const KeepHost = defineComponent({
        setup() {
          return () => h(J3MessageList, { messages: keepMsgs.value, height: VIEW_H, scrollKey: keepKey.value });
        },
      });
      const wKeep = mount(KeepHost);
      await nextTick();
      await nextTick();
      await nextTick();

      const vKeep = wKeep.get(".j3-scroll-area-viewport").element as HTMLDivElement;
      vKeep.scrollTop = SETTLED_TOP;
      vKeep.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      expect(wKeep.find(".j3-message-list-latest").exists()).toBe(true);

      keepKey.value = undefined;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vKeep.scrollTop).toBe(SETTLED_TOP);
      expect(wKeep.find(".j3-message-list-latest").exists()).toBe(true);

      // Re-attach a key, scroll up, and remove it while passing a shallow-copied array wrapper of the exact same items.
      keepKey.value = "a16-chat-keep-copy";
      await nextTick();
      await nextTick();
      await nextTick();
      vKeep.scrollTop = SETTLED_TOP;
      vKeep.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();

      keepMsgs.value = [...threadA];
      keepKey.value = undefined;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vKeep.scrollTop).toBe(SETTLED_TOP);
      expect(wKeep.find(".j3-message-list-latest").exists()).toBe(true);
      wKeep.unmount();
    } finally {
      warnSpy.mockRestore();
      window.history.replaceState(prevState, "");
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a16.2: invalidates stale cached senderHeader when a mounted grouped row changes bubble/card presentation", async () => {
    const GROUPED_TEXT_H = 58;
    const GROUPED_MEDIA_H = 180;
    const GROUP_GAP = 6;
    const PLAIN_SENDER_H = 18;
    const MEDIA_ONLY_SENDER_H = 21; // 18 px line-height + 3 px media sender top padding
    const MEDIA_CARD_GAP = 4;
    const DAY_H = 24;
    const UNREAD_H = 34;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      const isMedia = Boolean(el.querySelector(".j3-message-bubble-card--media"));
      const base = isMedia ? GROUPED_MEDIA_H : GROUPED_TEXT_H;
      if (el.classList.contains("j3-message-list-slot--grouped")) return base;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      if (!hasSender) return base + GROUP_GAP;
      return base + GROUP_GAP + (isMedia ? MEDIA_ONLY_SENDER_H + MEDIA_CARD_GAP : PLAIN_SENDER_H);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) {
        const isMedia = Boolean(this.parentElement?.classList.contains("j3-message-bubble-card--media"));
        return new DOMRect(0, 0, 200, isMedia ? MEDIA_ONLY_SENDER_H : PLAIN_SENDER_H);
      }
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      // Part 1: Row 11 starts mounted ungrouped as plain text (caches 18 px senderHeader), then while mounted
      // becomes grouped AND media-only. Later offscreen ungrouping must use the 25 px media-only fallback (65 px total), not stale 18 px (58 px).
      const baseMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `tr-${i}`,
        day: "Dec 12",
        sender: "Ana",
        text: `Plain text ${i}`,
        time: "09:00",
      }));
      const mediaMsgs = baseMsgs.map((m, i) =>
        i === 11
          ? { id: "tr-11", day: "Dec 12", sender: "Ana", image: "/tr-11.png", alt: "Media 11", time: "09:00" }
          : m,
      );

      const wMedia = mount(J3MessageList, {
        props: { messages: baseMsgs, unread: "tr-11", unreadCount: 209, height: VIEW_H },
      });
      await nextTick();
      await nextTick();
      const vMedia = wMedia.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      // Mount row 11 while ungrouped plain-text so it records senderHeader = 18 px.
      vMedia.scrollTop = 10 * GROUPED_TEXT_H;
      vMedia.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMedia.find('[data-j3-row-index="11"] .j3-message-bubble-sender').exists()).toBe(true);
      expect(wMedia.find('[data-j3-row-index="11"] .j3-message-bubble-card--media').exists()).toBe(false);

      // While row 11 is still mounted, make it grouped AND media-only.
      await wMedia.setProps({ messages: mediaMsgs, unread: undefined, unreadCount: 0 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMedia.find('[data-j3-row-index="11"] .j3-message-bubble-card--media').exists()).toBe(true);
      expect(wMedia.find('[data-j3-row-index="11"] .j3-message-bubble-sender').exists()).toBe(false);

      // Scroll far below so row 11 is offscreen above viewport.
      vMedia.scrollTop = 5000;
      vMedia.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMedia.find('[data-j3-row-index="11"]').exists()).toBe(false);

      // Ungroup row 11 offscreen: must apply full 65 px (34 + 6 + 21 + 4), not stale 58 px (34 + 6 + 18).
      const beforeMedia = vMedia.scrollTop;
      await wMedia.setProps({ unread: "tr-11", unreadCount: 209 });
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vMedia.scrollTop).toBe(beforeMedia + UNREAD_H + GROUP_GAP + MEDIA_ONLY_SENDER_H + MEDIA_CARD_GAP);
      wMedia.unmount();

      // Part 2: Mixed #message slot — row 11 starts mounted ungrouped as a headerless custom element (caches 0 px),
      // then while mounted becomes grouped AND a built-in J3MessageBubble. Later offscreen ungrouping must apply 18 px header (58 px total), not stale 0 px (40 px).
      const useBubbleFor11 = ref(false);
      const mixedUnread = ref<string | undefined>("tr-11");
      const mixedUnreadCount = ref(209);
      const MixedHost = defineComponent({
        setup() {
          return () =>
            h(
              J3MessageList,
              {
                messages: baseMsgs,
                unread: mixedUnread.value,
                unreadCount: mixedUnreadCount.value,
                height: VIEW_H,
              },
              {
                message: ({ message, position }: { message: J3MessageItem; position: "single" | "first" | "middle" | "last" }) => {
                  if (message.id === "tr-11" && useBubbleFor11.value) {
                    return h(J3MessageBubble, {
                      sender: message.sender,
                      text: message.text,
                      time: message.time,
                      position,
                    });
                  }
                  return h("div", { class: "custom-headerless-row" }, message.text);
                },
              },
            );
        },
      });
      const wMixed = mount(MixedHost);
      await nextTick();
      await nextTick();
      const vMixed = wMixed.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      vMixed.scrollTop = 10 * GROUPED_TEXT_H;
      vMixed.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMixed.find('[data-j3-row-index="11"] .custom-headerless-row').exists()).toBe(true);
      expect(wMixed.find('[data-j3-row-index="11"] [data-j3-cmp="J3MessageBubble"]').exists()).toBe(false);

      // While row 11 is still mounted, switch it to grouped AND built-in J3MessageBubble.
      useBubbleFor11.value = true;
      mixedUnread.value = undefined;
      mixedUnreadCount.value = 0;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMixed.find('[data-j3-row-index="11"] [data-j3-cmp="J3MessageBubble"]').exists()).toBe(true);
      expect(wMixed.find('[data-j3-row-index="11"] .j3-message-bubble-sender').exists()).toBe(false);

      // Scroll far below so row 11 is offscreen.
      vMixed.scrollTop = 5000;
      vMixed.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wMixed.find('[data-j3-row-index="11"]').exists()).toBe(false);

      // Ungroup row 11 offscreen: must apply full 58 px (34 + 6 + 18), not stale 40 px (34 + 6 + 0).
      const beforeMixed = vMixed.scrollTop;
      mixedUnread.value = "tr-11";
      mixedUnreadCount.value = 209;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vMixed.scrollTop).toBe(beforeMixed + UNREAD_H + GROUP_GAP + PLAIN_SENDER_H);
      wMixed.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });

  it("a18.3: refreshes cached senderHeader when a mounted grouped #message row swaps to an equal-size J3MessageBubble without changing messages, unread, or box height", async () => {
    const GROUPED_TEXT_H = 58;
    const GROUP_GAP = 6;
    const PLAIN_SENDER_H = 18;
    const DAY_H = 24;
    const UNREAD_H = 34;
    const VIEW_H = 360;
    const protoScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const protoClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    const slotHeightFor = (el: HTMLElement): number => {
      if (el.classList.contains("j3-message-list-slot--grouped")) return GROUPED_TEXT_H;
      const hasSender = Boolean(el.querySelector(".j3-message-bubble-sender"));
      return GROUPED_TEXT_H + GROUP_GAP + (hasSender ? PLAIN_SENDER_H : 0);
    };
    const bcrSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("j3-message-list-day--unread")) return new DOMRect(0, 0, 320, UNREAD_H);
      if (this.classList?.contains("j3-message-list-day")) return new DOMRect(0, 0, 320, DAY_H);
      if (this.classList?.contains("j3-message-bubble-sender")) return new DOMRect(0, 0, 200, PLAIN_SENDER_H);
      if (this.classList?.contains("j3-message-list-slot")) return new DOMRect(0, 0, 320, slotHeightFor(this));
      if (this.classList?.contains("j3-scroll-area-viewport")) return new DOMRect(0, 0, 320, VIEW_H);
      return new DOMRect(0, 0, 0, 0);
    });
    const measureTotal = (el: Element): number => {
      const items = el.querySelector(".j3-message-list-items");
      if (!items) return 0;
      let total = 0;
      for (const child of Array.from(items.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.classList.contains("j3-message-list-spacer")) {
          total += parseFloat(child.style.height) || 0;
        } else if (child.classList.contains("j3-message-list-day--unread")) {
          total += UNREAD_H;
        } else if (child.classList.contains("j3-message-list-day")) {
          total += DAY_H;
        } else if (child.classList.contains("j3-message-list-slot")) {
          total += slotHeightFor(child);
        }
      }
      return total;
    };
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? VIEW_H : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        return this.classList?.contains("j3-scroll-area-viewport") ? measureTotal(this) : 0;
      },
    });

    try {
      const baseMsgs: J3MessageItem[] = Array.from({ length: 220 }, (_, i) => ({
        id: `eq-${i}`,
        day: "Dec 12",
        sender: "Ana",
        text: `Plain text ${i}`,
        time: "09:00",
      }));

      // Part 1: Direct #message slot swap — row 11 starts mounted & grouped as a headerless custom element,
      // swaps to an equal-size J3MessageBubble without changing messages, unread, or box height, then scrolls offscreen.
      const useBubbleFor11 = ref(false);
      const unreadId = ref<string | undefined>(undefined);
      const unreadCount = ref(0);
      const DirectSlotHost = defineComponent({
        setup() {
          return () =>
            h(
              J3MessageList,
              {
                messages: baseMsgs,
                unread: unreadId.value,
                unreadCount: unreadCount.value,
                height: VIEW_H,
              },
              {
                message: ({ message, position }: { message: J3MessageItem; position: "single" | "first" | "middle" | "last" }) => {
                  if (message.id === "eq-11" && useBubbleFor11.value) {
                    return h(J3MessageBubble, {
                      sender: message.sender,
                      text: message.text,
                      time: message.time,
                      position,
                    });
                  }
                  return h("div", { class: "custom-headerless-row" }, message.text);
                },
              },
            );
        },
      });
      const wDirect = mount(DirectSlotHost);
      await nextTick();
      await nextTick();
      const vDirect = wDirect.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      vDirect.scrollTop = 10 * GROUPED_TEXT_H;
      vDirect.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      const directSlotBefore = wDirect.get('[data-j3-row-index="11"]').element as HTMLElement;
      expect(directSlotBefore.classList.contains("j3-message-list-slot--grouped")).toBe(true);
      expect(wDirect.find('[data-j3-row-index="11"] .custom-headerless-row').exists()).toBe(true);
      expect(wDirect.find('[data-j3-row-index="11"] [data-j3-cmp="J3MessageBubble"]').exists()).toBe(false);
      const directHeightBefore = directSlotBefore.getBoundingClientRect().height;

      // Swap row 11 to an equal-size J3MessageBubble with messages, unread, and box height unchanged.
      useBubbleFor11.value = true;
      await nextTick();
      await nextTick();
      await nextTick();
      const directSlotAfter = wDirect.get('[data-j3-row-index="11"]').element as HTMLElement;
      expect(directSlotAfter.classList.contains("j3-message-list-slot--grouped")).toBe(true);
      expect(wDirect.find('[data-j3-row-index="11"] [data-j3-cmp="J3MessageBubble"]').exists()).toBe(true);
      expect(wDirect.find('[data-j3-row-index="11"] .j3-message-bubble-sender').exists()).toBe(false);
      expect(directSlotAfter.getBoundingClientRect().height).toBe(directHeightBefore);

      // Scroll far below so row 11 leaves the rendered window.
      vDirect.scrollTop = 5000;
      vDirect.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wDirect.find('[data-j3-row-index="11"]').exists()).toBe(false);

      // Ungroup row 11 offscreen: scroll anchor adjustment must include the 18 px sender header (58 px total, not 40 px).
      const beforeDirect = vDirect.scrollTop;
      unreadId.value = "eq-11";
      unreadCount.value = 209;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vDirect.scrollTop).toBe(beforeDirect + UNREAD_H + GROUP_GAP + PLAIN_SENDER_H);
      wDirect.unmount();

      // Part 2: Child component inside #message slot swaps internally without re-rendering J3MessageList.
      const useChildBubbleFor11 = ref(false);
      const childUnreadId = ref<string | undefined>(undefined);
      const childUnreadCount = ref(0);
      const SlotChild = defineComponent({
        props: {
          message: { type: Object as PropType<J3MessageItem>, required: true },
          position: { type: String as PropType<"single" | "first" | "middle" | "last">, required: true },
        },
        setup(props) {
          return () => {
            if (props.message.id === "eq-11" && useChildBubbleFor11.value) {
              return h(J3MessageBubble, {
                sender: props.message.sender,
                text: props.message.text,
                time: props.message.time,
                position: props.position,
              });
            }
            return h("div", { class: "custom-headerless-row" }, props.message.text);
          };
        },
      });
      const ChildSlotHost = defineComponent({
        setup() {
          return () =>
            h(
              J3MessageList,
              {
                messages: baseMsgs,
                unread: childUnreadId.value,
                unreadCount: childUnreadCount.value,
                height: VIEW_H,
              },
              {
                message: ({ message, position }: { message: J3MessageItem; position: "single" | "first" | "middle" | "last" }) =>
                  h(SlotChild, { message, position }),
              },
            );
        },
      });
      const wChild = mount(ChildSlotHost);
      await nextTick();
      await nextTick();
      const vChild = wChild.get(".j3-scroll-area-viewport").element as HTMLDivElement;

      vChild.scrollTop = 10 * GROUPED_TEXT_H;
      vChild.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      const childSlotBefore = wChild.get('[data-j3-row-index="11"]').element as HTMLElement;
      expect(wChild.find('[data-j3-row-index="11"] .custom-headerless-row').exists()).toBe(true);
      const childHeightBefore = childSlotBefore.getBoundingClientRect().height;

      useChildBubbleFor11.value = true;
      await nextTick();
      await nextTick();
      await nextTick();
      const childSlotAfter = wChild.get('[data-j3-row-index="11"]').element as HTMLElement;
      expect(wChild.find('[data-j3-row-index="11"] [data-j3-cmp="J3MessageBubble"]').exists()).toBe(true);
      expect(childSlotAfter.getBoundingClientRect().height).toBe(childHeightBefore);

      vChild.scrollTop = 5000;
      vChild.dispatchEvent(new Event("scroll"));
      await nextTick();
      await nextTick();
      await nextTick();
      expect(wChild.find('[data-j3-row-index="11"]').exists()).toBe(false);

      const beforeChild = vChild.scrollTop;
      childUnreadId.value = "eq-11";
      childUnreadCount.value = 209;
      await nextTick();
      await nextTick();
      await nextTick();
      expect(vChild.scrollTop).toBe(beforeChild + UNREAD_H + GROUP_GAP + PLAIN_SENDER_H);
      wChild.unmount();
    } finally {
      bcrSpy.mockRestore();
      if (protoScrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", protoScrollHeight);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
      if (protoClientHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", protoClientHeight);
      else delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
    }
  });
});

it("shows a single message bubble inside the list its role needs", () => {
  const example = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../examples/gallery/J3MessageBubble.vue"), "utf8");
  expect(example).toMatch(/<div role="list" aria-label="[^"]+"[^>]*>\s*<J3MessageBubble\b/);
});
