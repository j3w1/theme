import { h, type VNodeChild } from "vue";
import type { J3Selectable } from "../config";
import J3Checkbox from "../components/J3Checkbox.vue";
import J3Code from "../components/J3Code.vue";
import J3Icon from "../components/J3Icon.vue";
import J3ScrollArea from "../components/J3ScrollArea.vue";
import { EXTERNAL_LINK_SUFFIX } from "./external-link";
import type { J3MarkdownBlock, J3MarkdownCallout, J3MarkdownInline } from "./markdown";

/**
 * Renders the J3Prose Markdown tree as Vue nodes. Every piece of input is a text child (escaped by Vue) or an href
 * that primitives/url.ts accepted; every other attribute is a fixed value from this file. Nothing is set through
 * innerHTML.
 */

/** v1.38's callout glyphs; tip draws the idea icon in place of its emoji, as v1.38's final cascade does. */
const GLYPHS: Record<Exclude<J3MarkdownCallout, "tip">, string> = { note: "ⓘ", warning: "▲", error: "×", success: "✓" };

/** v1.38's external-link mark: a thin ↗ drawn at 70 % in a 1em box, left-aligned and centred. */
const external = () => h("svg", {
  class: "j3-prose-out", viewBox: "0 -2.5714 17.1429 17.1429", width: "1em", height: "1em",
  fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false",
}, [h("path", { d: "M1 11L11 1M2 1h9v9" })]);

/** The plain text of inline nodes, for the accessible name of an external link. */
const textOf = (nodes: readonly J3MarkdownInline[]): string =>
  nodes.map((node) => node.type === "text" || node.type === "code" ? node.text : textOf(node.children)).join("");

/** A long code span or a path: break opportunities after each / . _ or -, as v1.38's pathParts. */
const pathParts = (text: string) => text.match(/[^/._-]*[/._-]|[^/._-]+$/g) ?? [];

function inlines(nodes: readonly J3MarkdownInline[]): VNodeChild[] {
  return nodes.map((node) => {
    switch (node.type) {
      case "text":
        return node.text;
      case "strong":
      case "em":
        return h(node.type, inlines(node.children));
      case "code":
        return node.path
          ? h("code", { "data-path": "" }, pathParts(node.text).flatMap((part, index) => (index ? [h("wbr"), part] : [part])))
          : h("code", node.text);
      case "link":
        // A label of only spaces, control or invisible format characters would leave a link without a name.
        if (!/[^\s\p{Cc}\p{Cf}]/u.test(textOf(node.children))) return null;
        return node.external
          ? h("a", {
            class: "j3-prose-link j3-prose-link--external", href: node.href, target: "_blank", rel: "noopener noreferrer",
            "aria-label": textOf(node.children) + EXTERNAL_LINK_SUFFIX,
          }, [h("span", { class: "j3-prose-ink" }, inlines(node.children)), external()])
          : h("a", { class: "j3-prose-link", href: node.href }, [h("span", { class: "j3-prose-ink" }, inlines(node.children))]);
    }
  });
}

const glyph = (kind: J3MarkdownCallout) => kind === "tip"
  ? h(J3Icon, { class: "j3-prose-glyph", name: "idea", size: 14 })
  : h("span", { class: "j3-prose-glyph", "aria-hidden": "true" }, GLYPHS[kind]);

export function renderMarkdown(list: readonly J3MarkdownBlock[], selectable?: J3Selectable): VNodeChild[] {
  return list.map((block) => {
    switch (block.type) {
      case "heading":
        return h(`h${block.level}`, inlines(block.children));
      case "paragraph":
        return h("p", inlines(block.children));
      case "rule":
        return h("hr");
      case "code":
        return h(J3Code, { class: "j3-prose-code j3-prose-code--fence", lang: block.lang, text: block.text, label: block.lang, selectable });
      case "quote":
        return h("blockquote", renderMarkdown(block.children, selectable));
      case "callout":
        return h("div", { class: "j3-prose-callout", "data-callout": block.kind }, [
          h("div", { class: "j3-prose-callout-title" }, [glyph(block.kind), ...inlines(block.title)]),
          ...renderMarkdown(block.children, selectable),
        ]);
      case "table":
        return h(J3ScrollArea, { class: "j3-prose-table", horizontal: true, label: "Markdown table" }, () => [h("table", [
          h("thead", [h("tr", block.head.map((cell) => h("th", inlines(cell))))]),
          h("tbody", block.rows.map((row) => h("tr", row.map((cell) => h("td", inlines(cell)))))),
        ])]);
      case "list":
        return h(block.ordered ? "ol" : "ul", block.items.map((item) => item.checked == null
          ? h("li", inlines(item.children))
          : h("li", { class: "j3-prose-task" }, [
            h(J3Checkbox, {
              modelValue: item.checked,
              readonly: true,
              "aria-label": textOf(item.children) || (item.checked ? "Completed task" : "Open task"),
            }),
            h("span", { class: "j3-prose-task-body" }, inlines(item.children)),
          ])));
    }
  });
}
