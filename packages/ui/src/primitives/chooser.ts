import { computed, h, nextTick, onMounted, onUnmounted, ref, toRaw, useTemplateRef, watch } from "vue";
import { matches, matchRuns } from "../metadata/display";
import type { J3SelectItem, J3SelectProps, J3SelectValue } from "../metadata/select";
import { rovingTarget } from "./options";

function describe(item: J3SelectItem) {
  const option = typeof item === "object" ? item : undefined;
  const text = option?.label ?? option?.title ?? option?.name ?? String(item);
  return {
    item, text, value: option?.value ?? option?.id ?? option?.key ?? (typeof item === "number" ? item : text),
    divider: item === "-" || option?.divider, disabled: option?.disabled,
    icon: option?.icon, checked: option?.checked, count: option?.count,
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
  const coarse = ref(false);
  onMounted(() => {
    if (typeof matchMedia !== "function") return;
    const media = matchMedia("(pointer: coarse)");
    const sync = () => { coarse.value = media.matches; };
    sync();
    media.addEventListener("change", sync);
    onUnmounted(() => media.removeEventListener("change", sync));
  });
  const searchable = computed(() => props.searchable || (coarse.value && (props.options?.length ?? 0) >= 5));
  const query = ref("");
  const list = useTemplateRef<HTMLElement>("list");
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

  // Popover moves focus without scrolling the page. Reveal an initially selected row in a long list.
  watch(list, root => {
    const stop = root?.querySelector<HTMLElement>('[role="option"][tabindex="0"]');
    if (stop && stop === root?.ownerDocument.activeElement) stop.scrollIntoView({ block: "nearest" });
  }, { flush: "post" });

  function focus(index: number) {
    cursor.value = index;
    void nextTick(() => list.value?.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.focus());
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
      // Printable keys move the cursor only. Repeated initials cycle through matching choices.
      if (event.key.length !== 1 || event.key === " " || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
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
    if (event.isComposing || !enabled.value.length) return;
    if (event.key === "ArrowDown") focus(0);
    else if (event.key === "Enter") pick(enabled.value[0]);
    else return;
    event.preventDefault();
  }
  return { open, setOpen, searchable, query, options, rows, current, chosen, highlight, triggerKey, optionKey, filterKey, leave };
}
