import { createApp, h, ref } from "vue";
import UI, { J3Field, J3FileInput, J3Provider } from "../../src/index";

const files = ref<File[]>([]);
const types = { accept: ".png,.svg,.json", maxBytes: 10485760 };
const target = document.body.appendChild(document.createElement("section"));
target.id = "files";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("button", { id: "before" }, "Before"),
  h(J3FileInput, { ...types, "aria-label": "Artwork", name: "art", modelValue: files.value,
    "onUpdate:modelValue": (next: File[]) => { files.value = next; } }),
  h(J3FileInput, { ...types, label: "Locked", disabled: true }),
  h(J3Field, { label: "Report", required: true, error: "Attach a report" }, () => h(J3FileInput, { compact: true })),
  h("button", { id: "after" }, "After"),
  h(J3FileInput, { label: "Notes", multiple: true, progress: [30, 100], maxFiles: 2, accept: ".txt" }),
])).use(UI).mount(target);
