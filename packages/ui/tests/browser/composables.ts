import { createApp, defineComponent, h, ref, withDirectives } from "vue";
import UI, { J3Button, J3ConfirmDialog, J3ShortcutsDialog, useClipboard, useConfirm, useHotkeys, useTokens, vJ3Tooltip } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "composables";
target.style.cssText = "padding: 200px 100px";

createApp(defineComponent(() => {
  const answers = ref<boolean[]>([]);
  const saves = ref(0);
  const { confirm, dialog } = useConfirm();
  const { copy, state } = useClipboard({ fallback: () => document.getElementById("digest") });
  const { items, open } = useHotkeys([{ keys: "Ctrl+S", label: "Save", run: () => { saves.value += 1; } }]);
  const { token } = useTokens();
  const ask = async () => { answers.value = [...answers.value, await confirm({ title: "Delete the draft?", confirm: "Delete draft", danger: true })]; };
  return () => [
    h("div", { id: "row", style: "display: flex; gap: 8px" }, [
      withDirectives(h(J3Button, { id: "ask", onClick: ask }, () => "Delete"), [[vJ3Tooltip, "Cannot be undone"]]),
      h(J3Button, { id: "copy", onClick: () => copy("sha256:1f") }, () => "Copy"),
    ]),
    h("code", { id: "digest" }, "sha256:1f"),
    h("output", { id: "answers" }, answers.value.join(" ")),
    h("output", { id: "saves" }, String(saves.value)),
    h("output", { id: "state" }, state.value ?? ""),
    h("output", { id: "token" }, token("color.v5.active")),
    h(J3ConfirmDialog, { id: "confirm", ...dialog.value }),
    h(J3ShortcutsDialog, { id: "shortcuts", items: items.value, open: open.value, "onUpdate:open": (value: boolean) => { open.value = value; } }),
  ];
})).use(UI).mount(target);
