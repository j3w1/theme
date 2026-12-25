import { createApp, h, ref } from "vue";
import UI, { J3Button, J3ChatRow, J3Composer, J3Provider } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "chat-row-composer-fixture";
target.style.cssText = "padding: 16px; max-width: 100%; box-sizing: border-box";
document.getElementById("app")?.setAttribute("hidden", "");

createApp({
  setup() {
    const activations = ref(0);
    const selects = ref(0);
    const draft = ref("");
    const sent = ref<string[]>([]);
    const records = ref(0);
    const attaches = ref(0);
    const submits = ref(0);
    const locked = ref(true);
    const longDraft = ref(
      Array.from({ length: 18 }, (_, i) => `Line ${i + 1}: carton check and dispatch note for batch 14.`).join("\n"),
    );

    return () =>
      h(J3Provider, null, () => [
        h("div", {
          id: "c402-counters",
          "data-activations": activations.value,
          "data-selects": selects.value,
          "data-sent": sent.value.join("|"),
          "data-records": records.value,
          "data-attaches": attaches.value,
          "data-submits": submits.value,
        }),
        h("div", { style: "max-width: 480px; display: grid; gap: 4px" }, [
          h(J3ChatRow, {
            id: "cr-unread",
            name: "Lin · Yiwu supplier",
            time: "10:31",
            preview: "今天可以发货。",
            unread: true,
            count: 2,
            pinned: true,
            onActivate: () => { activations.value += 1; },
            onSelect: () => { selects.value += 1; },
          }),
          h(J3ChatRow, {
            id: "cr-read",
            selectable: false,
            name: "Tienda Cayma",
            time: "09:58",
            own: true,
            delivery: "read",
            preview: "Llegan el lunes.",
          }),
          h(J3ChatRow, {
            id: "cr-muted",
            name: "Warehouse team",
            time: "09:12",
            sender: "Luis",
            media: "photo",
            muted: true,
            unread: true,
            count: 5,
          }),
          h(J3ChatRow, {
            id: "cr-typing",
            name: "Customs broker",
            time: "09:40",
            typing: true,
          }),
          h(J3ChatRow, {
            id: "cr-selected",
            name: "Pedidos Arequipa",
            time: "10:42",
            preview: "Las cajas ya están rotuladas.",
            selected: true,
          }),
          h(J3ChatRow, {
            id: "cr-archived",
            archived: true,
            name: "Archived",
            unread: true,
            count: 6,
          }),
          h(J3ChatRow, {
            id: "cr-disabled",
            name: "Closed chat",
            time: "Mon",
            preview: "This chat is read-only.",
            disabled: true,
            onActivate: () => { activations.value += 1; },
          }),
          h(
            J3ChatRow,
            {
              id: "cr-actions",
              name: "Ops channel",
              time: "11:05",
              preview: "Ready for pickup.",
            },
            {
              actions: () => [
                h(J3Button, { variant: "tertiary", id: "cr-action-archive" }, () => "Archive"),
              ],
            },
          ),
        ]),
        h(J3Provider, { motion: "reduce" }, () =>
          h("div", { style: "max-width: 480px; margin-top: 8px" }, [
            h(J3ChatRow, {
              id: "cr-typing-reduced",
              name: "Customs broker",
              time: "09:40",
              typing: true,
            }),
            h(J3Composer, {
              id: "cmp-reduced",
              modelValue: "Reduced motion",
              emoji: true,
              attach: true,
              camera: true,
              voice: true,
            }),
          ]),
        ),
        h("div", { style: "max-width: 480px; margin-top: 16px; display: grid; gap: 12px" }, [
          h(J3Composer, {
            id: "cmp-empty",
            modelValue: "",
            emoji: true,
            attach: true,
            camera: true,
            voice: true,
            onRecord: () => { records.value += 1; },
            onAttach: () => { attaches.value += 1; },
          }),
          h(J3Composer, {
            id: "cmp-typing",
            modelValue: "Las cajas salen hoy.",
            emoji: true,
            attach: true,
            camera: true,
            voice: true,
            onSend: (text: string) => { sent.value = [...sent.value, text]; },
          }),
          h(J3Composer, {
            id: "cmp-sending",
            modelValue: "Las cajas salen hoy.",
            loading: true,
            attach: true,
          }),
          h(J3Composer, {
            id: "cmp-disabled",
            modelValue: "",
            disabled: true,
            attach: true,
            voice: true,
          }),
          h(J3Composer, {
            id: "cmp-live",
            modelValue: draft.value,
            label: "Reply",
            state: "proposed",
            emoji: true,
            attach: true,
            camera: true,
            voice: true,
            "onUpdate:modelValue": (next: string) => { draft.value = next; },
            onSend: (text: string) => {
              sent.value = [...sent.value, text];
              draft.value = "";
            },
            onRecord: () => { records.value += 1; },
            onAttach: () => { attaches.value += 1; },
          }),
          h(J3Composer, {
            id: "cmp-approved",
            modelValue: "Approved reply",
            state: "approved",
          }),
          h(J3Composer, {
            id: "cmp-held",
            modelValue: "Held reply",
            state: "held",
          }),
          h(J3Composer, {
            id: "cmp-draft",
            modelValue: "Draft reply",
            state: "draft",
          }),
          h(J3Composer, {
            id: "cmp-overflow",
            emoji: true,
            modelValue: longDraft.value,
            label: "Long reply",
            "onUpdate:modelValue": (next: string) => { longDraft.value = next; },
          }),
          h("form", { id: "cmp-form", onSubmit: (event: Event) => { event.preventDefault(); submits.value += 1; } }, [
            h("input", { id: "cmp-form-input", "aria-label": "Subject" }),
            h(J3Composer, { modelValue: "", readonly: locked.value }, {
              actions: () => h("button", { id: "cmp-form-submit", type: "submit" }, "File"),
            }),
            h("button", { id: "cmp-form-unlock", type: "button", onClick: () => { locked.value = false; } }, "Unlock"),
          ]),
        ]),
      ]);
  },
})
  .use(UI)
  .mount(target);
