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
    "onUpdate:modelValue": (next: File[]) => {
      if (document.body.hasAttribute("data-decline")) return;
      // A parent may accept by updating its own array in place rather than replacing it.
      if (document.body.hasAttribute("data-in-place")) files.value.splice(0, files.value.length, ...next);
      else files.value = next;
    } }),
  h(J3FileInput, { ...types, label: "Locked", disabled: true }),
  h(J3Field, { label: "Report", required: true, error: "Attach a report" }, () => h(J3FileInput, { compact: true })),
  h("button", { id: "after" }, "After"),
  h(J3FileInput, { label: "Single", compact: true }),
  h(J3FileInput, { label: "Notes", multiple: true, progress: [30, 100], maxFiles: 2, accept: ".txt" }),
])).use(UI).mount(target);

// Exercise a controlled picker in its form and with an explicit, separate form owner.
export function mountForm(external = false) {
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "upload";
  const selection = ref<File[]>([]);
  const readonly = ref(false);
  const accept = ref<string>();
  const note = ref(0);
  let held: File[] = [];
  const names = (form: HTMLFormElement) => (new FormData(form).getAll("docs") as File[]).map(f => f.name).join(",");
  const picker = () => h(J3FileInput, {
    id: "documents", label: "Documents", name: "docs", form: external ? "owner" : undefined,
    required: true, multiple: true, readonly: readonly.value, accept: accept.value, "data-note": note.value,
    // data-answer="render": an inline array, new on every render.
    modelValue: host.dataset.answer === "render" ? [...selection.value] : selection.value,
    "onUpdate:modelValue": (next: File[]) => {
      const form = host.querySelector("form")!;
      form.dataset.update = names(form);
      delete form.dataset.submitted;
      form.requestSubmit();
      // An ignoring parent declines new files but still accepts a clear.
      if (!next.length || !host.hasAttribute("data-ignore")) selection.value = next;
      if (!next.length) host.dataset.cleared = String(Number(host.dataset.cleared ?? 0) + 1);
      // The same files again, once the empty list has been reported: at once or a task later.
      if (!next.length && host.dataset.answer === "after") selection.value = [...held];
      if (!next.length && host.dataset.answer === "later") setTimeout(() => { selection.value = [...held]; });
    },
  });
  createApp(() => h(J3Provider, null, () => [
    h("form", { id: "owner", onReset() {
      // An app that answers a reset with its default files.
      if (host.hasAttribute("data-restore")) selection.value = [new File([], "default.txt")];
      held = [...selection.value];
      if (host.dataset.answer === "render") note.value++;
      if (host.dataset.answer === "same") selection.value = [...selection.value];
    }, onSubmit(event: SubmitEvent) {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      form.dataset.submitted = names(form);
      // An app that clears its form as soon as it has read it (#315).
      if (host.hasAttribute("data-reset")) form.reset();
    } }, [external ? null : picker(), h("button", { type: "reset" }, "Reset")]),
    external ? picker() : null,
    h("button", { onClick: () => { readonly.value = true; } }, "Lock"),
    h("button", { onClick: () => { accept.value = ".txt"; } }, "Limit"),
    h("button", { onClick: () => { selection.value = [new File([], "parent.txt")]; } }, "Replace"),
  ])).use(UI).mount(host);
}

// A failed row in each writing direction: its error starts under the file name.
export function mountRowErrors() {
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "row-errors";
  const failed = () => [Object.assign(new File(["x"], "report.txt"), { error: "The server refused this file" })];
  createApp(() => h(J3Provider, null, () => (["ltr", "rtl"] as const).map(dir =>
    h("div", { dir, "data-dir": dir }, [h(J3FileInput, { label: `Upload ${dir}`, multiple: true, modelValue: failed() })]),
  ))).use(UI).mount(host);
}

// Fields whose page lifts the 448 px cap, at a width the test sets, and fields in parents that shrink to their content.
export function mountWidths() {
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "widths";
  host.style.width = "900px";
  const uncapped = { style: "max-width: none" };
  const app = createApp(() => h(J3Provider, null, () => [
    h("div", { "data-case": "sized" }, [h(J3FileInput, { ...types, ...uncapped, label: "Sized", multiple: true })]),
    h("div", { "data-case": "disabled" }, [h(J3FileInput, { ...types, ...uncapped, label: "Off", disabled: true })]),
    h("div", { "data-case": "compact" }, [h(J3FileInput, { ...uncapped, label: "Small", compact: true })]),
    h("div", { "data-case": "capped" }, [h(J3FileInput, { ...types, label: "Capped" })]),
    h("div", { "data-case": "flex", style: "display: flex" }, [h(J3FileInput, { ...types, label: "Flex" })]),
    h("div", { "data-case": "inline-grid", style: "display: inline-grid" }, [h(J3FileInput, { ...types, label: "Grid" })]),
  ]));
  // The module mounts its main fixture too. Without a prefix both apps count their ids from the same start.
  app.config.idPrefix = "widths";
  app.use(UI).mount(host);
}
