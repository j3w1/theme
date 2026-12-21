<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useSelectable } from "../config";
import {
  documentCardDefaults,
  type J3DocumentCardEvents,
  type J3DocumentCardProps,
  type J3DocumentCardSlots,
} from "../metadata/document-card";
import { J3Card, safeThumbSrc } from "../primitives/document-surface";
import J3Badge from "./J3Badge.vue";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3Icon from "./J3Icon.vue";
import J3Match from "./J3Match.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

defineOptions({ name: "J3DocumentCard" });

export type {
  J3DocumentCardEvents,
  J3DocumentCardProps,
  J3DocumentCardSlots,
  J3DocumentCardView,
} from "../metadata/document-card";

const props = withDefaults(defineProps<J3DocumentCardProps>(), documentCardDefaults);
const emit = defineEmits<J3DocumentCardEvents>();
defineSlots<J3DocumentCardSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);

// Redacted by default; reveal is press-and-hold only and never stays toggled on.
const revealing = ref(false);
function stopReveal(): void {
  revealing.value = false;
}

watch([() => props.redacted, () => props.loading, () => props.id, () => props.thumb], ([redacted, loading], [, , prevId, prevThumb]) => {
  if (!redacted || loading || props.id !== prevId || props.thumb !== prevThumb) {
    revealing.value = false;
  }
});
onBeforeUnmount(stopReveal);

const isSuperseded = computed(() => Boolean(props.supersededBy));
const isHidden = computed(() => Boolean(props.redacted) && !revealing.value);
const validThumb = computed(() => safeThumbSrc(props.thumb));
const kindIcon = computed(() => {
  if (props.type === "XLSX") return "sheet";
  if (props.type === "PDF") return "pdf";
  if (props.type === "TEXT") return "file";
  return "camera";
});
const metaLine = computed(() => [props.parties, props.date, props.account].filter(Boolean).join(" · "));
const showAmount = computed(() => typeof props.amount === "number" && Number.isFinite(props.amount) && props.amount > 0);
const selectLabel = computed(() => `Select ${props.title || "Document"}`);
const revealLabel = computed(() =>
  revealing.value ? "Showing thumbnail while held" : "Hold to reveal redacted thumbnail",
);

function onCardKeydown(event: KeyboardEvent): void {
  if (event.key === "Enter") {
    event.preventDefault();
    emit("open", props.id);
  } else if (event.key === " ") {
    event.preventDefault();
    emit("select", props.id);
  }
}

function onRevealPointerdown(event: PointerEvent): void {
  event.stopPropagation();
  (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  revealing.value = true;
}

function onRevealPointerup(event: PointerEvent): void {
  event.stopPropagation();
  stopReveal();
}

function onRevealKeydown(event: KeyboardEvent): void {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    revealing.value = true;
  }
}

function onRevealKeyup(event: KeyboardEvent): void {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    stopReveal();
  }
}
const cardBind = computed<Record<string, unknown>>(() => ({
  tabindex: 0,
  "aria-selected": props.selected ? "true" : "false",
  "data-j3-cmp": "J3DocumentCard",
  "data-j3-selectable": String(resolvedSelectable.value),
  onClick: () => emit("open", props.id),
  onKeydown: onCardKeydown,
}));

const revealBind = computed<Record<string, unknown>>(() => ({
  "aria-label": revealLabel.value,
  onPointerdown: onRevealPointerdown,
  onLostpointercapture: stopReveal,
  onPointerup: onRevealPointerup,
  onPointerleave: stopReveal,
  onPointercancel: stopReveal,
  onBlur: stopReveal,
  onKeydown: onRevealKeydown,
  onKeyup: onRevealKeyup,
  onClick: (event: MouseEvent) => event.stopPropagation(),
}));
</script>

<template>
  <J3Card
    v-if="loading"
    class="j3-doc-card j3-doc-card--loading"
    data-j3-cmp="J3DocumentCard"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="resolvedSelectable" />
  </J3Card>

  <J3Card
    v-else
    :class="[
      'j3-doc-card',
      `j3-doc-card--${view === 'list' ? 'list' : 'grid'}`,
      {
        'j3-doc-card--selected': selected,
        'j3-doc-card--active': active,
        'j3-doc-card--superseded': isSuperseded,
      },
    ]"
    :selectable="resolvedSelectable"
    v-bind="cardBind"
  >
    <div :class="['j3-doc-card-thumb', { 'j3-doc-card-thumb--redacted': isHidden }]">
      <img
        v-if="validThumb"
        :src="validThumb"
        :alt="title"
        loading="lazy"
        :class="['j3-doc-card-img', { 'j3-doc-card-img--blurred': isHidden }]"
        draggable="false"
      />
      <div v-else class="j3-doc-card-placeholder">
        <J3Icon :name="kindIcon" :size="24" :selectable="resolvedSelectable" />
      </div>

      <div class="j3-doc-card-check" @click.stop @keydown.stop>
        <J3Checkbox
          :model-value="Boolean(selected)"
          :label="selectLabel"
          :selectable="resolvedSelectable"
          @update:model-value="emit('select', id)"
        >
          <span class="j3-doc-card-sr">{{ selectLabel }}</span>
        </J3Checkbox>
      </div>

      <J3Badge class="j3-doc-card-type" :label="type" :selectable="resolvedSelectable" />

      <J3Button
        v-if="redacted"
        variant="secondary"
        :selectable="resolvedSelectable"
        :class="['j3-doc-card-redact', { 'j3-doc-card-redact--holding': revealing }]"
        v-bind="revealBind"
      >
        <J3Icon :name="revealing ? 'eye' : 'eye-off'" :size="14" :selectable="resolvedSelectable" />
      </J3Button>
    </div>

    <div class="j3-doc-card-body">
      <strong class="j3-doc-card-title">
        <J3Match v-if="query" :text="title" :query="query" :selectable="resolvedSelectable" />
        <template v-else>{{ title }}</template>
      </strong>

      <small v-if="metaLine" class="j3-doc-card-meta">
        <J3Match v-if="query" :text="metaLine" :query="query" :selectable="resolvedSelectable" />
        <template v-else>{{ metaLine }}</template>
      </small>

      <div v-if="showAmount" class="j3-doc-card-amount">
        <J3Money
          :amount="amount"
          :currency="currency || 'USD'"
          size="row"
          :kind="isSuperseded ? 'neutral' : 'balance'"
          code
          :disabled="isSuperseded"
          :selectable="resolvedSelectable"
        />
      </div>

      <div class="j3-doc-card-foot">
        <div v-if="isSuperseded" class="j3-doc-card-revision">
          <J3Status state="warning" label="Superseded" :selectable="resolvedSelectable" />
          <small>{{ supersededBy }}</small>
        </div>
        <J3Status v-else :state="status || 'ok'" :label="statusLabel || 'Verified'" :selectable="resolvedSelectable" />
      </div>
    </div>
  </J3Card>
</template>
