<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, type VNodeArrayChildren, type VNodeChild } from "vue";
import { useSelectable } from "../config";
import {
  clampTerminalProgress,
  resolveTerminalHeight,
  terminalDefaults,
  terminalLevelModifier,
  terminalToneClass,
  type J3TerminalLine,
  type J3TerminalProps,
  type J3TerminalSlots,
} from "../metadata/devtools";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3Terminal", inheritAttrs: false });

export type {
  J3TerminalLevel,
  J3TerminalLine,
  J3TerminalLineObject,
  J3TerminalPart,
  J3TerminalPrompt,
  J3TerminalProps,
  J3TerminalSlots,
  J3TerminalTone,
} from "../metadata/devtools";

const props = withDefaults(defineProps<J3TerminalProps>(), terminalDefaults);
const slots = defineSlots<J3TerminalSlots>();
const attrs = useAttrs();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const rows = computed(() => props.lines ?? []);
const maxHeight = computed(() => `${resolveTerminalHeight(props.height)}px`);

function renderLineContent(line: J3TerminalLine, index: number): string | VNodeArrayChildren {
  if (slots.line) return [slots.line({ line, index }) as VNodeChild];
  if (typeof line === "string") return line;
  if (line.prompt) {
    return [
      h("span", { class: "j3-terminal-t-user" }, line.prompt.user || "j3w1@workstation"),
      " ",
      h("span", { class: "j3-terminal-t-path" }, line.prompt.path || "~/dev/theme"),
      " ",
      h("span", { class: "j3-terminal-t-branch" }, `(${line.prompt.branch || "main"})`),
      " ",
      h("span", { class: "j3-terminal-t-sigil" }, "$"),
      " ",
      h("span", { class: "j3-terminal-t-cmd" }, line.cmd || ""),
    ];
  }
  if (line.parts) {
    return line.parts.map((part, partIndex) => {
      if (typeof part === "string") return part;
      const [text, tone] = part;
      const cls = terminalToneClass(tone);
      return cls ? h("span", { key: partIndex, class: cls }, text) : text;
    });
  }
  if (line.progress != null) {
    const pct = clampTerminalProgress(line.progress);
    return [
      h("span", { class: "j3-terminal-t-user" }, line.label || ""),
      " ",
      h("span", { class: "j3-terminal-bar" }, h("i", { style: { width: `${pct}%` } })),
      " ",
      h("span", { class: "j3-terminal-t-user" }, `${pct}%`),
      " ",
      h("span", { class: "j3-terminal-t-dim" }, line.detail || ""),
    ];
  }
  if (line.blank) return "\u00a0";
  const levelMod = terminalLevelModifier(line.level);
  const text = line.text ?? line.label ?? "";
  return [
    line.level ? h("span", { class: ["j3-terminal-level", levelMod] }, line.level) : null,
    text,
  ];
}

function renderTerminal(isWrapped: boolean) {
  const lineNodes = rows.value.map((line, index) => {
    const isBlank = typeof line !== "string" && Boolean(line.blank);
    return h(
      "div",
      {
        key: index,
        class: ["j3-terminal-line", { "j3-terminal-line--blank": isBlank }],
      },
      renderLineContent(line, index),
    );
  });

  if (props.cursor) {
    lineNodes.push(
      h("div", { key: "__cursor__", class: "j3-terminal-line" }, [
        h("span", { class: "j3-terminal-t-user" }, "j3w1@workstation"),
        " ",
        h("span", { class: "j3-terminal-t-path" }, "~/dev/theme"),
        " ",
        h("span", { class: "j3-terminal-t-branch" }, "(main)"),
        " ",
        h("span", { class: "j3-terminal-t-sigil" }, "$"),
        " ",
        h("span", { class: "j3-terminal-cursor", "aria-hidden": "true" }),
      ]),
    );
  }

  const baseProps = {
    class: "j3-terminal",
    label: props.label,
    selectable: props.selectable,
    style: { maxHeight: maxHeight.value },
    ...(isWrapped ? {} : { "data-j3-cmp": "J3Terminal" }),
  };

  return h(
    J3ScrollArea,
    isWrapped ? baseProps : mergeProps(attrs, baseProps),
    () => lineNodes,
  );
}

const Render = () => {
  if (props.running) {
    return h(
      "div",
      mergeProps(attrs, {
        class: "j3-terminal--wrap j3-terminal--running",
        "data-j3-cmp": "J3Terminal",
        "data-j3-selectable": String(resolvedSelectable.value),
      }),
      [
        renderTerminal(true),
        h(
          "div",
          {
            class: "j3-terminal-run",
            role: "progressbar",
            "aria-label": props.running,
          },
          h("i", { "aria-hidden": "true" }),
        ),
      ],
    );
  }
  return renderTerminal(false);
};
</script>

<template>
  <Render />
</template>
