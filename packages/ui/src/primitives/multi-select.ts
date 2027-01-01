import { computed, onBeforeUnmount, ref, watch, type ComputedRef, type Ref } from "vue";

export type J3MultiSelectKey = string | number;

export interface UseMultiSelectOptions<K extends J3MultiSelectKey = J3MultiSelectKey> {
  /** Whether multi-select is active on this list (off by default). */
  enabled: () => boolean;
  /** Ordered keys of all currently visible/filtered items (full list for virtualized lists). */
  keys: () => readonly K[];
  /** Optional set of disabled keys skipped by range selection and Select all. */
  disabledKeys?: () => ReadonlySet<K>;
  /** Controlled selected keys (`v-model:selected`). When omitted, managed internally. */
  modelValue?: () => readonly K[] | undefined;
  /** Called whenever the selected key list changes. */
  onChange?: (next: K[]) => void;
  /** Optional guard controlling when keys absent from `keys()` are pruned (default true). */
  pruneWhen?: () => boolean;
  /** Long-press delay in milliseconds on touch/pen pointers (default 520). */
  longPressMs?: number;
}

export interface J3MultiSelectToggleOptions {
  shiftKey?: boolean;
}

export interface UseMultiSelectReturn<K extends J3MultiSelectKey = J3MultiSelectKey> {
  /** Currently selected visible keys. */
  selected: ComputedRef<readonly K[]>;
  /** Set form of `selected` for O(1) lookup. */
  selectedSet: ComputedRef<ReadonlySet<K>>;
  /** True while selection mode is active (all checkboxes visible; row click toggles). */
  selecting: Ref<boolean>;
  /** Enabled visible keys eligible for selection. */
  selectableKeys: ComputedRef<readonly K[]>;
  /** True when every enabled visible key is selected (and at least one exists). */
  allSelected: ComputedRef<boolean>;
  /** True when some, but not all, enabled visible keys are selected. */
  someSelected: ComputedRef<boolean>;
  /** Human-readable count label, e.g. `"3 selected"`. */
  countLabel: ComputedRef<string>;
  /** Polite screen-reader status announcement for `aria-live="polite"`. */
  announcement: Ref<string>;
  /** Returns whether `key` is currently selected. */
  isSelected: (key: K) => boolean;
  /** Enter selection mode without changing the current selection. */
  start: () => void;
  /** Toggle `key`, or extend a Shift range from the last anchor to `key`. */
  toggle: (key: K, options?: J3MultiSelectToggleOptions) => void;
  /** Select or clear all enabled visible keys. */
  toggleAll: (checked?: boolean) => void;
  /** Clear selection and exit selection mode (Escape / Done). */
  clear: () => void;
  /** Handle checkbox click (respects Shift+click range selection). */
  onCheckboxClick: (event: MouseEvent, key: K) => void;
  /** Handle checkbox keydown (handles Shift+Space range selection and Escape). */
  onCheckboxKeydown: (event: KeyboardEvent, key: K) => void;
  /** Handle row click: blocks synthetic click after long press, toggles when in selection mode. Returns true if handled. */
  onRowClick: (event: MouseEvent, key: K) => boolean;
  /** Handle row keydown: Escape exits selection mode; Space / Shift+Space toggles when row itself is focused. Returns true if handled. */
  onRowKeydown: (event: KeyboardEvent, key: K) => boolean;
  /** Handle container keydown for Escape to exit selection mode. Returns true if handled. */
  onContainerKeydown: (event: KeyboardEvent) => boolean;
  /** Strict-template-safe event bindings for J3Checkbox (`v-bind="ms.checkboxAttrs(key)"`). */
  checkboxAttrs: (key: K) => Record<string, unknown>;
  /** Strict-template-safe container keydown binding (`v-bind="ms.containerAttrs()"`). */
  containerAttrs: () => Record<string, unknown>;
  /** Start touch/pen long-press gesture on a row. */
  onRowPointerDown: (event: PointerEvent, key: K) => void;
  /** Cancel touch/pen long-press when pointer moves beyond 9 px or another pointer arrives. */
  onRowPointerMove: (event: PointerEvent) => void;
  /** Cancel any pending touch/pen long-press timer. */
  cancelHold: () => void;
  /** Suppress native context menu on touch/pen long-press while multi-select is enabled. */
  onRowContextMenu: (event: Event) => void;
  /** Consume the synthetic click that follows a touch/pen long-press. Returns true if consumed. */
  consumeLongPressClick: (event: MouseEvent, key: K) => boolean;
}

const DEFAULT_LONG_PRESS_MS = 520;
const LONG_PRESS_MOVE_LIMIT = 9;

function sameKeys<K extends J3MultiSelectKey>(a: readonly K[], b: readonly K[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function uniqueKeys<K extends J3MultiSelectKey>(list: readonly K[]): K[] {
  const seen = new Set<K>();
  const out: K[] = [];
  for (const key of list) {
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

function isInteractiveInput(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).closest !== "function") return false;
  return Boolean((target as HTMLElement).closest("input, textarea, select, [contenteditable='true']"));
}

function isNestedInteractive(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).closest !== "function") return false;
  return Boolean(
    (target as HTMLElement).closest(
      "button:not(.j3-row-action), a:not(.j3-row-action), input, textarea, select, label, [role='checkbox'], [role='button']:not(.j3-row-action), [contenteditable='true']",
    ),
  );
}

/**
 * Shared standard multi-select engine for j3w1/theme listing components (D-100).
 * Off by default; handles hidden-until-hover/selection-mode state, Shift ranges
 * (mouse and keyboard across full/virtualized item lists), touch/pen long press,
 * Escape/Done exit, filtered "Select all", pruning hidden rows on filter change,
 * and polite screen-reader count announcements.
 */
export function useMultiSelect<K extends J3MultiSelectKey = J3MultiSelectKey>(
  options: UseMultiSelectOptions<K>,
): UseMultiSelectReturn<K> {
  const longPressMs = options.longPressMs ?? DEFAULT_LONG_PRESS_MS;

  const internalSelected = ref<K[]>(uniqueKeys(options.modelValue?.() ?? [])) as Ref<K[]>;

  const visibleKeys = computed<readonly K[]>(() => options.keys());
  const visibleKeySet = computed<ReadonlySet<K>>(() => new Set(visibleKeys.value));
  const disabledSet = computed<ReadonlySet<K>>(() => options.disabledKeys?.() ?? new Set<K>());
  const shouldPrune = computed(() => (options.pruneWhen ? options.pruneWhen() : true));

  const selectableKeys = computed<readonly K[]>(() =>
    visibleKeys.value.filter((key) => !disabledSet.value.has(key)),
  );

  // Never silently include keys absent from the current visible/filtered list when pruning is active.
  const selected = computed<readonly K[]>(() => {
    if (!options.enabled()) return [];
    const disabled = disabledSet.value;
    if (!shouldPrune.value) {
      return internalSelected.value.filter((key) => !disabled.has(key));
    }
    const allowed = visibleKeySet.value;
    return internalSelected.value.filter((key) => allowed.has(key) && !disabled.has(key));
  });

  const selectedSet = computed<ReadonlySet<K>>(() => new Set(selected.value));

  const selecting = ref<boolean>(Boolean(options.enabled() && selected.value.length > 0));
  const anchorKey = ref<K | null>(null) as Ref<K | null>;
  let shiftBase = new Set<K>();
  const announcement = ref("");
  let skipNextCheckboxClickKey: K | null = null;

  const allSelected = computed(
    () => selectableKeys.value.length > 0 && selectableKeys.value.every((key) => selectedSet.value.has(key)),
  );

  const someSelected = computed(() => {
    if (!selectableKeys.value.length) return false;
    let count = 0;
    for (const key of selectableKeys.value) {
      if (selectedSet.value.has(key)) count += 1;
    }
    return count > 0 && count < selectableKeys.value.length;
  });

  const countLabel = computed(() => `${selected.value.length} selected`);

  function announce(text: string): void {
    announcement.value = text;
  }

  function commit(next: K[], silent = false): void {
    const clean = uniqueKeys(next).filter((key) => visibleKeySet.value.has(key) && !disabledSet.value.has(key));
    internalSelected.value = clean;
    options.onChange?.(clean);
    if (!silent) {
      announce(clean.length === 0 ? "0 selected" : `${clean.length} selected`);
    }
  }

  // Keep selecting and visible-key pruning in sync when enabled/keys/controlled model change.
  watch(
    () => options.enabled(),
    (on) => {
      if (!on) {
        cancelHold();
        selecting.value = false;
        anchorKey.value = null;
        shiftBase = new Set();
        announcement.value = "";
      } else if (selected.value.length > 0) {
        selecting.value = true;
      }
    },
  );

  watch(
    [visibleKeys, disabledSet, shouldPrune],
    () => {
      if (!options.enabled() || !shouldPrune.value) return;
      const allowed = visibleKeySet.value;
      const disabled = disabledSet.value;
      if (anchorKey.value !== null && (!allowed.has(anchorKey.value) || disabled.has(anchorKey.value))) {
        anchorKey.value = null;
        shiftBase = new Set();
      }
      const raw = internalSelected.value;
      const pruned = raw.filter((key) => allowed.has(key) && !disabled.has(key));
      if (!sameKeys(raw, pruned)) {
        internalSelected.value = pruned;
        options.onChange?.(pruned);
        if (selecting.value) {
          announce(`${pruned.length} selected`);
        }
      }
    },
  );

  watch(
    () => options.modelValue?.(),
    (next) => {
      if (!Array.isArray(next)) return;
      const clean = uniqueKeys(next);
      if (!sameKeys(internalSelected.value, clean)) {
        internalSelected.value = clean;
      }
      if (options.enabled() && clean.length > 0 && !selecting.value) {
        selecting.value = true;
      }
    },
    { deep: true },
  );

  function isSelected(key: K): boolean {
    return selectedSet.value.has(key);
  }

  function start(): void {
    if (!options.enabled()) return;
    selecting.value = true;
  }

  function toggle(key: K, toggleOptions?: J3MultiSelectToggleOptions): void {
    if (!options.enabled() || disabledSet.value.has(key) || !visibleKeySet.value.has(key)) return;
    selecting.value = true;

    const all = visibleKeys.value;
    if (toggleOptions?.shiftKey && anchorKey.value !== null) {
      const anchorIdx = all.indexOf(anchorKey.value);
      const targetIdx = all.indexOf(key);
      if (anchorIdx >= 0 && targetIdx >= 0) {
        const lo = Math.min(anchorIdx, targetIdx);
        const hi = Math.max(anchorIdx, targetIdx);
        const nextSet = new Set<K>(shiftBase.size ? shiftBase : selected.value);
        for (let i = lo; i <= hi; i += 1) {
          const candidate = all[i]!;
          if (!disabledSet.value.has(candidate)) {
            nextSet.add(candidate);
          }
        }
        const ordered = all.filter((k) => nextSet.has(k));
        commit(ordered);
        return;
      }
    }

    const nextSet = new Set<K>(selected.value);
    if (nextSet.has(key)) nextSet.delete(key);
    else nextSet.add(key);
    anchorKey.value = key;
    shiftBase = new Set<K>(nextSet);
    const ordered = all.filter((k) => nextSet.has(k));
    commit(ordered);
  }

  function toggleAll(checked?: boolean): void {
    if (!options.enabled()) return;
    const want = checked ?? !allSelected.value;
    selecting.value = true;
    if (want) {
      const next = [...selectableKeys.value];
      anchorKey.value = next.length ? next[next.length - 1]! : null;
      shiftBase = new Set<K>(next);
      commit(next);
    } else {
      anchorKey.value = null;
      shiftBase = new Set<K>();
      commit([]);
    }
  }

  function clear(): void {
    cancelHold();
    const hadSelection = selected.value.length > 0 || selecting.value;
    const hadInternal = internalSelected.value.length > 0;
    selecting.value = false;
    anchorKey.value = null;
    shiftBase = new Set<K>();
    internalSelected.value = [];
    if (hadInternal) {
      options.onChange?.([]);
    }
    if (hadSelection) {
      announce("Selection cleared");
    }
  }

  // Touch/pen long-press state (modeled on Vault.vue holdGesture).
  let holdDown: { pointer: number; x: number; y: number; key: K } | undefined;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let consumedHoldKey: K | null = null;
  let touchPointerActive = false;

  function cancelHold(): void {
    if (holdTimer !== undefined) {
      clearTimeout(holdTimer);
      holdTimer = undefined;
    }
    holdDown = undefined;
    touchPointerActive = false;
  }

  function onRowPointerDown(event: PointerEvent, key: K): void {
    cancelHold();
    consumedHoldKey = null;
    if (!options.enabled() || disabledSet.value.has(key)) return;
    if (event.pointerType === "mouse" || !event.isPrimary || event.button !== 0) return;
    touchPointerActive = true;
    if (selecting.value) return;
    holdDown = { pointer: event.pointerId, x: event.clientX, y: event.clientY, key };
    holdTimer = setTimeout(() => {
      if (!holdDown) return;
      const targetKey = holdDown.key;
      consumedHoldKey = targetKey;
      holdDown = undefined;
      holdTimer = undefined;
      toggle(targetKey, { shiftKey: false });
    }, longPressMs);
  }

  function onRowPointerMove(event: PointerEvent): void {
    if (!holdDown) return;
    if (
      event.pointerId !== holdDown.pointer ||
      Math.hypot(event.clientX - holdDown.x, event.clientY - holdDown.y) > LONG_PRESS_MOVE_LIMIT
    ) {
      cancelHold();
    }
  }

  function onRowContextMenu(event: Event): void {
    if (!options.enabled()) return;
    const pointerType = (event as PointerEvent).pointerType;
    if (touchPointerActive || pointerType === "touch" || pointerType === "pen") {
      event.preventDefault();
    }
  }

  function consumeLongPressClick(event: MouseEvent, key: K): boolean {
    const handled = consumedHoldKey === key && event.detail !== 0;
    consumedHoldKey = null;
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
    return handled;
  }

  function onCheckboxClick(event: MouseEvent, key: K): void {
    if (!options.enabled()) return;
    event.stopPropagation();
    if (skipNextCheckboxClickKey === key) {
      skipNextCheckboxClickKey = null;
      return;
    }
    toggle(key, { shiftKey: event.shiftKey });
  }

  function onCheckboxKeydown(event: KeyboardEvent, key: K): void {
    if (!options.enabled()) return;
    if (event.key === "Escape" && selecting.value) {
      event.preventDefault();
      event.stopPropagation();
      clear();
      return;
    }
    if ((event.key === " " || event.code === "Space") && event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        skipNextCheckboxClickKey = key;
        toggle(key, { shiftKey: true });
        // Clear guard on next tick in case browser does not emit synthetic click.
        queueMicrotask(() => {
          if (skipNextCheckboxClickKey === key) skipNextCheckboxClickKey = null;
        });
      }
    }
  }

  function onRowClick(event: MouseEvent, key: K): boolean {
    if (!options.enabled()) return false;
    if (consumeLongPressClick(event, key)) return true;
    if (!selecting.value) return false;
    if (isNestedInteractive(event.target)) return false;
    event.preventDefault();
    toggle(key, { shiftKey: event.shiftKey });
    return true;
  }

  function onRowKeydown(event: KeyboardEvent, key: K): boolean {
    if (!options.enabled()) return false;
    if (event.key === "Escape" && selecting.value) {
      event.preventDefault();
      event.stopPropagation();
      clear();
      return true;
    }
    if ((event.key === " " || event.code === "Space") && !isInteractiveInput(event.target)) {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[role="checkbox"]')) {
        onCheckboxKeydown(event, key);
        return event.shiftKey;
      }
      if (selecting.value || event.shiftKey) {
        if (target?.closest?.("button:not(.j3-row-action), a:not(.j3-row-action)")) return false;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) toggle(key, { shiftKey: event.shiftKey });
        return true;
      }
    }
    return false;
  }

  function onContainerKeydown(event: KeyboardEvent): boolean {
    if (!options.enabled()) return false;
    if (event.key === "Escape" && selecting.value) {
      event.preventDefault();
      event.stopPropagation();
      clear();
      return true;
    }
    return false;
  }

  function checkboxAttrs(key: K): Record<string, unknown> {
    return {
      onClick: (event: MouseEvent) => onCheckboxClick(event, key),
      onKeydownCapture: (event: KeyboardEvent) => onCheckboxKeydown(event, key),
    };
  }

  function containerAttrs(): Record<string, unknown> {
    return {
      onKeydown: onContainerKeydown,
    };
  }

  onBeforeUnmount(cancelHold);

  return {
    selected,
    selectedSet,
    selecting,
    selectableKeys,
    allSelected,
    someSelected,
    countLabel,
    announcement,
    isSelected,
    start,
    toggle,
    toggleAll,
    clear,
    onCheckboxClick,
    onCheckboxKeydown,
    onRowClick,
    onRowKeydown,
    onContainerKeydown,
    checkboxAttrs,
    containerAttrs,
    onRowPointerDown,
    onRowPointerMove,
    cancelHold,
    onRowContextMenu,
    consumeLongPressClick,
  };
}
