<script setup lang="ts">
import { computed, inject, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  normalizeCurrency,
  reconcileDiff,
  knownReconcileState,
  reconcileNote,
  resolveReconcileState,
  type J3ReconcileEvents,
  type J3ReconcileProps,
  type J3ReconcileRecord,
} from "../metadata/ledger";
import { J3_PRIVACY_KEY, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3Chip from "./J3Chip.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type {
  J3ReconcileEvents,
  J3ReconcileProps,
  J3ReconcileRecord,
  J3ReconcileState,
} from "../metadata/ledger";

const props = withDefaults(defineProps<J3ReconcileProps>(), {
  left: undefined,
  right: undefined,
  state: undefined,
  note: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3ReconcileEvents>();
const selectable = useSelectable("content", () => props.selectable);

const injectedPrivacy = inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ?? inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();
const isPrivacyMasked = computed(() => {
  if (injectedPrivacy !== null) return Boolean(injectedPrivacy.value);
  return Boolean(sessionPrivacy.value);
});

// A missing or unknown state reads as Unmatched, but the default note about receipts needs the app to say so.
const givenState = computed(() => knownReconcileState(props.state));
const shownState = computed(() => givenState.value ?? "unmatched");
const cfg = computed(() => resolveReconcileState(shownState.value));
const leftCurrency = computed(() => normalizeCurrency(props.left?.currency));
const rightCurrency = computed(() => normalizeCurrency(props.right?.currency));
const diff = computed(() => reconcileDiff(props.left, props.right));
const resolvedNote = computed(() => {
  if (isPrivacyMasked.value && props.note) {
    return "Details hidden in privacy mode.";
  }
  return givenState.value || props.note ? reconcileNote(givenState.value, props.note) : "";
});
const showFooter = computed(() => Boolean(props.note) || shownState.value !== "matched");
const stateAttr = computed<Record<string, string>>(() => ({ "data-state": shownState.value }));
const statusRoleAttr: Record<string, string> = { role: "status" };

function recordMeta(rec: J3ReconcileRecord): string {
  return [rec.party, rec.date, rec.account].filter(Boolean).join(" · ");
}
</script>

<template>
  <div
    v-if="loading"
    class="j3-reconcile j3-reconcile--loading"
    aria-busy="true"
    data-j3-cmp="J3Reconcile"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="selectable" />
  </div>
  <div
    v-else-if="error"
    class="j3-reconcile j3-reconcile--error"
    data-j3-cmp="J3Reconcile"
    :data-j3-selectable="String(selectable)"
  >
    <J3ErrorState
      title="Reconciliation error"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </div>
  <div
    v-else-if="!left && !right"
    class="j3-reconcile j3-reconcile--empty"
    data-j3-cmp="J3Reconcile"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">Nothing to reconcile</span>
      <small class="j3-fin-empty-cap">Select a wire and receipt to compare.</small>
    </div>
  </div>
  <div
    v-else
    :class="['j3-reconcile', cfg.cls]"
    v-bind="stateAttr"
    data-j3-cmp="J3Reconcile"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-reconcile-grid">
      <section v-if="left" class="j3-reconcile-side j3-reconcile-side--left">
        <div class="j3-reconcile-side-top">
          <span class="j3-reconcile-side-tag">{{ left.kind || "Wire" }}</span>
          <J3Chip v-if="left.ref" :label="left.ref" :selectable="selectable" />
        </div>
        <strong class="j3-reconcile-title">{{ left.title }}</strong>
        <small class="j3-reconcile-meta">{{ recordMeta(left) }}</small>
        <div class="j3-reconcile-amt">
          <J3Money
            :amount="left.amount"
            :currency="leftCurrency"
            size="list"
            kind="out"
            code
            :selectable="selectable"
          />
        </div>
      </section>
      <section v-else class="j3-reconcile-side j3-reconcile-side--left j3-reconcile-side--missing">
        <span class="j3-reconcile-side-tag">Outgoing wire</span>
        <strong>No linked record</strong>
        <small>Waiting for counterpart evidence</small>
      </section>

      <div class="j3-reconcile-bridge">
        <span class="j3-reconcile-line" aria-hidden="true" />
        <J3Status :state="cfg.st" :label="cfg.label" v-bind="statusRoleAttr" :selectable="selectable">
          <template #glyph><span aria-hidden="true">{{ cfg.glyph }}</span></template>
        </J3Status>
        <span class="j3-reconcile-line" aria-hidden="true" />
        <small v-if="diff !== null && diff !== 0" class="j3-reconcile-diff">
          Diff
          <J3Money
            :amount="diff"
            :currency="leftCurrency"
            size="row"
            :kind="diff > 0 ? 'in' : 'out'"
            signed
            :selectable="selectable"
          />
        </small>
      </div>

      <section v-if="right" class="j3-reconcile-side j3-reconcile-side--right">
        <div class="j3-reconcile-side-top">
          <span class="j3-reconcile-side-tag">{{ right.kind || "Receipt" }}</span>
          <J3Chip v-if="right.ref" :label="right.ref" :selectable="selectable" />
        </div>
        <strong class="j3-reconcile-title">{{ right.title }}</strong>
        <small class="j3-reconcile-meta">{{ recordMeta(right) }}</small>
        <div class="j3-reconcile-amt">
          <J3Money
            :amount="right.amount"
            :currency="rightCurrency"
            size="list"
            kind="in"
            code
            :selectable="selectable"
          />
        </div>
      </section>
      <section v-else class="j3-reconcile-side j3-reconcile-side--right j3-reconcile-side--missing">
        <span class="j3-reconcile-side-tag">Counterpart receipt</span>
        <strong>No linked record</strong>
        <small>Waiting for counterpart evidence</small>
      </section>
    </div>

    <div v-if="showFooter" class="j3-reconcile-foot">
      <small v-if="resolvedNote" class="j3-reconcile-note">{{ resolvedNote }}</small>
      <div class="j3-reconcile-actions">
        <J3Button v-if="shownState === 'matched'" variant="tertiary" :selectable="selectable" @click="emit('unlink')">Unlink</J3Button>
        <J3Button v-if="shownState === 'partial' || shownState === 'unmatched'" variant="secondary" :selectable="selectable" @click="emit('resolve')">Resolve</J3Button>
        <J3Button v-if="shownState === 'partial' && right" variant="primary" :selectable="selectable" @click="emit('confirm')">Confirm match</J3Button>
        <J3Button v-if="shownState === 'unmatched'" variant="primary" :selectable="selectable" @click="emit('resolve')">Find match</J3Button>
      </div>
    </div>
  </div>
</template>
