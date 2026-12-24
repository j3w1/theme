import { computed, h, inject, nextTick, onMounted, onUnmounted, ref, toRaw, watch } from "vue";
import { matches, matchRuns } from "../metadata/display";
import type { J3SelectItem, J3SelectProps, J3SelectValue } from "../metadata/select";
import { rovingTarget } from "./options";
import { headOf } from "./popup";

function describe(item: J3SelectItem) {
  const option = typeof item === "object" ? item : undefined;
  const text = option?.label ?? option?.title ?? option?.name ?? String(item);
  return {
    item, text, value: option?.value ?? option?.id ?? option?.key ?? (typeof item === "number" ? item : text),
    divider: item === "-" || option?.divider, disabled: option?.disabled,
    count: option?.count,
    keys: option?.keys ?? option?.keycap?.split(" "),
  };
}
type Row = ReturnType<typeof describe>;

// Selection policy stays with the caller. The popup owns dismissal, initial focus and focus return.
export function useChooser(
  props: Pick<J3SelectProps, "options" | "searchable" | "open">,
  disabled: () => boolean,
  selected: (value: J3SelectValue) => boolean,
  updateOpen: (value: boolean) => void,
) {
  const own = ref(false);
  const open = computed(() => !disabled() && (props.open ?? own.value));
  function setOpen(value: boolean) {
    if (value && disabled()) return;
    own.value = value;
    updateOpen(value);
  }
  watch(disabled, off => {
    if (off && (props.open ?? own.value)) setOpen(false);
  });
  // In the docs' specimen mode the list is a picture in the page: it is never a sheet and never takes focus.
  const specimen = inject<boolean>("j3-specimen", false);
  const coarse = ref(false);
  onMounted(() => {
    if (typeof matchMedia !== "function") return;
    const media = matchMedia("(pointer: coarse)");
    const sync = () => { coarse.value = media.matches && !specimen; };
    sync();
    media.addEventListener("change", sync);
    onUnmounted(() => media.removeEventListener("change", sync));
  });
  const searchable = computed(() => props.searchable || (coarse.value && (props.options?.length ?? 0) >= 5));
  const query = ref("");
  const filter = ref<HTMLInputElement | null>(null);
  const list = ref<HTMLElement | null>(null);
  const cursor = ref(0);
  const options = computed(() => (props.options ?? []).map(describe));
  const rows = computed(() => {
    if (!query.value.trim()) return options.value;
    const choices = options.value.filter(row => !row.divider);
    const direct = choices.filter(row => matches(row.text, query.value));
    return direct.length ? direct : choices.filter(row => matches(row.text, query.value, true));
  });
  const enabled = computed(() => rows.value.filter(row => !row.divider && !row.disabled));
  const current = computed(() => enabled.value[cursor.value] ?? enabled.value[0]);
  const hasOptions = computed(() => rows.value.some(row => !row.divider));
  // Object-valued options keep one DOM row per value object, so an insertion or removal before a
  // focused option never hands that option's button to another value.
  const objectKeys = new WeakMap<object, number>();
  let nextObjectKey = 0;
  function rowKey(row: Row, index: number) {
    if (row.divider) return index;
    if (typeof row.value !== "object" || row.value === null) return typeof row.value + row.value;
    const value = toRaw(row.value) as object;
    let key = objectKeys.get(value);
    if (key === undefined) objectKeys.set(value, key = ++nextObjectKey);
    return "object" + key;
  }

  const chosen = (row: Row) => selected(toRaw(row.value));
  const highlight = (value: string | number) => matchRuns(value, query.value)
    .map(run => run.marked ? h("mark", { class: "j3-match" }, run.text) : run.text);

  let prefix = "";
  let lastKey = 0;
  watch(searchable, yes => { if (!yes) query.value = ""; });
  watch(query, () => { cursor.value = 0; }, { flush: "sync" });
  watch(open, yes => {
    if (!yes) return;
    prefix = "";
    query.value = "";
    cursor.value = Math.max(0, enabled.value.findIndex(chosen));
  }, { immediate: true });

  const rovingStop = () => list.value?.querySelector<HTMLElement>('[role="option"][tabindex="0"]');
  // Popover moves focus without scrolling the page. Reveal an initially selected row in a long list.
  watch(list, () => {
    const stop = rovingStop();
    if (!stop) return;
    if (stop === stop.ownerDocument.activeElement) stop.scrollIntoView({ block: "nearest" });
    else if (specimen) {
      // Only the list scrolls, never the page around the picture.
      const view = stop.closest<HTMLElement>(".j3-scroll-area-viewport");
      if (view) view.scrollTop += Math.max(0, stop.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom);
    }
  }, { flush: "post" });

  // Read focus before Vue patches the keyed rows. A removal or move can leave focus on the document.
  watch(enabled, (items, previous) => {
    const root = list.value;
    if (!open.value || !root) return;
    const doc = root.ownerDocument;
    const active = doc.activeElement;
    if (!active || !root.contains(active) || !active.matches('[role="option"]')) return;
    const index = Array.from(root.querySelectorAll('[role="option"]:not(:disabled)')).indexOf(active);
    const key = toRaw(previous[index]?.value);
    const surviving = items.findIndex(row => toRaw(row.value) === key);
    if (surviving >= 0) cursor.value = surviving;
    const popup = root.closest(".j3-popover");
    void nextTick(() => {
      if (!open.value || !popup?.isConnected || !doc.body || doc.body.matches("[tabindex]:focus, [contenteditable]:focus")) return;
      if (doc.activeElement && doc.activeElement !== doc.body) return;
      (rovingStop() ?? filter.value ?? headOf(popup.querySelector<HTMLElement>(".j3-popover-trigger")))?.focus();
    });
  });

  function focus(index: number) {
    cursor.value = index;
    void nextTick(() => rovingStop()?.focus());
  }
  // Like an outside press, leaving the chooser by Tab must not pull focus back.
  function leave(event: FocusEvent) {
    if (open.value && event.relatedTarget instanceof Node && !(event.currentTarget as HTMLElement).contains(event.relatedTarget)) {
      setOpen(false);
    }
  }
  function triggerKey(event: KeyboardEvent) {
    if (disabled() || open.value || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
  }
  function optionKey(event: KeyboardEvent, row: Row) {
    const items = enabled.value;
    const index = items.indexOf(row);
    let target = rovingTarget(event.key, index, items.length);
    if (target !== null) prefix = "";
    else {
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const input = filter.value;
      if (input) {
        event.preventDefault();
        event.stopPropagation();
        input.focus();
        input.setRangeText(event.key, input.selectionStart!, input.selectionEnd!, "end");
        query.value = input.value;
        return;
      }
      // Space activates the button. Repeated initials cycle through matching choices.
      if (event.key === " ") return;
      const letter = event.key.toLowerCase();
      if (event.timeStamp - lastKey > 500 || prefix === letter) prefix = "";
      lastKey = event.timeStamp;
      prefix += letter;
      const start = index + (prefix.length === 1 ? 1 : 0);
      for (let step = 0; step < items.length; step++) {
        const i = (start + step) % items.length;
        if (items[i].text.toLowerCase().startsWith(prefix)) { target = i; break; }
      }
    }
    if (target === null) return;
    event.preventDefault();
    event.stopPropagation();
    focus(target);
  }
  function filterKey(event: KeyboardEvent, pick: (row: Row) => void) {
    if (event.isComposing) return;
    const first = enabled.value[0];
    if (event.key === "Enter") {
      event.preventDefault();
      if (first) pick(first);
    } else if (event.key === "ArrowDown" && first) {
      event.preventDefault();
      focus(0);
    }
  }
  return { open, setOpen, coarse, searchable, query, filter, list, options, rows, rowKey, hasOptions, current, chosen, highlight, triggerKey, optionKey, filterKey, leave };
}
