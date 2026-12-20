<script setup lang="ts">
import { computed, nextTick, ref, useModel, useTemplateRef, watch, watchPostEffect, type ButtonHTMLAttributes } from "vue";
import { useSelectable } from "../config";
import { fileInputDefaults, type J3FileInputProps, type J3FileInputEvents } from "../metadata/file-input";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { useFieldsetDisabled } from "../primitives/field";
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
// Native attributes fall through J3Button. The file input owns the picker's single Tab stop.
const browseAttrs: ButtonHTMLAttributes = { tabindex: -1 };
const model = useModel(props, "modelValue");
const files = computed(() => model.value ?? []);
const over = ref(false);
watch(locked, () => { over.value = false; });
const drag = computed(() => !locked.value && (over.value || props.dragging));
const problems = ref<string[]>([]);
const formats = computed(() => (props.accept ?? "").split(",").map(s => s.trim()).filter(Boolean));
const count = computed(() => props.maxFiles ? `${props.maxFiles.toLocaleString("en-US")} file${props.maxFiles === 1 ? "" : "s"}` : "");

// v1.38 actionContent (A4/A5). Fit the artwork to the box with space for the 1.5 px non-scaling stroke.
function vFitUpload(holder: HTMLElement) {
  const svg = holder.querySelector("svg");
  const box = svg?.getBBox?.();
  if (!svg || !box?.height) return;
  const pad = 0.75 * Math.max(box.width, box.height) / (32 - 1.5);
  svg.setAttribute("viewBox", [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].join(" "));
}

function size(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes >= 1048576) return (Math.round(bytes / 104857.6) / 10).toLocaleString("en-US") + " MB";
  return (bytes < 10240 ? Math.round(bytes / 102.4) / 10 : Math.ceil(bytes / 1024)).toLocaleString("en-US") + " KB";
}
const hintText = computed(() => props.hint || [
  formats.value.map(s => s.replace(/^\./, "").replace(/\/\*$/, "").toUpperCase()).join(" "),
  count.value, props.maxBytes ? size(props.maxBytes) + (props.multiple ? " each" : " max") : "",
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

function add(incoming?: FileList | null) {
  if (!incoming?.length || locked.value) return;
  const accepted = props.multiple ? [...files.value] : [];
  const before = accepted.length;
  problems.value = [];
  for (const file of incoming) {
    // field.colour-file-tag requires a count limit and a reason for each rejection, including in a mixed drop.
    const reason = props.maxBytes && file.size > props.maxBytes ? "exceeds the size limit of " + size(props.maxBytes)
      : !accepts(file) ? "uses an unsupported format"
      : props.maxFiles && accepted.length >= props.maxFiles ? "exceeds the limit of " + count.value : "";
    if (reason) {
      problems.value.push(`${file.name} ${reason}.`);
      emit("reject", file);
    } else if (props.multiple || !accepted.length) accepted.push(file);
  }
  if (accepted.length > before) model.value = accepted;
}

// Native validation, form submission and the announced selection must also follow drops, removals and parent updates.
function syncFiles() {
  const el = input.value;
  if (!el || typeof DataTransfer === "undefined") return;
  const data = new DataTransfer();
  for (const file of files.value) {
    // v1.38 examples may prefill the list with name/size records. Only real files can be submitted.
    if (file instanceof File) data.items.add(file);
  }
  el.files = data.files;
}
watchPostEffect(syncFiles);
function pick() {
  add(input.value?.files);
  // A rejected pick or a controlled model that did not change still needs its old FileList restored.
  void nextTick(syncFiles);
}
function drop(event: DragEvent) {
  over.value = false;
  add(event.dataTransfer?.files);
}
function leave(event: DragEvent) {
  if (!(event.relatedTarget instanceof Node) || !(event.currentTarget as Element).contains(event.relatedTarget)) over.value = false;
}
function remove(index: number) {
  if (locked.value) return;
  const removed = files.value[index];
  model.value = props.compact ? [] : files.value.filter((_, i) => i !== index);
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
    :class="['j3-file-input', { 'j3-file-input--disabled': disabled }]"
    data-j3-cmp="J3FileInput" :data-j3-selectable="String(selectable)" v-bind="attrs.root.value"
    @paste="add($event.clipboardData?.files)"
  >
    <label v-if="!wiring.inField && label" class="j3-file-input-label" :for="wiring.id">{{ label }}</label>
    <div
      :class="['j3-file-input-drop', {
        'j3-file-input-drop--compact': compact,
        'j3-file-input-drop--dragging': drag,
        'j3-file-input-drop--invalid': wiring.invalid,
      }]"
      @dragover.prevent="over = !locked" @dragleave="leave" @drop.prevent="drop"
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
          ref="input" v-bind="attrs.control.value" :id="wiring.id" type="file" :accept="accept" :multiple="multiple"
          :disabled="locked" :required="wiring.required" :aria-invalid="wiring.invalid || undefined"
          :aria-describedby="describedBy" @change="pick"
        />
        <J3Button v-bind="browseAttrs" :icon="compact ? 'paperclip' : undefined" :disabled="locked" @click="input?.click()">
          {{ compact ? "Choose file" : "Browse" }}
        </J3Button>
      </div>
      <template v-if="compact && files.length">
        <FileName :name="files[0].name" :disabled="disabled" />
        <small class="j3-file-input-size">{{ size(files[0].size ?? 0) }}</small>
        <J3Button variant="tertiary" icon="close" :disabled="locked" :aria-label="'Remove ' + files[0].name" @click="remove(0)" />
      </template>
      <small v-else-if="compact && hintText" :id="wiring.id + '-hint'">{{ hintText }}</small>
    </div>
    <div v-if="!compact && files.length" class="j3-file-input-list" role="list">
      <div v-for="({ file, done, percent }, i) in rows" :key="i" :class="['j3-file-input-row', { 'j3-file-input-row--error': file.error }]" role="listitem">
        <div class="j3-file-input-line">
          <J3Icon name="file" :size="16" />
          <FileName :name="file.name" :disabled="disabled" />
          <small class="j3-file-input-size">{{ percent != null ? percent + "% · " : "" }}{{ size(file.size ?? 0) }}</small>
          <span v-if="done" class="j3-file-input-done" aria-label="Uploaded">✓</span>
          <J3Button variant="tertiary" icon="close" :disabled="locked" :aria-label="'Remove ' + file.name" @click="remove(i)" />
        </div>
        <div v-if="percent != null" class="j3-file-input-bar" role="progressbar" :aria-label="file.name"
          :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: percent + '%' }" /></div>
        <small v-if="file.error" class="j3-file-input-error" role="alert">× {{ file.error }}</small>
      </div>
    </div>
    <span v-if="error" :id="wiring.errorId" class="j3-file-input-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <div v-if="problems.length" :id="wiring.id + '-rejections'">
      <div v-for="(problem, index) in problems" :key="index" class="j3-file-input-error" role="alert">× {{ problem }}</div>
    </div>
  </div>
</template>
