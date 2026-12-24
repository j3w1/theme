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
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  useModel,
  useTemplateRef,
  watch,
} from "vue";
import { useSelectable } from "../config";
import {
  alphaPercentToHex,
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
const emit = defineEmits<J3ColorFieldEvents>();
defineSlots<Record<never, never>>();

const instance = getCurrentInstance();
const rawAttrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const field = useField({ share: true });
const fieldsetDisabled = useFieldsetDisabled();
const ownId = useId();

const model = useModel(props, "modelValue");
const initialModel = props.modelValue;
const draft = ref(model.value ?? "");
const lastValid = ref("#000000");
const hasValidModel = ref(false);
const hue = ref(0);
const sat = ref(0);
const val = ref(0);
const alpha = ref(100);
const open = ref(false);
const outerComposing = ref(false);
const popoverComposing = ref(false);
let outerInputComposing = false;
let popoverInputComposing = false;
let pendingHexSeq = 0;

interface PendingHsva {
  seq: number;
  hex: string | undefined;
  h: number;
  s: number;
  v: number;
  a: number;
  draft: string;
  lastValid: string;
  hasValidModel: boolean;
}
let pendingHsvaSeq = 0;
let pendingHsva: PendingHsva | null = null;

const rootEl = useTemplateRef<HTMLDivElement>("rootEl");
const hiddenInput = useTemplateRef<HTMLInputElement>("hiddenInput");
const outerFieldEl = useTemplateRef<HTMLDivElement>("outerFieldEl");
const outerField = useTemplateRef<InstanceType<typeof J3TextField>>("outerField");
const swatchesValidityInput = useTemplateRef<HTMLInputElement>("swatchesValidityInput");
const tilesEl = useTemplateRef<HTMLDivElement>("tilesEl");
const svEl = useTemplateRef<HTMLDivElement>("svEl");

const isControlled = (): boolean => {
  const vnodeProps = instance?.vnode.props;
  return Boolean(vnodeProps && ("modelValue" in vnodeProps || "model-value" in vnodeProps));
};
const boundModel = computed(() => (isControlled() ? props.modelValue : model.value));

const isDisabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value?.disabled));
const isLocked = computed(() => isDisabled.value || props.readonly);
const isRequired = computed(() => props.required || Boolean(field?.value?.required));

const formName = computed(() => (typeof rawAttrs.name === "string" && rawAttrs.name ? rawAttrs.name : undefined));
const formAttr = computed(() => (typeof rawAttrs.form === "string" ? rawAttrs.form : undefined));

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawAttrs)) {
    if (key === "class" || key === "style" || key.startsWith("data-")) out[key] = value;
  }
  return out;
});

const HEX_INPUT_PATTERN = "#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?";

const controlAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawAttrs)) {
    if (key === "class" || key === "style" || key === "name" || key.startsWith("data-")) continue;
    out[key] = value;
  }
  out.pattern = !isComposing.value && !isDisabled.value && !props.readonly ? HEX_INPUT_PATTERN : undefined;
  return out;
});

const swatchesId = computed(() => {
  if (field?.value?.id) return field.value.id;
  return typeof rawAttrs.id === "string" && rawAttrs.id ? rawAttrs.id : ownId;
});
const swatchesErrorId = computed(() => `${swatchesId.value}-error`);
const swatchesDescribedBy = computed(() =>
  [field?.value?.describedBy, props.error ? swatchesErrorId.value : undefined, rawAttrs["aria-describedby"] as string | undefined]
    .filter(Boolean)
    .join(" ") || undefined,
);
const callerAriaLabelledBy = computed(() =>
  typeof rawAttrs["aria-labelledby"] === "string" && rawAttrs["aria-labelledby"] ? rawAttrs["aria-labelledby"] : undefined,
);
const callerAriaLabel = computed(() =>
  typeof rawAttrs["aria-label"] === "string" && rawAttrs["aria-label"] ? rawAttrs["aria-label"] : undefined,
);

function resetUnsetState(): void {
  draft.value = "";
  lastValid.value = "#000000";
  hasValidModel.value = false;
  hue.value = 0;
  sat.value = 0;
  val.value = 0;
  alpha.value = 100;
}

function syncFromHex(raw: string): void {
  draft.value = raw;
  if (!isValidHexColor(raw)) {
    hasValidModel.value = false;
    return;
  }
  const lower = raw.toLowerCase();
  lastValid.value = lower;
  hasValidModel.value = true;
  const hsva = hexToHsva(lower, hue.value);
  hue.value = hsva.h;
  sat.value = hsva.s;
  val.value = hsva.v;
  alpha.value = hsva.a;
}

watch(
  boundModel,
  (next) => {
    if (pendingHsva !== null && next === pendingHsva.hex) {
      const applied = pendingHsva;
      pendingHsva = null;
      hue.value = applied.h;
      sat.value = applied.s;
      val.value = applied.v;
      alpha.value = applied.a;
      draft.value = applied.draft;
      lastValid.value = applied.lastValid;
      hasValidModel.value = applied.hasValidModel;
      return;
    }
    pendingHsva = null;
    const incoming = next ?? "";
    if (!isValidHexColor(incoming)) {
      if (incoming === "") {
        resetUnsetState();
      } else {
        draft.value = incoming;
        hasValidModel.value = false;
      }
      return;
    }
    if (draft.value !== incoming || lastValid.value !== incoming.toLowerCase() || !hasValidModel.value) {
      syncFromHex(incoming);
    }
  },
  { immediate: true },
);

watch(isLocked, (locked) => {
  if (locked) {
    endSvDrag?.("lost");
    if (open.value) open.value = false;
    outerComposing.value = false;
    outerInputComposing = false;
    popoverComposing.value = false;
    popoverInputComposing = false;
  }
});

watch(
  () => props.swatchesOnly,
  (only) => {
    if (only) {
      endSvDrag?.("lost");
      open.value = false;
      outerComposing.value = false;
      outerInputComposing = false;
      popoverComposing.value = false;
      popoverInputComposing = false;
    }
  },
);

watch(
  [open, svEl],
  ([shown, el]) => {
    if (!shown) {
      endSvDrag?.("lost");
      popoverComposing.value = false;
      popoverInputComposing = false;
      return;
    }
    if (!el) {
      endSvDrag?.("lost");
      return;
    }
    void nextTick(() => {
      if (open.value && svEl.value) {
        svEl.value.focus({ preventScroll: true });
      }
    });
  },
  { flush: "post" },
);

const isDraftValid = computed(() => isValidHexColor(draft.value));
const isComposing = computed(() => outerComposing.value || popoverComposing.value);
const effectiveError = computed(() => {
  if (isComposing.value) return props.error;
  if (draft.value === "" && !hasValidModel.value && !isRequired.value) return props.error;
  return isDraftValid.value ? props.error : INVALID_HEX_MESSAGE;
});

const validColors = computed(() => (props.colors ?? DEFAULT_COLOR_SWATCHES).filter(isValidHexColor));
const checkedIndex = computed(() => {
  if (!hasValidModel.value && (props.swatchesOnly || draft.value === "")) return -1;
  const exact = validColors.value.findIndex((swatch) => swatch.toLowerCase() === lastValid.value);
  if (exact >= 0 || props.swatchesOnly) return exact;
  return validColors.value.findIndex((swatch) => {
    const lower = swatch.toLowerCase();
    return lastValid.value.length >= lower.length && lastValid.value.slice(0, lower.length) === lower;
  });
});
const committedFormValue = computed(() => {
  if (props.swatchesOnly) {
    return checkedIndex.value >= 0 ? validColors.value[checkedIndex.value].toLowerCase() : "";
  }
  return hasValidModel.value ? lastValid.value : "";
});
const previewDark = computed(() => relativeLuminance(lastValid.value) < 0.1);
const swatchesAriaLabel = computed(() => `${props.label || "Colour"} swatches`);

function outerInputEl(): HTMLInputElement | null {
  return outerFieldEl.value?.querySelector<HTMLInputElement>(
    ":scope > .j3-text-field > .j3-text-field-box > input.j3-text-field-input",
  ) ?? null;
}

const resetTick = ref(0);
watch(resetTick, () => {
  settleFinishedReset();
});

const optionalClearedGuard = computed(
  () => !props.swatchesOnly && !isRequired.value && !isComposing.value && hasValidModel.value && draft.value === "",
);
const outerRequired = computed(() => isRequired.value || optionalClearedGuard.value);

function syncHiddenGuard(guardActive: boolean): void {
  const hidden = hiddenInput.value;
  if (!hidden) return;
  hidden.readOnly = Boolean(props.readonly) || !guardActive;
  if (guardActive && !isDisabled.value && !props.readonly) {
    hidden.setAttribute("pattern", "$^");
  } else {
    hidden.removeAttribute("pattern");
  }
}

function syncNativeValidity(): void {
  const outer = outerInputEl();
  if (outer) {
    outer.required = outerRequired.value;
    if (isDisabled.value || props.readonly) {
      outer.setCustomValidity("");
    } else if (props.error) {
      outer.setCustomValidity(props.error);
    } else {
      outer.setCustomValidity("");
    }
  }
  syncHiddenGuard(false);
  const swValidity = swatchesValidityInput.value;
  if (swValidity) {
    if (isDisabled.value || props.readonly) {
      swValidity.setCustomValidity("");
    } else if (props.error) {
      swValidity.setCustomValidity(props.error);
    } else {
      swValidity.setCustomValidity("");
    }
  }
}

function formValueFor(target: string | undefined): string {
  const raw = target ?? "";
  if (!isValidHexColor(raw)) return "";
  const lower = raw.toLowerCase();
  if (props.swatchesOnly) {
    const exact = validColors.value.findIndex((swatch) => swatch.toLowerCase() === lower);
    return exact >= 0 ? validColors.value[exact].toLowerCase() : "";
  }
  return lower;
}

function setInputDefaultValue(input: HTMLInputElement | null, nextDefault: string): void {
  if (!input) return;
  const prev = input.value;
  input.defaultValue = nextDefault;
  if (input.value !== prev) input.value = prev;
}

function owningForm(): HTMLFormElement | null {
  if (formAttr.value === "") return null;
  const outer = outerInputEl();
  const controlForm = hiddenInput.value?.form ?? outer?.form ?? swatchesValidityInput.value?.form ?? null;
  if (formAttr.value) {
    if (controlForm && controlForm.id === formAttr.value) return controlForm;
    const root = rootEl.value?.getRootNode();
    if (root && "getElementById" in root) {
      const byId = (root as Document | ShadowRoot).getElementById(formAttr.value);
      return byId instanceof HTMLFormElement ? byId : null;
    }
    return null;
  }
  if (controlForm) return controlForm;
  if (hiddenInput.value || outer || swatchesValidityInput.value) return null;
  return rootEl.value?.closest("form") ?? null;
}

interface PendingReset {
  event: Event;
  timer: ReturnType<typeof setTimeout> | null;
  temporarilyClearedRequired: boolean;
  deferClearRequiredToBubble: boolean;
  bubbleCleanups: (() => void)[];
}

let resetRoot: Node | null = null;
let boundForm: HTMLFormElement | null = null;
let unmounted = false;
let pendingReset: PendingReset | null = null;
let resetMicrotaskQueued = false;
const handledSubmitEvents = new WeakSet<Event>();

function clearPendingReset(): void {
  const pending = pendingReset;
  if (!pending) return;
  pendingReset = null;
  if (pending.timer !== null) clearTimeout(pending.timer);
  for (const cleanup of pending.bubbleCleanups) cleanup();
}

function applyResetState(target: string | undefined): void {
  if (target === undefined || target === "") {
    resetUnsetState();
  } else {
    syncFromHex(target);
  }
}

function flushPendingReset(options?: { preserveOuterValue?: boolean }): boolean {
  const pending = pendingReset;
  if (!pending) return false;
  clearPendingReset();
  if (unmounted) return false;
  const outer = outerInputEl();
  const swValidity = swatchesValidityInput.value;
  const hidden = hiddenInput.value;
  if (pending.event.defaultPrevented) {
    if (!options?.preserveOuterValue && outer && outer.value !== draft.value) outer.value = draft.value;
    if (swValidity && swValidity.value !== committedFormValue.value) swValidity.value = committedFormValue.value;
    if (hidden && hidden.value !== committedFormValue.value) hidden.value = committedFormValue.value;
    syncNativeValidity();
    return false;
  }
  if (!isControlled()) {
    model.value = initialModel;
    applyResetState(initialModel);
    if (outer) {
      if (options?.preserveOuterValue) {
        setInputDefaultValue(outer, initialModel ?? "");
      } else {
        outer.defaultValue = initialModel ?? "";
        outer.value = draft.value;
      }
    }
    if (swValidity) {
      setInputDefaultValue(swValidity, committedFormValue.value);
      swValidity.value = committedFormValue.value;
    }
    if (hidden) {
      setInputDefaultValue(hidden, committedFormValue.value);
      hidden.value = committedFormValue.value;
    }
  } else {
    // Keep serialized form controls bound to the parent-accepted modelValue until the parent accepts.
    applyResetState(boundModel.value);
    if (outer) {
      if (options?.preserveOuterValue) {
        setInputDefaultValue(outer, boundModel.value ?? "");
      } else {
        outer.defaultValue = boundModel.value ?? "";
        outer.value = draft.value;
      }
    }
    if (swValidity) {
      setInputDefaultValue(swValidity, committedFormValue.value);
      swValidity.value = committedFormValue.value;
    }
    if (hidden) {
      setInputDefaultValue(hidden, committedFormValue.value);
      hidden.value = committedFormValue.value;
    }
    emit("update:modelValue", initialModel);
  }
  syncNativeValidity();
  bindResetTargets();
  return true;
}

function settleFinishedReset(options?: { preserveOuterValue?: boolean }): boolean {
  if (pendingReset && pendingReset.event.eventPhase === 0) {
    return flushPendingReset(options);
  }
  return false;
}

function flushPendingResetIfFinished(event: Event): void {
  if (pendingReset?.event !== event) return;
  if (event.eventPhase !== 0) return;
  flushPendingReset();
}

function syncDefaultValues(): void {
  const syncTarget = isControlled() ? boundModel.value : initialModel;
  const resetFormValue = formValueFor(syncTarget);
  setInputDefaultValue(outerInputEl(), syncTarget ?? "");
  setInputDefaultValue(swatchesValidityInput.value, resetFormValue);
  setInputDefaultValue(hiddenInput.value, resetFormValue);
}

function onFormResetCapture(event: Event): void {
  if (pendingReset?.event === event) return;
  const form = owningForm();
  if (!form || event.target !== form) return;
  settleFinishedReset();
  if (pendingReset) {
    const restoreReq = pendingReset.temporarilyClearedRequired;
    clearPendingReset();
    if (restoreReq) syncNativeValidity();
  }
  const outer = outerInputEl();
  const hidden = hiddenInput.value;
  if (event.defaultPrevented) {
    if (outer && outer.value !== draft.value) outer.value = draft.value;
    if (swatchesValidityInput.value && swatchesValidityInput.value.value !== committedFormValue.value) {
      swatchesValidityInput.value.value = committedFormValue.value;
    }
    if (hidden && hidden.value !== committedFormValue.value) hidden.value = committedFormValue.value;
    syncNativeValidity();
    bindResetTargets();
    return;
  }
  syncDefaultValues();
  const liveRoot = rootEl.value?.getRootNode() ?? null;
  const syncTarget = isControlled() ? boundModel.value : initialModel;
  let temporarilyClearedRequired = false;
  let deferClearRequiredToBubble = false;
  if (outer && hidden && !isRequired.value && outer.required && (syncTarget ?? "") === "") {
    const engineAlreadyReset = hidden.value === "" && committedFormValue.value !== "";
    if (engineAlreadyReset) {
      // Some DOM engines (e.g. happy-dom) clear input values before dispatching the reset event;
      // keep outer.required active until dispatch completes without cancellation so mid-dispatch
      // requestSubmit() stays natively blocked and accepted resets still clear outer.required.
      deferClearRequiredToBubble = true;
    } else {
      // Spec-compliant browsers reset hidden.value after reset dispatch completes; delegate to
      // the resettable hidden control ONLY during this empty-target reset so mid-dispatch and
      // cancelled submits stay natively blocked while accepted reset atomically clears both
      // FormData and patternMismatch.
      syncHiddenGuard(true);
      outer.required = false;
      temporarilyClearedRequired = true;
    }
  }
  const bubbleCleanups: (() => void)[] = [];
  const timer = setTimeout(() => flushPendingResetIfFinished(event), 0);
  const pending: PendingReset = {
    event,
    timer,
    temporarilyClearedRequired,
    deferClearRequiredToBubble,
    bubbleCleanups,
  };
  pendingReset = pending;
  const clearDeferredRequired = () => {
    if (!pending.deferClearRequiredToBubble) return;
    const outerEl = outerInputEl();
    if (outerEl) outerEl.required = false;
    pending.deferClearRequiredToBubble = false;
    pending.temporarilyClearedRequired = true;
  };
  const onTailCancelCheck = (ev: Event) => {
    if (pendingReset?.event !== ev) return;
    if (ev.defaultPrevented) {
      flushPendingReset();
      return;
    }
    const currentRoot = rootEl.value?.getRootNode() ?? null;
    const doc = rootEl.value?.ownerDocument ?? null;
    const targetForm = ev.target instanceof HTMLFormElement ? ev.target : null;
    const willReachRoot = currentRoot !== null && currentRoot !== form && !ev.cancelBubble;
    if (ev.currentTarget === form) {
      if (!willReachRoot) {
        clearDeferredRequired();
      }
      return;
    }
    if (ev.currentTarget === liveRoot) {
      const win = doc?.defaultView ?? null;
      const willReachWin = Boolean(win && currentRoot === doc && targetForm?.isConnected !== false && !ev.cancelBubble);
      if (willReachWin && win) {
        const onWinBubble = (winEv: Event) => {
          if (pendingReset?.event !== winEv) return;
          if (winEv.defaultPrevented) {
            flushPendingReset();
          } else {
            clearDeferredRequired();
          }
        };
        win.addEventListener("reset", onWinBubble, { once: true });
        pending.bubbleCleanups.push(() => win.removeEventListener("reset", onWinBubble));
      } else {
        clearDeferredRequired();
      }
    }
  };
  form.addEventListener("reset", onTailCancelCheck, { once: true });
  bubbleCleanups.push(() => form.removeEventListener("reset", onTailCancelCheck));
  if (liveRoot && liveRoot !== form) {
    liveRoot.addEventListener("reset", onTailCancelCheck, { once: true });
    bubbleCleanups.push(() => liveRoot.removeEventListener("reset", onTailCancelCheck));
  }
  if (!resetMicrotaskQueued) {
    resetMicrotaskQueued = true;
    queueMicrotask(() => {
      resetMicrotaskQueued = false;
      settleFinishedReset();
    });
  }
  // Schedule Vue's flush after the post-dispatch microtask so a caller's first nextTick() observes updates.
  resetTick.value += 1;
}

function onFormResetBubble(event: Event): void {
  if (pendingReset?.event !== event) return;
  if (event.defaultPrevented) {
    flushPendingReset();
  }
}

function onFormSubmitCapture(event: Event): void {
  if (handledSubmitEvents.has(event)) return;
  const form = owningForm();
  if (!form || event.target !== form) return;
  handledSubmitEvents.add(event);
  settleFinishedReset();
}

function unbindFormListeners(target: EventTarget | null): void {
  if (!target) return;
  target.removeEventListener("reset", onFormResetCapture, true);
  target.removeEventListener("reset", onFormResetBubble, false);
  target.removeEventListener("submit", onFormSubmitCapture, true);
}

function bindFormListeners(target: EventTarget | null): void {
  if (!target) return;
  target.addEventListener("reset", onFormResetCapture, true);
  target.addEventListener("reset", onFormResetBubble, false);
  target.addEventListener("submit", onFormSubmitCapture, true);
}

function bindResetTargets(): void {
  const nextRoot = rootEl.value?.getRootNode() ?? null;
  const nextForm = owningForm();
  if (nextRoot !== resetRoot) {
    if (resetRoot && resetRoot !== boundForm) unbindFormListeners(resetRoot);
    resetRoot = nextRoot;
    if (resetRoot && resetRoot !== boundForm) bindFormListeners(resetRoot);
  }
  if (nextForm !== boundForm) {
    if (boundForm && boundForm !== resetRoot) unbindFormListeners(boundForm);
    boundForm = nextForm;
    if (boundForm && boundForm !== resetRoot) bindFormListeners(boundForm);
  }
}

onMounted(() => {
  syncDefaultValues();
  syncNativeValidity();
  bindResetTargets();
});

watch(
  [() => props.error, () => props.swatchesOnly, isDisabled, () => props.readonly, isRequired, draft, isComposing, hasValidModel, boundModel, validColors, formAttr],
  () => {
    bindResetTargets();
    syncDefaultValues();
    syncNativeValidity();
  },
  { flush: "post" },
);

function commitHex(next: string): void {
  draft.value = next;
  if (!isValidHexColor(next)) {
    syncNativeValidity();
    return;
  }
  const lower = next.toLowerCase();
  if (!isControlled()) {
    model.value = next;
    lastValid.value = lower;
    hasValidModel.value = true;
    const hsva = hexToHsva(lower, hue.value);
    hue.value = hsva.h;
    sat.value = hsva.s;
    val.value = hsva.v;
    alpha.value = hsva.a;
    if (hiddenInput.value) hiddenInput.value.value = committedFormValue.value;
  } else {
    const seq = ++pendingHexSeq;
    emit("update:modelValue", next);
    if (boundModel.value !== next) {
      void nextTick(() => {
        if (pendingHexSeq === seq && boundModel.value !== next && draft.value === next) {
          draft.value = boundModel.value ?? "";
          syncNativeValidity();
        }
      });
    }
  }
  syncNativeValidity();
}

function commitHsva(
  nextH: number,
  nextS: number,
  nextV: number,
  nextA: number,
  options?: { preserveRgb?: boolean; preserveAlphaByte?: boolean },
): string {
  const includeAlpha = props.opacity || nextA !== 100 || lastValid.value.length === 9;
  const preservedAlpha = options?.preserveAlphaByte && lastValid.value.length === 9 ? lastValid.value.slice(7, 9) : undefined;
  const next =
    options?.preserveRgb && hasValidModel.value
      ? `${lastValid.value.slice(0, 7)}${includeAlpha ? alphaPercentToHex(nextA) : ""}`
      : hsvaToHex(nextH, nextS, nextV, nextA, includeAlpha, preservedAlpha);
  if (!isControlled()) {
    hue.value = nextH;
    sat.value = nextS;
    val.value = nextV;
    alpha.value = nextA;
    draft.value = next;
    lastValid.value = next;
    hasValidModel.value = true;
    model.value = next;
  } else if (next === (boundModel.value ?? "")) {
    hue.value = nextH;
    sat.value = nextS;
    val.value = nextV;
    alpha.value = nextA;
    draft.value = next;
    lastValid.value = next;
    hasValidModel.value = true;
    emit("update:modelValue", next);
  } else {
    const seq = ++pendingHsvaSeq;
    pendingHsva = {
      seq,
      hex: next,
      h: nextH,
      s: nextS,
      v: nextV,
      a: nextA,
      draft: next,
      lastValid: next,
      hasValidModel: true,
    };
    emit("update:modelValue", next);
    void nextTick(() => {
      if (pendingHsva?.seq === seq) pendingHsva = null;
    });
  }
  return next;
}

function onOuterInputCapture(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target !== outerInputEl()) return;
  const preSettleDraft = draft.value;
  const incomingValue = target.value;
  const settledAccepted = settleFinishedReset({ preserveOuterValue: true });
  outerInputComposing = Boolean((event as InputEvent).isComposing);
  if (outerInputComposing) outerComposing.value = true;
  const composingNow = outerComposing.value || outerInputComposing;
  if (settledAccepted && incomingValue === preSettleDraft && !isLocked.value && !composingNow) {
    commitHex(incomingValue);
  }
  const clearedGuardNow = !props.swatchesOnly && !isRequired.value && !composingNow && hasValidModel.value && target.value === "";
  target.required = isRequired.value || clearedGuardNow;
  syncHiddenGuard(false);
}

function onOuterCompositionStart(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target !== outerInputEl()) return;
  settleFinishedReset({ preserveOuterValue: true });
  outerComposing.value = true;
  syncNativeValidity();
}

function onOuterCompositionEnd(event: CompositionEvent): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target !== outerInputEl()) return;
  settleFinishedReset({ preserveOuterValue: true });
  outerComposing.value = false;
  outerInputComposing = false;
  if (!isLocked.value) commitHex(target.value);
}

function onOuterHexUpdate(next: string): void {
  if (isLocked.value) return;
  settleFinishedReset({ preserveOuterValue: true });
  if (outerComposing.value || outerInputComposing) {
    outerInputComposing = false;
    draft.value = next;
    syncNativeValidity();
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
  commitHsva(next, sat.value, val.value, alpha.value, { preserveAlphaByte: true });
}

function onAlphaUpdate(next: number): void {
  if (isLocked.value) return;
  commitHsva(hue.value, sat.value, val.value, next, { preserveRgb: true });
}

function pickSwatch(hex: string): void {
  if (isLocked.value) return;
  settleFinishedReset();
  if (!isControlled()) {
    model.value = hex;
    syncFromHex(hex);
  } else {
    if (boundModel.value === hex) syncFromHex(hex);
    emit("update:modelValue", hex);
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
  return relativeLuminance(hex) > 0.179 ? "var(--color-v5-canvas)" : "var(--color-v5-optical-white)";
}

let endSvDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;

function applySvPointer(event: PointerEvent): void {
  const el = svEl.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const nextS = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const nextV = 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  commitHsva(hue.value, nextS, nextV, alpha.value, { preserveAlphaByte: true });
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
    hasValidModel: hasValidModel.value,
    draft: draft.value,
    model: boundModel.value,
  };
  let emittedDuringDrag = false;
  node.setPointerCapture?.(id);
  const move = (ev: PointerEvent) => {
    if (ev.pointerId === id) {
      emittedDuringDrag = true;
      applySvPointer(ev);
    }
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
      if (!isControlled()) {
        hue.value = before.h;
        sat.value = before.s;
        val.value = before.v;
        alpha.value = before.a;
        lastValid.value = before.lastValid;
        hasValidModel.value = before.hasValidModel;
        draft.value = before.draft;
        model.value = before.model;
      } else if (emittedDuringDrag || before.model !== boundModel.value) {
        const seq = ++pendingHsvaSeq;
        pendingHsva = {
          seq,
          hex: before.model,
          h: before.h,
          s: before.s,
          v: before.v,
          a: before.a,
          draft: before.draft,
          lastValid: before.lastValid,
          hasValidModel: before.hasValidModel,
        };
        if (before.model === boundModel.value) {
          hue.value = before.h;
          sat.value = before.s;
          val.value = before.v;
          alpha.value = before.a;
          lastValid.value = before.lastValid;
          hasValidModel.value = before.hasValidModel;
          draft.value = before.draft;
        }
        emit("update:modelValue", before.model);
        void nextTick(() => {
          if (pendingHsva?.seq === seq) pendingHsva = null;
        });
      }
    }
  };
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("lostpointercapture", lost);
  window.addEventListener("keydown", escape, true);
  node.focus({ preventScroll: true });
  emittedDuringDrag = true;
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
  const nextS = Math.max(0, Math.min(1, sat.value + move[0]));
  const nextV = Math.max(0, Math.min(1, val.value + move[1]));
  commitHsva(hue.value, nextS, nextV, alpha.value, { preserveAlphaByte: true });
}

onBeforeUnmount(() => {
  unmounted = true;
  clearPendingReset();
  endSvDrag?.("lost");
  unbindFormListeners(resetRoot);
  if (boundForm && boundForm !== resetRoot) unbindFormListeners(boundForm);
  resetRoot = null;
  boundForm = null;
});

function focusSwatches(): void {
  tilesEl.value?.querySelector<HTMLButtonElement>('button.j3-color-field-swatch[tabindex="0"]')?.focus();
}

function focus(): void {
  if (props.swatchesOnly) {
    focusSwatches();
  } else {
    outerField.value?.focus();
  }
}

defineExpose<J3ColorFieldMethods>({ focus });
</script>

<template>
  <div
    ref="rootEl"
    class="j3-color-field"
    data-j3-cmp="J3ColorField"
    :data-j3-selectable="String(selectable)"
    v-bind="rootAttrs"
  >
    <div
      v-if="!swatchesOnly"
      ref="outerFieldEl"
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
        :required="outerRequired"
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
      :aria-labelledby="swatchesOnly ? (callerAriaLabelledBy ?? (callerAriaLabel ? undefined : field?.labelId)) : undefined"
      :aria-label="swatchesOnly ? (callerAriaLabelledBy ? undefined : (callerAriaLabel ?? (field ? undefined : swatchesAriaLabel))) : swatchesAriaLabel"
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
      <input
        v-if="swatchesOnly && (isRequired || Boolean(error))"
        ref="swatchesValidityInput"
        class="j3-color-field-validity"
        type="text"
        tabindex="-1"
        aria-hidden="true"
        :readonly="readonly"
        :form="formAttr"
        :disabled="isDisabled"
        :required="isRequired"
        :value="committedFormValue"
        @focus="focusSwatches"
      />
      <input
        ref="hiddenInput"
        class="j3-color-field-validity"
        type="text"
        tabindex="-1"
        aria-hidden="true"
        :name="formName"
        :form="formAttr"
        readonly
        :disabled="isDisabled"
        :value="committedFormValue"
        @focus="focus"
      />
    </div>

    <span v-if="swatchesOnly && error" :id="swatchesErrorId" class="j3-color-field-error" role="alert">
      <span aria-hidden="true">× </span>{{ error }}
    </span>
  </div>
</template>
