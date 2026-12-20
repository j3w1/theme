<script setup lang="ts">
import { computed, getCurrentInstance, inject, ssrContextKey, useAttrs, useId, type CSSProperties } from "vue";
import { useSelectable } from "../config";
import {
  ensureBrandRenderer,
  getRegisteredMark,
  J3_MARKS_KEY,
  resolveBrandSvg,
  WHITE_ONLY_MARKS,
  type J3MarkInput,
} from "../icons/brands";
import {
  platformMarkDefaults,
  platformMarkSize,
  type J3PlatformMarkProps,
} from "../metadata/marks";
import J3Icon from "./J3Icon.vue";

defineOptions({ name: "J3PlatformMark", inheritAttrs: false });

export type { J3MarkInput, J3PlatformMarkProps };

const props = withDefaults(defineProps<J3PlatformMarkProps>(), platformMarkDefaults);
const appContext = getCurrentInstance()?.appContext;
ensureBrandRenderer(appContext);
const appMarksStore = inject(J3_MARKS_KEY, null);
const isSsr = inject(ssrContextKey, null) !== null;
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const uid = useId();

const rawName = computed(() => String(props.platform || props.name || "").trim());
const key = computed(() => rawName.value.toLowerCase());
const safeIdKey = computed(() => key.value.replace(/[^a-z0-9-]/g, "_") || "m");
// Read attrs via plain functions during render (never cached in computed) so dynamically added
// attributes and listeners forward reliably even when attrs starts empty on initial mount.
function getCallerLabel(): string | undefined {
  const al = attrs["aria-label"];
  return typeof al === "string" && al.trim() ? al.trim() : undefined;
}
function getCallerLabelledBy(): string | undefined {
  const alb = attrs["aria-labelledby"];
  return typeof alb === "string" && alb.trim() ? alb.trim() : undefined;
}
function isNamed(): boolean {
  return Boolean(rawName.value || getCallerLabel() || getCallerLabelledBy());
}
function getResolvedAriaLabel(): string | undefined {
  return getCallerLabel() ?? (getCallerLabelledBy() ? undefined : rawName.value || undefined);
}
function getPassthroughAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class" || k === "style" || k === "aria-label" || k === "aria-labelledby" || k === "role" || k === "aria-hidden") continue;
    out[k] = v;
  }
  return out;
}
const resolvedSize = computed(() => platformMarkSize(props.size));
const fallbackIconSize = computed(() => Math.max(1, Math.round((resolvedSize.value * 14) / 16)));

const registered = computed(() => getRegisteredMark(key.value, appMarksStore, appContext, isSsr));
const builtin = computed(() =>
  registered.value ? null : resolveBrandSvg(key.value, resolvedSize.value, props.brand, `j3-mark-${safeIdKey.value}-${uid}-`),
);
const isWhiteOnly = computed(() => WHITE_ONLY_MARKS.has(key.value));

const rootStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {};
  if (resolvedSize.value !== platformMarkDefaults.size) {
    const px = `${resolvedSize.value}px`;
    style.width = px;
    style.height = px;
    style.flexBasis = px;
  }
  const entry = registered.value;
  if (entry) {
    const mask = `url("${entry.url}")`;
    style.maskImage = mask;
    style.WebkitMaskImage = mask;
    style.maskRepeat = "no-repeat";
    style.maskPosition = "center";
    style.maskSize = "contain";
    if (props.brand) {
      style.color = entry.color;
      style.backgroundColor = entry.color;
    } else {
      style.backgroundColor = "currentColor";
    }
    style.opacity = "1";
    style.filter = "none";
    style.mixBlendMode = "normal";
  }
  return style;
});
</script>

<template>
  <span
    v-bind="getPassthroughAttrs()"
    :class="[
      'j3-platform-mark',
      {
        'j3-platform-mark--masked': Boolean(registered),
        'j3-platform-mark--brand': Boolean(brand || isWhiteOnly),
      },
      brand && (builtin || key === 'aliwangwang') ? `j3-platform-mark--brand-${key}` : undefined,
      attrs.class,
    ]"
    :role="isNamed() ? (typeof attrs.role === 'string' && attrs.role.trim() ? attrs.role : 'img') : undefined"
    :aria-label="getResolvedAriaLabel()"
    :aria-labelledby="getCallerLabelledBy()"
    :aria-hidden="isNamed() ? undefined : 'true'"
    :style="[rootStyle, attrs.style as CSSProperties]"
    data-j3-cmp="J3PlatformMark"
    :data-j3-selectable="String(selectable)"
  ><svg
      v-if="builtin"
      :width="builtin.width"
      :height="builtin.height"
      :viewBox="builtin.viewBox"
      :overflow="builtin.overflow"
      :class="builtin.isBrandClass ? 'j3-icon-brand' : undefined"
      :style="builtin.styleColor ? { color: builtin.styleColor } : undefined"
      :fill="builtin.fill"
      :fill-rule="builtin.fillRule"
      :stroke="builtin.stroke"
      :stroke-width="builtin.strokeWidth"
      :stroke-linecap="builtin.strokeLinecap"
      :stroke-linejoin="builtin.strokeLinejoin"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        v-if="builtin.plateRect"
        :x="builtin.plateRect.x"
        :y="builtin.plateRect.y"
        :width="builtin.plateRect.width"
        :height="builtin.plateRect.height"
        :rx="builtin.plateRect.rx"
        :fill="builtin.plateRect.fill"
      />
      <defs v-if="builtin.gradients.length">
        <linearGradient
          v-for="grad in builtin.gradients"
          :key="grad.id"
          :id="grad.id"
          :x1="grad.x1"
          :y1="grad.y1"
          :x2="grad.x2"
          :y2="grad.y2"
        >
          <stop
            v-for="[offset, color] in grad.stops"
            :key="offset"
            :offset="offset"
            :stop-color="color"
          />
        </linearGradient>
      </defs>
      <template v-if="builtin.cutMaskId">
        <defs>
          <mask :id="builtin.cutMaskId">
            <path
              v-for="(layer, index) in builtin.cutMaskPaths"
              :key="index"
              :d="layer.d"
              :transform="layer.transform"
              :fill="layer.fill"
              :fill-rule="layer.fillRule"
            />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          :mask="`url(#${builtin.cutMaskId})`"
          fill="currentColor"
        />
      </template>
      <template v-else>
        <path
          v-for="(layer, index) in builtin.paths"
          :key="index"
          :d="layer.d"
          :transform="layer.transform"
          :fill="layer.fill"
          :fill-rule="layer.fillRule"
        />
      </template>
    </svg><J3Icon
      v-else-if="!registered"
      name="grid"
      :size="fallbackIconSize"
    /></span>
</template>
