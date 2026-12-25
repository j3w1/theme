import { createApp, createSSRApp, defineComponent, h, withDirectives } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Button, J3Code, J3Prose, J3Provider, J3Stack, vJ3Selectable } from "../../src/index";
import { J3Callout } from "../../src/docs";
import { HOSTILE, SAMPLE } from "../prose-samples";

// One J3Prose per inventory state (C2 row 7: Standard (68 ch), Compact (cards)), the v1.38 Markdown sample, the parts
// the sample does not show, and the hostile input. Each sits in its own box so the spec reads it outside any docs layout.
const zebra = "| Carton | Weight |\n| --- | --- |\n" + Array.from({ length: 6 }, (_, index) => `| C-${index + 1} | ${index + 4} kg |`).join("\n");
const wide = "| Reference | Note |\n| --- | --- |\n| R-1 | " + "a long note that never wraps in its cell ".repeat(6).trim() + " |";
const parts = "# Heading one\n\n### Heading three\n\nAfter three.\n\n#### Heading four\n\n##### Heading five\n\n###### Heading six\n\nAfter six.\n\n1. First\n2. Second\n\n- [x] Done task\n- [ ] Open task\n\n---\n\nAfter the rule.\n\n" +
  ["note", "tip", "success", "error"].map(kind => `> [!${kind}]\n> Body.`).join("\n\n") + "\n\n" + zebra + "\n\n" + wide;

// Compact Markdown: v1.38's held compact rule sets only the root's own text, so paragraphs, list items and quotes keep
// the reading size while list boxes, callouts and H5 and H6 inherit the root.
const compactParts = "Paragraph text.\n\n- List item\n\n> Quoted text.\n\n##### Heading five\n\n###### Heading six\n\n> [!note] Callout title\n> Callout body.";

// Ruling A23: J3Prose styles its own Markdown and slotted HTML, never a component placed inside it. A stand-in
// component root (a page header shape: a j3- root with data-j3-cmp and its own h2 rules) has its stylesheet loaded
// before the kit's, so an equal-specificity prose rule would win a tie; a real J3Stack holds an h2 and a paragraph.
const own = document.createElement("style");
own.textContent = "@layer j3.tokens, j3.base, j3.components; @layer j3.components { .j3-test-header { margin-block: 20px 4px; } .j3-test-header h2 { margin: 0; padding: 0 0 2px; } }";
// Without a base reset, Chromium already draws strong at 700 even when the prose scope misses it.
own.textContent += "@layer j3.base { #directive strong { font-weight: inherit; } }";
document.head.prepend(own);

const target = document.body.appendChild(document.createElement("section"));
target.id = "prose";
document.getElementById("app")?.setAttribute("hidden", "");
const box = (id: string, child: unknown, style = "") => h("div", { id, style: `margin: 0 0 24px; ${style}` }, [child as never]);
// Same ordinary slot forwarding pattern as J3Callout in the docs kit.
const Forwarded = defineComponent({
  setup(_, { slots }) {
    return () => h(J3Prose, { id: "forwarded" }, () => [h("strong", "Note"), slots.default?.()]);
  },
});
const PhotoLink = () => h("a", { href: "#component", target: "_blank" }, [
  h("span", { "aria-hidden": "true" }, "★"), h("img", { alt: "Component guide" }),
]);
const forwardedLinks = () => h(Forwarded, null, () => [
  h("a", { href: "#guide" }, "Guide"),
  h("a", { href: "#image", target: "_blank" }, [h("span", { "aria-hidden": "true" }, "★"), h("img", { alt: "Installation guide" })]),
  h("a", { href: "#icon" }, [h("img", { alt: "Illustration" })]),
  h("a", { href: "#code", target: "_blank" }, [h("code", "install")]),
  h(PhotoLink),
  h("a", { href: "#decorative" }, [h("span", { "aria-hidden": "true" }, "★")]),
  h("a", { href: "#empty" }, " "),
  h("span", { id: "code-parent" }, [h("code", "example")]),
]);
// The server's markup, never hydrated, for the names a reader gets before any script runs.
const server = document.body.appendChild(document.createElement("section"));
server.id = "prose-server";
server.innerHTML = await renderToString(createSSRApp(forwardedLinks));
createApp(() => h(J3Provider, null, () => [
  box("standard-box", h(J3Prose, { id: "standard" }, () => "Review the latest draft before sending it to your supplier.")),
  box("compact-box", h(J3Prose, { id: "compact", compact: true }, () => "Review the latest draft before sending it to your supplier.")),
  box("sample-box", h(J3Prose, { id: "sample", markdown: SAMPLE })),
  box("parts-box", h(J3Prose, { id: "parts", markdown: parts }), "width: 360px"),
  box("slot-box", h(J3Prose, { id: "slot" }, () => [h("h2", "Slot title"), h("p", ["Plain ", h("a", { href: "#slot" }, "slot link"), "."]), h("p", "Second.")])),
  box("compact-parts-box", h(J3Prose, { id: "compact-parts", compact: true, markdown: compactParts })),
  box("nested-box", h(J3Prose, { id: "nested" }, () => [
    h("p", "Before the header."),
    h("section", { class: "j3-test-header", "data-j3-cmp": "J3PageHeader" }, [h("h2", "Header title"), h("p", "Header lead.")]),
    h(J3Stack, null, () => [h("h2", "Stack title"), h("p", "Stack text.")]),
    h(J3Button, { id: "nested-button", variant: "primary" }, () => [h("strong", "Save"), " ", h("code", "pnpm")]),
    h("h2", "Prose title"),
  ])),
  // A294: J3Code first, between paragraphs and last, and J3Callout after a paragraph and after J3Code.
  box("gaps-box", h(J3Prose, { id: "gaps" }, () => [
    h(J3Code, { text: "pnpm install", lang: "shell" }),
    h("p", "After the first block."),
    h(J3Code, { text: "pnpm build", lang: "shell" }),
    h("p", "Before the callout."),
    h(J3Callout, { kind: "note", text: "After a paragraph." }),
    h(J3Code, { text: "pnpm check", lang: "shell" }),
    h(J3Callout, { kind: "tip", text: "After a code block." }),
    h(J3Code, { text: "pnpm pack", lang: "shell" }),
  ])),
  // A code block on its own inside a callout: the callout's own grid gap spaces it.
  box("callout-code-box", h(J3Callout, { id: "callout-code", kind: "note" }, () => [h(J3Code, { text: "pnpm test", lang: "shell" })])),
  // The prose's own slotted HTML using the public v-j3-selectable directive (class j3-selectable, data-j3-selectable)
  // is still prose content, not a component root.
  box("directive-box", h(J3Prose, { id: "directive" }, () => {
    const select = (node: ReturnType<typeof h>, value: unknown) => withDirectives(node, [[vJ3Selectable, value]]);
    return [
      h("p", { id: "dir-plain-p" }, ["Invoice ", h("code", { id: "dir-plain-code" }, "INV-123"), " ", h("strong", { id: "dir-plain-strong" }, "due")]),
      h("p", { id: "dir-second-p" }, ["Invoice ", select(h("code", { id: "dir-code" }, "INV-123"), "all")]),
      select(h("p", { id: "dir-p" }, ["Fixed ", h("code", { id: "dir-p-code" }, "INV-9"), " ", h("strong", { id: "dir-p-strong" }, "due")]), false),
      h("ul", { id: "dir-plain-ul" }, [h("li", "item")]),
      select(h("ul", { id: "dir-ul" }, [h("li", "item")]), "all"),
      select(h("code", { id: "dir-direct-code" }, "DIRECT-1"), "all"),
      h("p", { id: "dir-links-p" }, [
        h("a", { id: "dir-plain-link", href: "#dir-plain" }, "Plain link"),
        " ",
        select(h("a", { id: "dir-selectable-link", href: "#dir-sel" }, "Directive link"), false),
        " ",
        h("a", { id: "dir-plain-code-link", href: "#dir-code-link" }, [h("code", { id: "dir-linked-code" }, "token")]),
      ]),
      h("ul", { id: "dir-links-ul" }, [
        h("li", [
          h("a", { id: "dir-li-plain-link", href: "#dir-li-plain" }, "List plain"),
          " ",
          select(h("a", { id: "dir-li-selectable-link", href: "#dir-li-sel" }, "List directive"), "all"),
        ]),
      ]),
    ];
  })),
  // The same button outside any prose, for comparison: a J3Button root marks itself only with data-j3-selectable.
  box("button-box", h(J3Button, { id: "plain-button", variant: "primary" }, () => [h("strong", "Save"), " ", h("code", "pnpm")])),
  box("hostile-box", h(J3Prose, { id: "hostile", markdown: HOSTILE })),
  box("forwarded-box", forwardedLinks()),
])).use(UI).mount(target);
