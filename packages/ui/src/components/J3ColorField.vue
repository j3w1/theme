<script lang="ts">
import { defineComponent } from "vue";
import { provideField } from "../primitives/field";

// Isolates nested popover controls (Hue, Opacity, Hex) from an enclosing J3Field context so IDs and labels never
// duplicate in DOM or SSR. Marked @__PURE__ so Rollup drops it when J3ColorField is tree-shaken out.
const ColorFieldBoundary = /* @__PURE__ */ defineComponent({
  name: "J3ColorFieldBoundary",
  setup(_, { slots }) {
    provideField(null);
    return () => slots.default?.();
  },
});
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useId, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  colorFieldDefaults,
  DEFAULT_COLOR_SWATCHES,
  hexToHsva,
  hsvaToHex,
  INVALID_HEX_MESSAGE,
  isValidHexColor,
  relativeLuminance,
  resolveSwatchName,
  type J3ColorFieldEvents,
  type J3ColorFieldMethods,
  type J3ColorFieldProps,
} from "../metadata/color-field";
import { useField, useFieldsetDisabled } from "../primitives/field";
import { rovingTarget } from "../primitives/options";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3Popover from "./J3Popover.vue";
import J3Range from "./J3Range.vue";
import J3TextField from "./J3TextField.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type { J3ColorFieldEvents, J3ColorFieldMethods, J3ColorFieldProps } from "../metadata/color-field";

defineOptions({ name: "J3ColorField", inheritAttrs: false });

const props = withDefaults(defineProps<J3ColorFieldProps>(), colorFieldDefaults);
defineEmits<J3ColorFieldEvents>();
defineSlots<Record<never, never>>();

const rawAttrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const ownId = useId();

const model = useModel(props, "modelValue");
const draft = ref(model.value ?? "");
const lastValid = ref("#000000");
const hue = ref(0);
const sat = ref(0);
const val = ref(0);
const alpha = ref(100);
const open = ref(false);
const outerComposing = ref(false);
const popoverComposing = ref(false);
let outerInputComposing = false;
let popoverInputComposing = false;
let pendingHsvaEmit: string | null = null;

const outerField = useTemplateRef<InstanceType<typeof J3TextField>>("outerField");
const tilesEl = useTemplateRef<HTMLDivElement>("tilesEl");
const svEl = useTemplateRef<HTMLDivElement>("svEl");

const isDisabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value.disabled));
const isLocked = computed(() => isDisabled.value || props.readonly);
const isRequired = computed(() => props.required || Boolean(field?.value.required));

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawAttrs)) {
    if (key === "class" || key === "style" || key.startsWith("data-")) out[key] = value;
  }
  return out;
});

const controlAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawAttrs)) {
    if (key === "class" || key === "style" || key.startsWith("data-")) continue;
    out[key] = value;
  }
  return out;
});

const swatchesId = computed(() => {
  if (field?.value.id) return field.value.id;
  return typeof rawAttrs.id === "string" && rawAttrs.id ? rawAttrs.id : ownId;
});
const swatchesErrorId = computed(() => `${swatchesId.value}-error`);
const swatchesDescribedBy = computed(() =>
  [field?.value.describedBy, props.error ? swatchesErrorId.value : undefined, rawAttrs["aria-describedby"] as string | undefined]
    .filter(Boolean)
    .join(" ") || undefined,
);

function syncFromHex(raw: string): void {
  draft.value = raw;
  if (!isValidHexColor(raw)) return;
  const lower = raw.toLowerCase();
  lastValid.value = lower;
  const hsva = hexToHsva(lower, hue.value);
  hue.value = hsva.h;
  sat.value = hsva.s;
  val.value = hsva.v;
  alpha.value = hsva.a;
}

watch(
  () => model.value,
  (next) => {
    const incoming = next ?? "";
    if (pendingHsvaEmit !== null && incoming === pendingHsvaEmit) {
      pendingHsvaEmit = null;
      return;
    }
    pendingHsvaEmit = null;
    if (draft.value !== incoming || lastValid.value !== incoming.toLowerCase()) {
      syncFromHex(incoming);
    }
  },
  { immediate: true },
);

watch(isLocked, (locked) => {
  if (locked && open.value) open.value = false;
});

const isDraftValid = computed(() => isValidHexColor(draft.value));
const isComposing = computed(() => outerComposing.value || popoverComposing.value);
const effectiveError = computed(() => {
  if (isComposing.value) return props.error;
  return isDraftValid.value ? props.error : INVALID_HEX_MESSAGE;
});

const validColors = computed(() => (props.colors ?? DEFAULT_COLOR_SWATCHES).filter(isValidHexColor));
const checkedIndex = computed(() =>
  validColors.value.findIndex((swatch) => {
    const lower = swatch.toLowerCase();
    return lastValid.value.length >= lower.length && lastValid.value.slice(0, lower.length) === lower;
  }),
);
const previewDark = computed(() => relativeLuminance(lastValid.value) < 0.1);
const swatchesAriaLabel = computed(() => `${props.label || "Colour"} swatches`);

function commitHex(next: string): void {
  draft.value = next;
  if (!isValidHexColor(next)) return;
  const lower = next.toLowerCase();
  const prevModel = model.value;
  model.value = next;
  // When controlled with a rejecting parent listener, model.value stays unchanged and we keep lastValid synced to it.
  if (model.value === next || (prevModel === next && model.value === next)) {
    lastValid.value = lower;
    const hsva = hexToHsva(lower, hue.value);
    hue.value = hsva.h;
    sat.value = hsva.s;
    val.value = hsva.v;
    alpha.value = hsva.a;
  }
}

function commitHsva(): void {
  const includeAlpha = props.opacity || alpha.value !== 100 || lastValid.value.length === 9;
  const next = hsvaToHex(hue.value, sat.value, val.value, alpha.value, includeAlpha);
  pendingHsvaEmit = next !== (model.value ?? "") ? next : null;
  draft.value = next;
  lastValid.value = next;
  model.value = next;
}

function onOuterInputCapture(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.closest(".j3-popover-panel")) return;
  outerInputComposing = Boolean((event as InputEvent).isComposing);
  if (outerInputComposing) outerComposing.value = true;
}

function onOuterCompositionStart(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.closest(".j3-popover-panel")) return;
  outerComposing.value = true;
}

function onOuterCompositionEnd(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.closest(".j3-popover-panel")) return;
  outerComposing.value = false;
  outerInputComposing = false;
  if (!isLocked.value) commitHex(target.value);
}

function onOuterHexUpdate(next: string): void {
  if (isLocked.value) return;
  if (outerComposing.value || outerInputComposing) {
    outerInputComposing = false;
    draft.value = next;
    return;
  }
  commitHex(next);
}

function onPopoverInputCapture(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  popoverInputComposing = Boolean((event as InputEvent).isComposing);
  if (popoverInputComposing) popoverComposing.value = true;
}

function onPopoverCompositionStart(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  popoverComposing.value = true;
}

function onPopoverCompositionEnd(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  popoverComposing.value = false;
  popoverInputComposing = false;
  if (!isLocked.value) commitHex(target.value);
}

function onPopoverHexUpdate(next: string): void {
  if (isLocked.value) return;
  if (popoverComposing.value || popoverInputComposing) {
    popoverInputComposing = false;
    draft.value = next;
    return;
  }
  commitHex(next);
}

function onHueUpdate(next: number): void {
  if (isLocked.value) return;
  hue.value = next;
  commitHsva();
}

function onAlphaUpdate(next: number): void {
  if (isLocked.value) return;
  alpha.value = next;
  commitHsva();
}

function pickSwatch(hex: string): void {
  if (isLocked.value) return;
  const prevModel = model.value;
  model.value = hex;
  if (model.value === hex || prevModel === hex) {
    syncFromHex(hex);
  }
}

function onSwatchKeydown(event: KeyboardEvent, index: number): void {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || isLocked.value) return;
  const count = validColors.value.length;
  const target = rovingTarget(event.key, index, count);
  if (target === null) return;
  event.preventDefault();
  event.stopPropagation();
  pickSwatch(validColors.value[target]);
  void nextTick(() => {
    tilesEl.value?.querySelectorAll<HTMLButtonElement>("button.j3-color-field-swatch")[target]?.focus();
  });
}

function swatchCheckColor(hex: string): string {
  return relativeLuminance(hex) > 0.179 ? "var(--color-v5-canvas)" : "var(--color-v5-print-surface)";
}

let endSvDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;

function applySvPointer(event: PointerEvent): void {
  const el = svEl.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  sat.value = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  val.value = 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  commitHsva();
}

function onSvPointerDown(event: PointerEvent): void {
  if (event.button !== 0 || isLocked.value || endSvDrag) return;
  const node = svEl.value;
  if (!node) return;
  const id = event.pointerId;
  const before = {
    h: hue.value,
    s: sat.value,
    v: val.value,
    a: alpha.value,
    lastValid: lastValid.value,
    draft: draft.value,
    model: model.value,
  };
  node.setPointerCapture?.(id);
  const move = (ev: PointerEvent) => {
    if (ev.pointerId === id) applySvPointer(ev);
  };
  const up = (ev: PointerEvent) => {
    if (ev.pointerId === id) endSvDrag?.("commit");
  };
  const cancel = (ev: PointerEvent) => {
    if (ev.pointerId === id) endSvDrag?.("cancel");
  };
  const lost = (ev: PointerEvent) => {
    if (ev.pointerId === id) endSvDrag?.("lost");
  };
  const escape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endSvDrag?.("cancel");
  };
  endSvDrag = (reason) => {
    endSvDrag = undefined;
    node.removeEventListener("pointermove", move);
    node.removeEventListener("pointerup", up);
    node.removeEventListener("pointercancel", cancel);
    node.removeEventListener("lostpointercapture", lost);
    window.removeEventListener("keydown", escape, true);
    if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
    if (reason === "cancel") {
      hue.value = before.h;
      sat.value = before.s;
      val.value = before.v;
      alpha.value = before.a;
      lastValid.value = before.lastValid;
      draft.value = before.draft;
      const restoreVal = before.model ?? before.draft;
      if (restoreVal !== (model.value ?? "")) {
        pendingHsvaEmit = restoreVal;
        model.value = restoreVal;
      }
    }
  };
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("lostpointercapture", lost);
  window.addEventListener("keydown", escape, true);
  node.focus({ preventScroll: true });
  applySvPointer(event);
}

function onSvKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || isLocked.value) return;
  const step = event.shiftKey ? 0.1 : 0.01;
  const delta: Record<string, readonly [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowDown: [0, -step],
    ArrowUp: [0, step],
  };
  const move = delta[event.key];
  if (!move) return;
  event.preventDefault();
  sat.value = Math.max(0, Math.min(1, sat.value + move[0]));
  val.value = Math.max(0, Math.min(1, val.value + move[1]));
  commitHsva();
}

onBeforeUnmount(() => {
  endSvDrag?.("lost");
});

function focus(): void {
  if (props.swatchesOnly) {
    tilesEl.value?.querySelector<HTMLButtonElement>('button.j3-color-field-swatch[tabindex="0"]')?.focus();
  } else {
    outerField.value?.focus();
  }
}

defineExpose<J3ColorFieldMethods>({ focus });
</script>

<template>
  <div
    class="j3-color-field"
    data-j3-cmp="J3ColorField"
    :data-j3-selectable="String(selectable)"
    v-bind="rootAttrs"
  >
    <div
      v-if="!swatchesOnly"
      class="j3-color-field-field"
      @input.capture="onOuterInputCapture"
      @compositionstart.capture="onOuterCompositionStart"
      @compositionend.capture="onOuterCompositionEnd"
    >
      <J3TextField
        ref="outerField"
        v-bind="controlAttrs"
        :model-value="draft"
        :label="field ? undefined : (label || 'Colour')"
        :placeholder="placeholder || '#rrggbb'"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :error="effectiveError"
        :selectable="selectable"
        @update:model-value="onOuterHexUpdate"
      >
        <template #prefix>
          <span
            :class="['j3-color-field-preview', { 'j3-color-field-preview--dark': previewDark }]"
            :style="{ backgroundColor: lastValid }"
            aria-hidden="true"
          />
        </template>
        <template #suffix>
          <J3Popover
            v-model:open="open"
            label="Colour picker"
            :disabled="isLocked"
            :selectable="selectable"
          >
            <template #trigger="{ toggle, open: popOpen }">
              <J3Button
                class="j3-color-field-open"
                variant="tertiary"
                aria-label="Open picker"
                :aria-expanded="String(popOpen)"
                :disabled="isLocked"
                :selectable="false"
                @click="toggle"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 16 16"
                  stroke="currentColor"
                  fill="none"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <path d="M2 14l1-4 7-7 3 3-7 7zM8 4l4 4M10 3l1-1a2 2 0 0 1 3 3l-1 1" />
                </svg>
              </J3Button>
            </template>

            <ColorFieldBoundary>
              <div class="j3-color-field-picker">
                <div
                  ref="svEl"
                  class="j3-color-field-sv"
                  :style="{ backgroundColor: `hsl(${hue} 100% 50%)` }"
                  tabindex="0"
                  role="slider"
                  aria-label="Saturation and value"
                  :aria-valuenow="Math.round(sat * 100)"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  :aria-valuetext="`${Math.round(sat * 100)}% saturation, ${Math.round(val * 100)}% value`"
                  :aria-readonly="readonly ? 'true' : undefined"
                  @pointerdown="onSvPointerDown"
                  @keydown="onSvKeydown"
                >
                  <i
                    class="j3-color-field-sv-thumb"
                    aria-hidden="true"
                    :style="{ '--_j3-sv-x': `${sat * 100}%`, '--_j3-sv-y': `${(1 - val) * 100}%` }"
                  />
                </div>
                <small class="j3-color-field-hint">← → Saturation · ↑ ↓ Value</small>
                <J3Range
                  label="Hue"
                  :model-value="hue"
                  :min="0"
                  :max="359"
                  :step="1"
                  :disabled="isDisabled"
                  :readonly="readonly"
                  :selectable="selectable"
                  @update:model-value="onHueUpdate"
                />
                <J3Range
                  label="Opacity (%)"
                  :model-value="alpha"
                  :min="0"
                  :max="100"
                  :step="1"
                  :disabled="isDisabled"
                  :readonly="readonly"
                  :selectable="selectable"
                  @update:model-value="onAlphaUpdate"
                />
                <div
                  class="j3-color-field-popover-hex"
                  @input.capture="onPopoverInputCapture"
                  @compositionstart.capture="onPopoverCompositionStart"
                  @compositionend.capture="onPopoverCompositionEnd"
                >
                  <J3TextField
                    label="Hex"
                    :model-value="draft"
                    :placeholder="placeholder || '#rrggbb'"
                    :disabled="isDisabled"
                    :readonly="readonly"
                    :error="effectiveError"
                    :selectable="selectable"
                    @update:model-value="onPopoverHexUpdate"
                  />
                </div>
              </div>
            </ColorFieldBoundary>
          </J3Popover>
        </template>
      </J3TextField>
    </div>

    <div
      ref="tilesEl"
      class="j3-color-field-swatches"
      role="radiogroup"
      :id="swatchesOnly ? swatchesId : undefined"
      :aria-labelledby="swatchesOnly && field ? field.labelId : undefined"
      :aria-label="swatchesOnly && field ? undefined : swatchesAriaLabel"
      :aria-describedby="swatchesOnly ? swatchesDescribedBy : undefined"
      :aria-invalid="swatchesOnly && (Boolean(props.error) || Boolean(field?.invalid)) ? 'true' : undefined"
      :aria-required="swatchesOnly && isRequired ? 'true' : undefined"
      :aria-disabled="swatchesOnly && isDisabled ? 'true' : undefined"
    >
      <J3Tooltip v-for="(swatch, index) in validColors" :key="swatch" :text="resolveSwatchName(swatch, names)">
        <button
          type="button"
          :class="['j3-color-field-swatch', { 'j3-color-field-swatch--dark': relativeLuminance(swatch) < 0.1 }]"
          :style="{ backgroundColor: swatch, color: swatchCheckColor(swatch) }"
          :disabled="isLocked"
          :aria-label="resolveSwatchName(swatch, names)"
          role="radio"
          :aria-checked="checkedIndex === index ? 'true' : 'false'"
          :tabindex="Math.max(0, checkedIndex) === index ? 0 : -1"
          @click="pickSwatch(swatch)"
          @keydown="onSwatchKeydown($event, index)"
        >
          <J3Icon v-if="checkedIndex === index" name="check" :size="16" />
        </button>
      </J3Tooltip>
    </div>

    <span v-if="swatchesOnly && error" :id="swatchesErrorId" class="j3-color-field-error" role="alert">
      <span aria-hidden="true">× </span>{{ error }}
    </span>
  </div>
</template>
