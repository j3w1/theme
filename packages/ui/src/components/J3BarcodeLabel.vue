<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { barcodeDefaults, type J3BarcodeLabelEvents, type J3BarcodeLabelProps } from "../metadata/barcode";
import { textOf } from "../metadata/text";
import {
  DEFAULT_LABEL_SETTINGS,
  checkDpi,
  drawLabel,
  labelSVG,
  loadLogo,
  pngWithDpi,
  type J3BarcodeLoadedLogo,
  type J3BarcodeRenderResult,
} from "../primitives/barcode";

export type {
  J3BarcodeLabelEvents,
  J3BarcodeLabelMethods,
  J3BarcodeLabelProps,
} from "../metadata/barcode";
export type {
  J3BarcodeErrorCode,
  J3BarcodeGeometry,
  J3BarcodeLabelKind,
  J3BarcodeLanguage,
  J3BarcodeLogoSource,
  J3BarcodeRenderResult,
  J3BarcodeSymbology,
} from "../primitives/barcode";

const props = withDefaults(defineProps<J3BarcodeLabelProps>(), barcodeDefaults);
const emit = defineEmits<J3BarcodeLabelEvents>();

const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const canvas = ref<HTMLCanvasElement | null>(null);
const error = ref("");
const size = ref<J3BarcodeRenderResult | null>(null);

let logoImage: J3BarcodeLoadedLogo | null = null;
let logoSrc: unknown = null;
let renderSeq = 0;

const kindDefaults = computed(() =>
  props.kind === "mark" ? DEFAULT_LABEL_SETTINGS.mark : DEFAULT_LABEL_SETTINGS.barcode,
);
const effectiveWidthMm = computed(() => props.widthMm || kindDefaults.value.widthMm);
const effectiveHeightMm = computed(() => props.heightMm || kindDefaults.value.heightMm);
const shownWidth = computed(() => props.displayWidth || (props.kind === "mark" ? 420 : 236));
const ariaLabel = computed(() =>
  props.label || (props.kind === "mark" ? `Carton mark ${props.code}` : `Barcode label ${props.code}`),
);
const metaText = computed(() => {
  if (!size.value) return "";
  const locale = config.value.locale;
  return `${effectiveWidthMm.value} × ${effectiveHeightMm.value} mm · ${textOf(props.dpi, locale)} dpi · `
    + `${textOf(size.value.width, locale)} × ${textOf(size.value.height, locale)} px`;
});
const srcPrintAttrs: Record<string, string> = { "data-print-content": "barcode" };
const figurePrintAttrs = computed<Record<string, string>>(() => ({ "data-print-content": props.kind }));

async function render(): Promise<void> {
  const seq = ++renderSeq;
  if (props.src) {
    size.value = null;
    error.value = "";
    return;
  }
  if (!canvas.value) return;
  try {
    checkDpi(props.dpi ?? 300);
    if (props.logo !== logoSrc) {
      logoSrc = props.logo;
      logoImage = null;
      const loaded = await loadLogo(props.logo);
      if (seq !== renderSeq || props.src || !canvas.value) return;
      logoImage = loaded;
    }
    // Keep the export independent of the host page's inherited text metrics.
    const print = document.createElement("canvas");
    try {
      const result = drawLabel(print, props, logoImage);
      const target = canvas.value;
      if (!target) return;
      target.width = print.width;
      target.height = print.height;
      target.getContext("2d")?.drawImage(print, 0, 0);
      size.value = result;
      error.value = "";
      emit("render", result);
    } finally {
      print.width = 0;
      print.height = 0;
    }
  } catch (err) {
    if (seq !== renderSeq) return;
    logoSrc = undefined;
    logoImage = null;
    size.value = null;
    if (canvas.value) {
      canvas.value.width = 0;
      canvas.value.height = 0;
    }
    const message = err instanceof Error ? err.message : String(err);
    error.value = message;
    emit("error", message);
  }
}

onMounted(() => {
  if (document.fonts?.ready) {
    void document.fonts.ready.then(render);
  } else {
    void render();
  }
});

watch(
  () => [
    props.kind,
    props.code,
    props.pattern,
    props.name,
    props.category,
    props.website,
    props.destination,
    props.symbology,
    props.widthMm,
    props.heightMm,
    props.textScale,
    props.language,
    props.dpi,
    props.logo,
    props.src,
  ],
  () => {
    void nextTick(render);
  },
);

async function toBlob(): Promise<Blob | null> {
  const dpi = checkDpi(props.dpi ?? 300);
  const c = canvas.value;
  if (!c || props.src || error.value || !c.width || !c.height) return null;
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, "image/png"));
  return pngWithDpi(blob, dpi);
}

function toSVG(): string {
  checkDpi(props.dpi ?? 300);
  return labelSVG(props, logoImage);
}

defineExpose({ canvas, render, toBlob, toSVG });
</script>

<template>
  <img
    v-if="src"
    :src="src"
    :alt="label || 'Barcode'"
    class="j3-print-label"
    v-bind="srcPrintAttrs"
    data-j3-cmp="J3BarcodeLabel"
    :data-j3-selectable="String(selectable)"
  />
  <figure
    v-else
    :class="['j3-barcode-label', { 'j3-barcode-label--mark': kind === 'mark', 'j3-barcode-label--failed': Boolean(error) }]"
    v-bind="figurePrintAttrs"
    data-j3-cmp="J3BarcodeLabel"
    :data-j3-selectable="String(selectable)"
    :style="{ '--print-w': `${effectiveWidthMm}mm`, '--print-h': `${effectiveHeightMm}mm` }"
  >
    <canvas
      ref="canvas"
      role="img"
      :aria-label="ariaLabel"
      :style="{ width: `${shownWidth}px`, display: error ? 'none' : undefined }"
    />
    <figcaption v-if="error" class="j3-barcode-error" role="alert">{{ error }}</figcaption>
    <figcaption v-else-if="size" class="j3-barcode-meta">{{ metaText }}</figcaption>
  </figure>
</template>
