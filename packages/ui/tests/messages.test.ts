import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Button,
  J3MessageBubble,
  J3MessageList,
  J3Provider,
  type J3MessageItem,
  type J3MessageLink,
  type J3MessageQuote,
} from "../src/index";
import { linkAttrs, safeUrl, senderColour, unreadText } from "../src/primitives/messages";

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
    expect(cells[3].attributes("aria-label")).toBe("Open 3 more photos");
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
    const css = repoFile("packages/ui/src/styles/index.css");
    const marker = css.indexOf("/* J3MessageBubble");
    expect(marker).toBeGreaterThan(-1);
    const block = css.slice(marker);
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    expect(block).not.toMatch(/\b(?:font-size|line-height)\s*:\s*[^;]*\b\d+(?:\.\d+)?px\b/i);
    expect(block).toContain("@media (prefers-reduced-motion: reduce)");
    expect(block).toContain(':where(.j3-provider[data-j3-motion="reduce"])');
    expect(block).toContain("@media (forced-colors: active)");
    expect(block).toContain("font-optical-sizing: none;");
    expect(block).toContain(".j3-message-bubble-meta--in-actions");
    expect(block).toContain("white-space: normal;");
  });
});
