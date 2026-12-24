<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, useAttrs, useId, warn, watch, type FunctionalComponent } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { segmentedDefaults, type J3SegmentedEvents, type J3SegmentedItem, type J3SegmentedProps } from "../metadata/segmented";
import { useField, useFieldsetDisabled } from "../primitives/field";
import { optionDisabled, optionText, optionValue, SEGMENTED_CMP_KEY, useChoiceFocus } from "../primitives/options";
import { embeddedScroll } from "../primitives/scroll-bar";
import J3ScrollArea from "./J3ScrollArea.vue";

export type { J3SegmentedItem, J3SegmentedOption, J3SegmentedProps } from "../metadata/segmented";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3SegmentedProps>(), segmentedDefaults);
const emit = defineEmits<J3SegmentedEvents>();
const selectable = useSelectable("chrome", () => props.selectable);
const config = useJ3Config();
provide(embeddedScroll, true);
// Inside a J3Field the group takes the field's id, describing line, invalid, required and disabled state and the field's
// label names it; alone, label names it (#211: one control per J3Field). This is field-control.ts's wiring from #222,
// read from useField directly until #222 lands on v5, when the group moves to useFieldControl. The id comes from useId,
// so it hydrates unchanged.
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const attrs = useAttrs();
const own = useId();
const cmpName = inject(SEGMENTED_CMP_KEY, "J3Segmented");
onMounted(() => {
  if (!field?.value && !props.label && !attrs["aria-label"] && !attrs["aria-labelledby"]) {
    warn("J3Segmented: give it a label, an aria-label or aria-labelledby, or put it in a J3Field, so it has an accessible name.");
  }
});
const wiring = computed(() => {
  const scope = field?.value;
  return {
    id: scope?.id ?? (typeof attrs.id === "string" && attrs.id ? attrs.id : own),
    labelId: scope?.labelId,
    describedBy: [scope?.describedBy, attrs["aria-describedby"]].filter(Boolean).join(" ") || undefined,
    invalid: Boolean(scope?.invalid),
    required: Boolean(scope?.required),
    disabled: props.disabled || fieldsetDisabled.value || Boolean(scope?.disabled),
  };
});
// The track is the root: every attribute goes to it, with the wired id and description in place of the given ones.
const trackAttrs = computed(() => {
  const { id: _id, "aria-describedby": _described, "data-j3-cmp": _cmp, ...rest } = attrs;
  void _id; void _described; void _cmp;
  return rest;
});

const items = computed(() => props.items ?? []);
const isOff = (item: J3SegmentedItem) => wiring.value.disabled || optionDisabled(item);
const countOf = (item: J3SegmentedItem) => (typeof item === "object" && item !== null && item.count != null ? item.count : undefined);
const textOf = (item: J3SegmentedItem) => {
  const count = countOf(item);
  return count == null ? optionText(item) : `${optionText(item)} ${new Intl.NumberFormat(config.value.locale).format(count)}`;
};

// v1.38 draws the selection as one thumb under the segments that slides between them (measured, absolutely placed, so
// nothing reflows), and on a coarse pointer scrolls the intact control sideways in a J3ScrollArea. Both are measured
// after mount, so the server and the first client render match; until the thumb is placed the chosen segment fills.
const track = ref<HTMLElement>();
const thumb = ref<{ x: number; y: number; w: number; h: number } | null>(null);
const ready = ref(false);
const rows = ref(1);
const phone = ref(false);
let observer: ResizeObserver | undefined;
let direction: MutationObserver | undefined;
// The direction the thumb was last measured in.
let measured: string | undefined;
let frame: number | undefined;
let readyFrame: number | undefined;

function place(): void {
  const on = track.value?.querySelector<HTMLElement>(':scope > button[aria-checked="true"]');
  if (!on) { thumb.value = null; return; }
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = on;
  const old = thumb.value;
  if (!old || old.x !== x || old.y !== y || old.w !== w || old.h !== h) thumb.value = { x, y, w, h };
  if (!ready.value && readyFrame === undefined) readyFrame = requestAnimationFrame(() => { ready.value = true; });
}

// v1.38's balanced wrapping: when the segments do not fit, as many rows as the widest segment needs, the segments shared
// out evenly (3 → 1 + 1 + 1, 4 → 2 + 2, 5 → 3 + 2, 6 → 3 + 3), each row filling the width.
function measure(): void {
  const element = track.value;
  if (!element) return;
  measured = getComputedStyle(element).direction;
  const cells = [...element.querySelectorAll<HTMLElement>(":scope > button")];
  // The hidden bold copy stays at max-content even when its visible label has wrapped.
  const widths = cells.map(cell => {
    const text = cell.querySelector(".j3-segmented-text")!;
    return parseFloat(getComputedStyle(text, "::after").width) + 2 * parseFloat(getComputedStyle(cell).paddingLeft);
  });
  const total = widths.reduce((sum, width) => sum + width, 0);
  let count = 1;
  if (cells.length && total > element.clientWidth + 1) {
    const perRow = Math.max(1, Math.floor(element.clientWidth / Math.max(...widths)));
    count = Math.ceil(cells.length / perRow);
    if (Math.floor(cells.length / count) === 1) count = cells.length;
  }
  if (rows.value === count) place();
  else {
    rows.value = count;
    void nextTick(place);
  }
}

// Changing the row count resizes the observed track. Write only after observer delivery.
function scheduleMeasure() {
  if (!track.value || frame !== undefined) return;
  frame = requestAnimationFrame(() => {
    frame = undefined;
    measure();
  });
}

// A 2-in-1 can change its pointer while the group is mounted. The rail draws a new track, so a focused segment hands its
// focus to the same segment there, unless something else took focus meanwhile.
let pointer: MediaQueryList | undefined;
async function followPointer() {
  if (phone.value === pointer!.matches) return;
  const active = track.value?.ownerDocument.activeElement;
  const index = active && track.value!.contains(active)
    ? [...track.value!.querySelectorAll(":scope > button")].indexOf(active) : -1;
  const chosen = index < 0 ? undefined : items.value[index];
  phone.value = pointer!.matches;
  rows.value = 1;
  await nextTick();
  const root = track.value;
  if (chosen === undefined || !root) return;
  const { activeElement, body } = root.ownerDocument;
  if (!activeElement || activeElement === body) {
    // The page may have reordered the options for the new layout too.
    const now = items.value.findIndex(item => optionValue(item) === optionValue(chosen));
    root.querySelectorAll<HTMLElement>(":scope > button")[now]?.focus();
  }
}

onMounted(() => {
  pointer = window.matchMedia?.("(pointer: coarse)");
  phone.value = Boolean(pointer?.matches);
  pointer?.addEventListener?.("change", followPointer);
  observer = new ResizeObserver(scheduleMeasure);
  direction = new MutationObserver(records => {
    if (!track.value) return;
    // A dir attribute that turns automatic, or stops, changes what has to be watched.
    if (records.some(record => record.attributeName === "dir")) watchDirection();
    if (getComputedStyle(track.value).direction !== measured) scheduleMeasure();
  });
  observeTrack();
  void document.fonts?.ready.then(scheduleMeasure);
});
onBeforeUnmount(() => {
  pointer?.removeEventListener?.("change", followPointer);
  observer?.disconnect();
  direction?.disconnect();
  if (frame !== undefined) cancelAnimationFrame(frame);
  if (readyFrame !== undefined) cancelAnimationFrame(readyFrame);
});

// Inherited direction can move buttons without resizing the track. An automatic direction also follows its own text.
function watchDirection() {
  direction?.disconnect();
  for (let el: HTMLElement | null | undefined = track.value; el; el = el.parentElement) {
    const auto = el.matches('[dir="auto" i], bdi:not([dir])');
    direction?.observe(el, { attributeFilter: ["dir", "style", "class"], subtree: auto, childList: auto, characterData: auto });
  }
}

// The rail swaps the track for a new element. A segment can also change size while the track keeps its own.
function observeTrack() {
  observer?.disconnect();
  watchDirection();
  if (!track.value) return;
  observer?.observe(track.value);
  for (const button of track.value.querySelectorAll(":scope > button")) observer?.observe(button);
  scheduleMeasure();
}
watch(track, observeTrack);
watch(items, observeTrack, { deep: true, flush: "post" });
watch(() => props.modelValue, place, { flush: "post" });

/** Where a segment sits in the balanced rows: the start of a row and below the first row, as the data-first and data-next
 * markers the stylesheet reads (an attribute object, so the template stays within the typed attributes), and its share
 * of the width. */
const layout = computed(() => {
  const count = items.value.length;
  const base = Math.floor(count / rows.value);
  const long = count % rows.value;
  return items.value.map((_, index) => {
    const inLong = index < (base + 1) * long;
    const perRow = inLong ? base + 1 : base;
    const first = ((inLong ? index : index - (base + 1) * long) % perRow) === 0;
    const next = index >= (long ? base + 1 : base);
    const marks: Record<string, string> = {};
    if (first) marks["data-first"] = "true";
    if (next) marks["data-next"] = "true";
    return { marks, basis: rows.value > 1 ? `${100 / perRow}%` : undefined };
  });
});
/** The text again in data-text, which the label's ::after reads to reserve the bold width. */
const textAttrs = (item: J3SegmentedItem): Record<string, string> => ({ "data-text": textOf(item) });

function choose(item: J3SegmentedItem): void {
  if (!isOff(item)) emit("update:modelValue", optionValue(item));
}

const { focused, stop, onKeydown } = useChoiceFocus(track, items, isOff, () => props.modelValue, choose);

// Off a coarse pointer the track is the root; on one it sits in the rail. Bare renders its slot's one element and no
// element of its own, so the track is the component's root element.
const Bare: FunctionalComponent = (_, { slots }) => slots.default?.()[0];
</script>

<template>
  <component :is="phone ? J3ScrollArea : Bare" v-bind="phone ? { class: 'j3-segmented-rail', label: label || 'Choices', horizontal: true } : {}">
    <div
      v-bind="trackAttrs"
      :id="wiring.id"
      ref="track"
      :class="['j3-segmented', { 'j3-segmented--wrapped': rows > 1, 'j3-segmented--thumb': thumb, 'j3-segmented--ready': ready }]"
      role="radiogroup"
      :aria-label="wiring.labelId ? undefined : label || (attrs['aria-label'] as string | undefined)"
      :aria-labelledby="wiring.labelId ?? (attrs['aria-labelledby'] as string | undefined)"
      :aria-describedby="wiring.describedBy"
      :aria-invalid="wiring.invalid ? 'true' : undefined"
      :aria-disabled="wiring.disabled ? 'true' : undefined"
      :aria-required="wiring.required ? 'true' : undefined"
      :data-j3-cmp="cmpName"
      :data-j3-selectable="String(selectable)"
    >
      <span
        v-if="thumb"
        class="j3-segmented-thumb"
        aria-hidden="true"
        :style="{ width: `${thumb.w}px`, height: `${thumb.h}px`, transform: `translate(${thumb.x}px, ${thumb.y}px)` }"
      ></span>
      <button
        v-for="(item, index) in items"
        :key="optionValue(item)"
        type="button"
        class="j3-segmented-option"
        role="radio"
        :aria-checked="optionValue(item) === modelValue ? 'true' : 'false'"
        :disabled="isOff(item)"
        :tabindex="item === stop ? 0 : -1"
        @focus="focused = optionValue(item)"
        @blur="focused = undefined"
        v-bind="layout[index].marks"
        :style="layout[index].basis ? { flexBasis: layout[index].basis } : undefined"
        @click="choose(item)"
        @keydown="onKeydown($event, item)"
      >
        <span class="j3-segmented-label"><span class="j3-segmented-text" v-bind="textAttrs(item)">{{ textOf(item) }}</span></span>
      </button>
    </div>
  </component>
</template>
