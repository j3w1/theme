import { createApp, defineComponent, h, ref, Teleport, useTemplateRef } from "vue";
import { useOverlay } from "../../src/primitives/interaction";

// Vue runs in the parent. The same-origin frame owns the closed shadow root.
const frame = document.body.appendChild(document.createElement("iframe"));
const body = frame.contentDocument!.body;
const host = body.appendChild(body.ownerDocument.createElement("span"));
host.id = "host";
const root = host.attachShadow({ mode: "closed" });

createApp(defineComponent({
  setup() {
    const open = ref(true);
    const count = ref(0);
    useOverlay(open, useTemplateRef("trigger"), useTemplateRef("panel"), () => { open.value = false; });
    return () => [
      h("output", { id: "result" }, open.value ? `open ${count.value}` : "closed"),
      h(Teleport, { to: body }, [
        h("button", { ref: "trigger" }, "Trigger"),
        h("button", "Outside"),
      ]),
      h(Teleport, { to: root }, open.value ? [
        h("button", { ref: "panel", onClick: () => count.value++ }, "Inside"),
      ] : []),
    ];
  },
})).mount(document.body.appendChild(document.createElement("div")));
