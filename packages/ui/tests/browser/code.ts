import { createApp, h, ref } from "vue";
import UI, { J3Code, J3CopyButton, J3Provider, type J3CodeTab } from "../../src/index";

const tabs: J3CodeTab[] = [
  {
    label: "Script",
    lang: "ts",
    text: [
      'import { ref } from "vue";',
      "",
      "// Count parcels ready for pickup",
      "const count = ref(18);",
      "function collect(boxes: number) {",
      "  count.value -= boxes;",
      "}",
    ].join("\n"),
    highlights: [4, 5],
  },
  {
    label: "Template",
    lang: "vue",
    text: '<section class="pickup">\n  <button @click="collect(1)">Collect</button>\n</section>',
  },
  {
    label: "Style",
    lang: "css",
    text: ".pickup {\n  display: flex;\n  align-items: center;\n  gap: var(--v5-size-gap);\n}",
  },
];

const longText = Array.from(
  { length: 24 },
  (_, index) => `export const route${index + 1} = { id: "R${14 + index}", url: "https://example.invalid/routes/shipment-${index + 1}/manifest/customs-verification-pack/segment-alpha-omega/warehouse-north-pier-dispatch-record-00${index + 1}.json" };`,
).join("\n");

const lastCopied = ref("");
const lastError = ref("");

(window as unknown as { loadCodeShiki?: () => Promise<void> }).loadCodeShiki = async () => {
  await import("../../src/code");
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "code-fixture";
host.style.cssText = "padding: 16px; max-width: 960px; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0" }, [
      h("output", { id: "copy-log", style: "min-height: 18px" }, () => lastCopied.value),
      h("output", { id: "error-log", style: "min-height: 18px" }, () => lastError.value),
      h(
        J3Code,
        {
          id: "code-tabs",
          lang: "vue",
          language: "Vue",
          label: "Pickup.vue",
          tabs,
          lineNumbers: true,
          onCopy: (value: string) => { lastCopied.value = value; },
          onError: (err: unknown) => { lastError.value = String(err); },
        },
        { default: () => h("span", { id: "code-slot-badge" }, "SFC") },
      ),
      h(J3Code, {
        id: "code-short",
        lang: "json",
        language: "JSON",
        label: "pickup.json",
        text: '{ "order": "R22", "boxes": [4, 8] }',
        onCopy: (value: string) => { lastCopied.value = value; },
      }),
      h(J3Code, {
        id: "code-folded",
        lang: "ts",
        language: "TypeScript",
        label: "routes.ts",
        text: longText,
        lineNumbers: true,
        highlights: [3, 6],
      }),
      h(J3Code, {
        id: "code-plain",
        lang: "text",
        label: "notes.txt",
        text: "const plainOnly = true;",
        copyable: false,
      }),
      h("p", { id: "inline-para", style: "margin: 0" }, [
        "Copy ",
        h(J3Code, {
          id: "code-inline",
          inline: true,
          lang: "ts",
          text: "packages/ui/src/code_chip-1.ts",
          onCopy: (value: string) => { lastCopied.value = value; },
          onError: (err: unknown) => { lastError.value = String(err); },
        }),
        " or follow ",
        h("a", { id: "inline-link", href: "#link-only" }, [
          h(J3Code, { id: "code-inline-in-link", inline: true, text: "linked-chip" }),
        ]),
        ".",
      ]),
      h("div", { id: "inline-paired-wrap" }, [
        h(J3Code, { id: "code-inline-paired", inline: true, text: "paired-value" }),
        h(J3CopyButton, { text: "paired-value", label: "Copy paired value" }),
      ]),
      h(J3Provider, { motion: "reduce" }, () =>
        h("p", { style: "margin: 0" }, [
          h(J3Code, { id: "code-inline-reduced", inline: true, text: "reduced-chip" }),
        ]),
      ),
    ]),
  ),
).use(UI).mount(host);
