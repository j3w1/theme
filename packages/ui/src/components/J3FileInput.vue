<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useModel, useTemplateRef, watch, watchPostEffect, type ButtonHTMLAttributes } from "vue";
import { useSelectable } from "../config";
import { fileInputDefaults, type J3FileInputProps, type J3FileInputEvents } from "../metadata/file-input";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { useFieldsetDisabled } from "../primitives/field";
import { numberText } from "../primitives/number";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import FileName from "./FileName.vue";

export type { J3FileInputProps, J3FileInputFile } from "../metadata/file-input";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3FileInputProps>(), fileInputDefaults);
const emit = defineEmits<J3FileInputEvents>();
const selectable = useSelectable("content", () => props.selectable);
// One control per J3Field (#211), with the same wiring as a text field.
const wiring = useFieldControl(props, "J3FileInput");
const attrs = useControlAttrs();
const fieldsetDisabled = useFieldsetDisabled();
const disabled = computed(() => wiring.value.disabled || fieldsetDisabled.value);
const locked = computed(() => disabled.value || props.readonly);
const input = useTemplateRef<HTMLInputElement>("input");
const root = useTemplateRef<HTMLElement>("root");
// From 480 px of its own width the card puts Browse at the end of the row, like v1.38. A container query would take
// the field's width away in a parent that shrinks to its content, so the field measures itself (Analyst A300).
const wide = ref(false);
let observer: ResizeObserver | undefined;
let frame: number | undefined;
function measure() {
  // The used width, unrounded: 479.5 px is still narrow.
  if (root.value) wide.value = parseFloat(getComputedStyle(root.value).width) >= 480;
}
onMounted(() => {
  if (!root.value || typeof ResizeObserver === "undefined") return;
  measure();
  // The other form has another height, so write it only after the observer's delivery.
  observer = new ResizeObserver(() => {
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      measure();
    });
  });
  observer.observe(root.value);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  if (frame !== undefined) cancelAnimationFrame(frame);
});
// Native attributes fall through J3Button. The file input owns the picker's single Tab stop.
const browseAttrs: ButtonHTMLAttributes = { tabindex: -1 };
const model = useModel(props, "modelValue");
const files = computed(() => model.value ?? []);
const status = computed(() => files.value.length ? "Selected " + files.value.map(file => file.name).join(", ") : "");
// Replace the message inside the mounted live region even when the filenames repeat, but only once the
// committed File identities change: a controlled parent that declines a replacement announces nothing. The
// snapshot also sees a parent that accepts by updating its own array in place.
const selectionId = ref(0);
watch(() => [...files.value], (now, before) => {
  if (now.length !== before.length || now.some((file, i) => file !== before[i])) selectionId.value++;
});
const over = ref(false);
watch(locked, () => { over.value = false; });
const drag = computed(() => !locked.value && (over.value || props.dragging));
const problems = ref<string[]>([]);
const formats = computed(() => (props.accept ?? "").split(",").map(s => s.trim()).filter(Boolean));
const count = computed(() => props.maxFiles != null ? `${numberText(props.maxFiles)} file${props.maxFiles === 1 ? "" : "s"}` : "");

// v1.38 actionContent (A4/A5). Fit the artwork to the box with space for the 1.5 px non-scaling stroke.
function vFitUpload(holder: HTMLElement) {
  const svg = holder.querySelector("svg");
  const box = svg?.getBBox?.();
  if (!svg || !box?.height) return;
  const pad = 0.75 * Math.max(box.width, box.height) / (32 - 1.5);
  svg.setAttribute("viewBox", [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].join(" "));
}

function size(bytes: number) {
  if (bytes < 1024) return numberText(bytes) + " B";
  if (bytes >= 1048576) return numberText(Math.round(bytes / 104857.6) / 10) + " MB";
  return numberText(bytes < 10240 ? Math.round(bytes / 102.4) / 10 : Math.ceil(bytes / 1024)) + " KB";
}
const hintText = computed(() => props.hint || [
  formats.value.map(s => s.replace(/^\./, "").replace(/\/\*$/, "").toUpperCase()).join(" "),
  count.value, props.maxBytes != null ? size(props.maxBytes) + (props.multiple ? " each" : " max") : "",
].filter(Boolean).join(" · "));
const describedBy = computed(() => [
  wiring.value.describedBy,
  hintText.value && !(props.compact && files.value.length) && wiring.value.id + "-hint",
  problems.value.length && wiring.value.id + "-rejections",
].filter(Boolean).join(" ") || undefined);

function accepts(file: File) {
  return !formats.value.length || formats.value.some(format => {
    const type = format.toLowerCase();
    if (type.startsWith(".")) return file.name.toLowerCase().endsWith(type);
    return type.endsWith("/*") ? file.type.startsWith(type.slice(0, -1)) : file.type === type;
  });
}

function add(incoming?: FileList | null, items?: DataTransferItemList) {
  if (!incoming?.length || locked.value) return;
  // FileList follows the file items in drag order, omitting strings. A directory can have a File facade.
  const entries = items && Array.from(items).filter(item => item.kind === "file");
  const current = selected();
  const cleared = resets.filter(completed);
  // The deferred clear keeps this add's rejections.
  for (const reset of cleared) reset.answered = true;
  const accepted = props.multiple ? [...current] : [];
  const before = accepted.length;
  problems.value = [];
  for (const [index, file] of Array.from(incoming).entries()) {
    // field.colour-file-tag requires a count limit and a reason for each rejection, including in a mixed drop.
    const reason = entries?.[index]?.webkitGetAsEntry?.()?.isDirectory ? "is a directory"
      : props.maxBytes != null && file.size > props.maxBytes ? "exceeds the size limit of " + size(props.maxBytes)
      : !accepts(file) ? "uses an unsupported format"
      : props.maxFiles != null && accepted.length >= props.maxFiles ? "exceeds the limit of " + count.value
      // A field without multiple keeps the first valid file and says so for each of the others.
      : !props.multiple && accepted.length ? "was not added: this field takes one file" : "";
    if (reason) {
      problems.value.push(`${file.name} ${reason}.`);
      emit("reject", file);
    } else accepted.push(file);
  }
  if (accepted.length > before) {
    // The same file can be picked again after the reset that cleared it.
    for (const reset of cleared) if (clearedBy(reset, accepted)) reset.shown = reset.sent = [];
    update(accepted);
  } else syncFiles(current);
}

// Native validation, form submission and the announced selection must also follow drops, removals and parent updates.
function syncFiles(selection: File[]) {
  const el = input.value;
  if (!el || typeof DataTransfer === "undefined") return;
  const current = el.files;
  if (current?.length === selection.length && selection.every((file, i) => file === current[i])) return;
  const data = new DataTransfer();
  for (const file of selection) {
    // v1.38 examples may prefill the list with name/size records. Only real files can be submitted.
    if (file instanceof File) data.items.add(file);
  }
  el.files = data.files;
}

// A native reset clears the FileList at once, while the model follows in a task (a later listener may still cancel it).
// Until then a completed reset wins over the selection it cleared: the one shown, and what the parent makes of the one
// just sent to it, in whatever array they come back (Analyst A239): a parent with an inline array gives a new one when it
// only renders again. Other files the parent sets are its answer to the reset, so they stay. To bring the same files back,
// it sets them after update:modelValue has reported the empty list.
// A parent that maps the files it was just sent looks the same as one that answers.
interface PendingReset { event: Event; shown: File[]; sent: File[]; answered: boolean }
let resets: PendingReset[] = [];
let sent: File[] = [];
const completed = ({ event }: PendingReset) => event.eventPhase === Event.NONE && !event.defaultPrevented;
const clearedBy = (reset: PendingReset, now: File[]) => now.length > 0 && (
  (now.length === reset.shown.length && now.every(file => reset.shown.includes(file)))
  || now.every(file => reset.sent.includes(file)));
function selected() {
  const now = files.value;
  return resets.some(reset => completed(reset) && clearedBy(reset, now)) ? [] : now;
}

watchPostEffect(() => syncFiles(selected()));
function update(selection: File[]) {
  // A listener can submit immediately, then replace or decline the model update.
  syncFiles(selection);
  sent = selection;
  model.value = selection;
  void nextTick(() => {
    if (sent === selection) sent = [];
    syncFiles(selected());
  });
}

// Resolve the owner at reset time, including a separate form named by the form attribute.
watchPostEffect(onCleanup => {
  const root = input.value?.getRootNode();
  if (!root) return;
  function reset(event: Event) {
    const form = input.value?.form;
    // A scripted "reset" event resets nothing.
    if (!form || event.target !== form || !event.isTrusted) return;
    const mine: PendingReset = { event, shown: [...files.value], sent, answered: false };
    resets.push(mine);
    // Let later listeners cancel the reset and the browser clear the native selection first.
    setTimeout(() => {
      const current = selected();
      resets = resets.filter(reset => reset !== mine);
      if (!completed(mine) || input.value?.form !== form) return;
      // Of several resets in one task the last one acts, so the empty list is reported once and what follows it stays.
      if (resets.some(completed)) return;
      if (!mine.answered) problems.value = [];
      // On a real click the parent's own files reach the input before the browser clears it, so give them again.
      if (current.length) { syncFiles(current); return; }
      if (files.value.length) update([]);
    });
  }
  root.addEventListener("reset", reset, true);
  onCleanup(() => root.removeEventListener("reset", reset, true));
});

function pick() {
  if (locked.value || !input.value?.files?.length) syncFiles(selected());
  else add(input.value.files);
}
function dragOver(event: DragEvent) {
  const hasFiles = event.dataTransfer?.types.includes("Files");
  if (hasFiles) event.preventDefault();
  over.value = Boolean(hasFiles) && !locked.value;
}
function drop(event: DragEvent) {
  over.value = false;
  add(event.dataTransfer?.files, event.dataTransfer?.items);
}
function leave(event: DragEvent) {
  if (!(event.relatedTarget instanceof Node) || !(event.currentTarget as Element).contains(event.relatedTarget)) over.value = false;
}
function remove(index: number) {
  const current = selected();
  if (locked.value || !current[index]) return;
  const removed = current[index];
  update(props.compact ? [] : current.filter((_, i) => i !== index));
  problems.value = [];
  emit("remove", removed);
  input.value?.focus();
}

const rows = computed(() => files.value.map((file, i) => {
  const percent = file.progress ?? props.progress?.[i];
  const done = !file.error && (file.done || percent === 100);
  return { file, done, percent: done || file.error ? undefined : percent };
}));
</script>

<template>
  <div
    ref="root"
    :class="['j3-field', 'j3-file-input', { 'j3-file-input--disabled': disabled, 'j3-file-input--wide': wide }]"
    data-j3-cmp="J3FileInput" :data-j3-selectable="String(selectable)" :aria-disabled="disabled || undefined" v-bind="attrs.root.value"
    @paste="add($event.clipboardData?.files)"
  >
    <!-- v1.38's field root supplies selection and keeps picker actions out of the A18 B1 row scan. -->
    <label v-if="!wiring.inField && label" class="j3-file-input-label" :for="wiring.id">{{ label }}</label>
    <div
      :class="['j3-file-input-drop', {
        'j3-file-input-drop--compact': compact,
        'j3-file-input-drop--dragging': drag,
        'j3-file-input-drop--invalid': wiring.invalid,
      }]"
      @dragover="dragOver" @dragleave="leave" @drop.prevent="drop"
    >
      <template v-if="!compact">
        <J3Icon v-fit-upload class="j3-file-input-icon" name="upload" :size="32" />
        <div class="j3-file-input-text">
          <strong>{{ locked ? "Uploads disabled" : drag ? "Drop to upload" : multiple ? "Drop files or browse" : "Drop a file or browse" }}</strong>
          <small v-if="hintText" :id="wiring.id + '-hint'">{{ hintText }}</small>
        </div>
      </template>
      <div class="j3-file-input-picker">
        <input
          ref="input" v-bind="readonly ? { ...attrs.control.value, tabindex: -1 } : attrs.control.value"
          :id="wiring.id" type="file" :accept="accept" :multiple="multiple"
          :disabled="disabled" :required="wiring.required && !readonly" :aria-invalid="wiring.invalid || undefined"
          :aria-describedby="describedBy" :aria-disabled="readonly || undefined"
          @click="readonly && $event.preventDefault()" @change="pick"
        />
        <J3Button v-bind="browseAttrs" :icon="compact ? 'paperclip' : undefined" :disabled="locked" @click="input?.click()">{{ compact ? "Choose file" : "Browse" }}</J3Button>
      </div>
      <template v-if="compact && files.length">
        <FileName :name="files[0].name" :disabled="disabled" />
        <small class="j3-file-input-size">{{ size(files[0].size ?? 0) }}</small>
        <J3Button variant="tertiary" icon="close" :disabled="locked" :aria-label="'Remove ' + files[0].name" @click="remove(0)" />
      </template>
      <small v-else-if="compact && hintText" :id="wiring.id + '-hint'">{{ hintText }}</small>
    </div>
    <span class="j3-file-input-status" role="status" aria-live="polite"><span :key="selectionId">{{ status }}</span></span>
    <div v-if="!compact && files.length" class="j3-file-input-list" role="list">
      <div v-for="({ file, done, percent }, i) in rows" :key="i" :class="['j3-file-input-row', { 'j3-file-input-row--error': file.error }]"
        role="listitem" :aria-label="file.name" :aria-describedby="file.error ? wiring.id + '-file-error-' + i : undefined">
        <div class="j3-file-input-line">
          <J3Icon name="file" :size="16" />
          <FileName :name="file.name" :disabled="disabled" />
          <small class="j3-file-input-size">{{ percent != null ? percent + "% · " : "" }}{{ size(file.size ?? 0) }}</small>
          <span v-if="done" class="j3-file-input-done" role="img" aria-label="Uploaded">✓</span>
          <J3Button variant="tertiary" icon="close" :disabled="locked" :aria-label="'Remove ' + file.name" @click="remove(i)" />
        </div>
        <div v-if="percent != null" class="j3-file-input-bar" role="progressbar" :aria-label="file.name"
          :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: percent + '%' }" /></div>
        <small v-if="file.error" :id="wiring.id + '-file-error-' + i" class="j3-file-input-error" role="alert">× {{ file.error }}</small>
      </div>
    </div>
    <span v-if="error" :id="wiring.errorId" class="j3-file-input-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <div v-if="problems.length" :id="wiring.id + '-rejections'">
      <div v-for="(problem, index) in problems" :key="index" class="j3-file-input-error" role="alert">× {{ problem }}</div>
    </div>
  </div>
</template>
