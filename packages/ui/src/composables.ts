import {
  computed, getCurrentInstance, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, onScopeDispose, readonly, ref,
  shallowReactive, shallowRef, toValue, watch,
  type AppContext, type ComponentInternalInstance, type ComputedRef, type MaybeRefOrGetter, type Ref, type ShallowRef,
} from "vue";
import { useJ3Config } from "./config";
import type { J3ConfirmDialogProps } from "./metadata/confirm-dialog";
import type { J3CopyButtonState } from "./metadata/copy-button";
import type { J3MessageState, J3ToastProps } from "./metadata/messages";
import { SCROLL } from "./metadata/scroll-area";
import type { J3Shortcut } from "./metadata/shortcuts-dialog";
import { copyHold } from "./primitives/copy";
import { topModal } from "./primitives/interaction";
import { useLiveStatus } from "./primitives/live-status";
import { useScrollBar } from "./primitives/scroll-bar";

// The approved Vue helpers (#697): thin wrappers that let an app use what the kit already does.

export interface J3ToastOptions extends Omit<J3ToastProps, "title" | "state"> {
  /** Shows Retry and runs when it is pressed; the toast stays until it is closed. */
  onRetry?: () => void;
}

export interface J3ToastItem {
  id: number;
  close: () => void;
  /** Everything J3Toast needs: `<J3Toast v-for="item in items" :key="item.id" v-bind="item.props" />`. */
  props: J3ToastOptions & { title: string; state: J3MessageState; onClose: () => void };
}

export interface J3ToastQueue {
  readonly items: Readonly<ShallowRef<readonly J3ToastItem[]>>;
  /** Each call adds a toast and returns the function that removes it. */
  ok(title: string, options?: J3ToastOptions): () => void;
  busy(title: string, options?: J3ToastOptions): () => void;
  error(title: string, options?: J3ToastOptions): () => void;
}

/** A list of toasts for the app to draw with J3Toast, which removes each one when it is dismissed or its duration ends. */
export function useToast(): J3ToastQueue {
  const items = shallowRef<readonly J3ToastItem[]>([]);
  let last = 0;
  const add = (state: J3MessageState, title: string, options?: J3ToastOptions) => {
    const id = ++last;
    const close = () => { items.value = items.value.filter((item) => item.id !== id); };
    items.value = [...items.value, { id, close, props: { retry: !!options?.onRetry, ...options, title, state, onClose: close } }];
    return close;
  };
  return {
    items,
    ok: (title, options) => add("ok", title, { closable: true, ...options }),
    busy: (title, options) => add("busy", title, options),
    error: (title, options) => add("error", title, { closable: true, ...options }),
  };
}

export type J3ConfirmOptions = Omit<J3ConfirmDialogProps, "open" | "loading">;

export interface J3Confirm {
  /** Opens the dialog; resolves true on confirm and false on every other way out. */
  confirm(options: J3ConfirmOptions): Promise<boolean>;
  /** Bind it to the one dialog that asks: `<J3ConfirmDialog v-bind="dialog" />`. */
  readonly dialog: ComputedRef<J3ConfirmDialogProps & { onConfirm: () => void; "onUpdate:open": (open: boolean) => void }>;
}

/** `await confirm({ title, danger })` through one mounted J3ConfirmDialog. A new question answers an open one with false. */
export function useConfirm(): J3Confirm {
  const options = shallowRef<J3ConfirmOptions>({});
  const open = ref(false);
  let answer: ((value: boolean) => void) | undefined;
  const settle = (value: boolean) => {
    open.value = false;
    answer?.(value);
    answer = undefined;
  };
  let gone = false;
  let last = 0;
  onScopeDispose(() => {
    gone = true;
    settle(false);
  });
  return {
    async confirm(next) {
      const turn = ++last;
      settle(false);
      // An open dialog closes first, so the next one starts on its safe button again.
      await nextTick();
      // A newer question took this one's place, or nothing is left to draw it.
      if (gone || turn !== last) return false;
      options.value = next;
      open.value = true;
      return new Promise<boolean>((resolve) => { answer = resolve; });
    },
    dialog: computed(() => ({
      ...options.value,
      open: open.value,
      onConfirm: () => settle(true),
      "onUpdate:open": (value: boolean) => { if (!value) settle(false); },
    })),
  };
}

export interface J3ClipboardOptions {
  /** The element whose text is selected when copying fails, so the reader can copy it by hand. */
  fallback?: () => HTMLElement | null | undefined;
}

export interface J3Clipboard {
  /** Copies the text and resolves whether that worked. source is the pressed control (the focused element when omitted). */
  copy(text: string, source?: HTMLElement | null): Promise<boolean>;
  /** The last result, for as long as J3CopyButton shows its own. */
  readonly state: Readonly<Ref<J3CopyButtonState | undefined>>;
}

/** J3CopyButton's copy for any control: the same spoken result and hold time, and only the latest copy shows its result. */
export function useClipboard(options: J3ClipboardOptions = {}): J3Clipboard {
  const { announce } = useLiveStatus();
  const state = ref<J3CopyButtonState>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  onBeforeUnmount(() => {
    last += 1;
    clearTimeout(timer);
  });

  function selectFallback() {
    const el = options.fallback?.();
    if (!el) return;
    if ("select" in el) (el as HTMLInputElement).select();
    else el.ownerDocument.getSelection()?.selectAllChildren(el);
  }

  return {
    state: readonly(state),
    async copy(text, source) {
      const from = source ?? (document.activeElement as HTMLElement | null) ?? document.body;
      const turn = ++last;
      let result: J3CopyButtonState = "copied";
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        result = "error";
      }
      // After a later copy or an unmount, this result is not shown.
      if (turn === last) {
        state.value = result;
        announce(from, result === "copied" ? "Copied" : "Copy failed");
        clearTimeout(timer);
        timer = setTimeout(() => { state.value = undefined; }, copyHold(from));
        if (result === "error") selectFallback();
      }
      return result === "copied";
    },
  };
}

export interface J3Hotkey {
  /** The keys joined by "+", as they are shown: "Ctrl+K", "Shift+Enter", "?". */
  keys: string;
  /** What the shortcut does, for J3ShortcutsDialog. */
  label: string;
  run: (event: KeyboardEvent) => void;
}

export interface J3Hotkeys {
  /** Every shortcut registered in the app, for `<J3ShortcutsDialog v-model:open="open" :items="items" />`. */
  readonly items: ComputedRef<J3Shortcut[]>;
  /** Whether the list of shortcuts is open; "?" opens it. */
  readonly open: Ref<boolean>;
}

interface HotkeyScope { instance: ComponentInternalInstance; list: () => readonly J3Hotkey[] }
interface HotkeyRegistry { scopes: Set<HotkeyScope>; open: Ref<boolean>; stop?: () => void }
const registries = new WeakMap<AppContext, HotkeyRegistry>();

const KEY_NAMES: Record<string, string> = { esc: "escape", space: " ", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright", del: "delete" };
const MODIFIERS = {
  ctrl: "ctrlKey", control: "ctrlKey", shift: "shiftKey", alt: "altKey", option: "altKey", meta: "metaKey", cmd: "metaKey", command: "metaKey",
} as const;

/** "Ctrl++" is Ctrl and the plus key, so a "+" at the end never separates. */
const splitKeys = (keys: string) => keys.split(/\+(?!$)/).map((key) => key.trim());

function pressed(event: KeyboardEvent, keys: string) {
  const names = splitKeys(keys).map((name) => name.toLowerCase());
  const last = names.pop() ?? "";
  const key = KEY_NAMES[last] ?? last;
  // With a modifier, a key that types no Latin letter here (Cyrillic, or Option on a Mac) counts as the letter printed on it.
  const letter = names.length && !event.getModifierState("AltGraph") && event.key > "\x7f" && /^Key[A-Z]$/.test(event.code) ? event.code.slice(3) : event.key;
  if (letter.toLowerCase() !== key) return false;
  const wanted = new Set<string>(names.map((name) => MODIFIERS[name as keyof typeof MODIFIERS] ?? name));
  // A symbol such as "?" may need Shift on this keyboard, so Shift counts only when it is named.
  const symbol = key.length === 1 && key.toLowerCase() === key.toUpperCase() && key !== " ";
  return (["ctrlKey", "altKey", "metaKey", "shiftKey"] as const).every((name) =>
    event[name] === wanted.has(name) || (name === "shiftKey" && symbol && !wanted.has(name)));
}

const FIELDS = "textarea, select, input:not([type='checkbox'], [type='radio'], [type='button'], [type='submit'], [type='reset']), [contenteditable]:not([contenteditable='false'])";
const PRESSABLE = "a, button, input, summary, [role='button']";

/** Without Ctrl, Alt or Meta a key belongs to the field being typed in, Enter and Space to the control they press, and arrows to a radio group. */
function isTaken(event: KeyboardEvent) {
  if (event.ctrlKey || event.altKey || event.metaKey) return false;
  const el = event.composedPath()[0] as HTMLElement | undefined;
  const control = event.key === "Enter" || event.key === " " ? PRESSABLE : event.key.startsWith("Arrow") ? "input[type='radio']" : FIELDS;
  return !!el?.closest?.(`${FIELDS}, ${control}`);
}

/** The open modal dialog a component is drawn in, null for one on the page, undefined for one out of sight. */
function modalOf({ proxy }: ComponentInternalInstance) {
  const node = proxy?.$el as Node | null | undefined;
  const el = node?.nodeType === 1 ? (node as Element) : node?.parentElement;
  // Vue keeps a kept-alive component that is not shown outside the document.
  if (!el?.isConnected) return undefined;
  const dialog = el.closest("dialog");
  if (dialog && !dialog.open) return undefined;
  return el.closest(":is(dialog:modal)");
}

function handleHotkey(registry: HotkeyRegistry, event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing) return;
  if (isTaken(event)) return;
  const modal = topModal(document);
  // An inner component has a later uid, so its shortcut wins over the same one further out.
  const scopes = [...registry.scopes].sort((a, b) => b.instance.uid - a.instance.uid).filter(({ instance }) => modalOf(instance) === modal);
  for (const { list } of scopes) {
    const hit = list().find(({ keys }) => pressed(event, keys));
    if (!hit) continue;
    event.preventDefault();
    if (!event.repeat) hit.run(event);
    return;
  }
  if (scopes.length && pressed(event, "?")) {
    event.preventDefault();
    registry.open.value = true;
  }
}

/**
 * Registers shortcuts while the component is mounted and lists all of the app's. They pause while a modal dialog that
 * does not hold the component is open, and keys without Ctrl, Alt or Meta pause while the reader types in a field.
 */
export function useHotkeys(hotkeys: MaybeRefOrGetter<readonly J3Hotkey[]> = []): J3Hotkeys {
  const instance = getCurrentInstance()!;
  const { appContext } = instance;
  const registry = registries.get(appContext) ?? { scopes: shallowReactive(new Set<HotkeyScope>()), open: ref(false) };
  registries.set(appContext, registry);
  const scope: HotkeyScope = { instance, list: () => toValue(hotkeys) };
  const add = () => {
    registry.scopes.add(scope);
    if (registry.stop) return;
    const listener = (event: KeyboardEvent) => handleHotkey(registry, event);
    // On window, so an open popover or menu, which listens on the document, uses Escape first.
    window.addEventListener("keydown", listener);
    registry.stop = () => window.removeEventListener("keydown", listener);
  };
  const remove = () => {
    registry.scopes.delete(scope);
    if (registry.scopes.size) return;
    registry.stop?.();
    registry.stop = undefined;
    registry.open.value = false;
  };
  onMounted(add);
  onActivated(add);
  onDeactivated(remove);
  onBeforeUnmount(remove);
  return {
    items: computed(() => [...registry.scopes].sort((a, b) => a.instance.uid - b.instance.uid)
      .flatMap(({ list }) => list().map(({ keys, label }) => ({ label, keys: splitKeys(keys) })))),
    open: registry.open,
  };
}

export interface J3ScrollPosition {
  /** Pixels scrolled from the start. */
  readonly offset: ComputedRef<number>;
  /** The visible length of the axis. */
  readonly size: ComputedRef<number>;
  /** The whole length of the content. */
  readonly total: ComputedRef<number>;
  readonly atStart: ComputedRef<boolean>;
  readonly atEnd: ComputedRef<boolean>;
  /** Scrolls back to the top; smooth moves at once under reduced motion. */
  toTop(behavior?: "instant" | "smooth"): void;
  /** Reads the sizes again, after content was added that is not inside the element's first child. */
  measure(): void;
}

/**
 * Follows the scroll position of an element or of a J3ScrollArea's viewport (`() => area.value?.view`), with
 * J3ScrollArea's own measuring. Resizing the element or its first child measures again.
 */
export function useScrollArea(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: { horizontal?: MaybeRefOrGetter<boolean> } = {},
): J3ScrollPosition {
  const config = useJ3Config();
  const view = computed(() => toValue(target) ?? null);
  const { main, measure, observe, toTop } = useScrollBar({
    view,
    horizontal: () => toValue(options.horizontal) ?? false,
    both: () => false,
    reduce: () => config.value.motion === "reduce",
  });
  // After useScrollBar's own mounted hook, which makes the resize observer.
  onMounted(() => watch([view, () => toValue(options.horizontal)], ([el], _, cleanup) => {
    if (!el) return;
    observe(el);
    if (el.firstElementChild) observe(el.firstElementChild);
    el.addEventListener("scroll", measure, { passive: true });
    cleanup(() => el.removeEventListener("scroll", measure));
    measure();
  }, { immediate: true, flush: "post" }));
  // Right to left, the browser counts a horizontal offset down from 0.
  const offset = computed(() => Math.abs(main.offset));
  return {
    offset,
    size: computed(() => main.size),
    total: computed(() => main.total),
    atStart: computed(() => offset.value <= SCROLL.edge),
    atEnd: computed(() => main.total - main.size - offset.value <= SCROLL.edge),
    toTop,
    measure,
  };
}

/** Whether a media query matches, such as "(max-width: 600px)". False on the server and until mounted. */
export function useBreakpoint(query: string): Readonly<Ref<boolean>> {
  const matches = ref(false);
  let media: MediaQueryList | undefined;
  const sync = () => { matches.value = media?.matches ?? false; };
  onMounted(() => {
    media = window.matchMedia?.(query);
    media?.addEventListener("change", sync);
    sync();
  });
  onBeforeUnmount(() => media?.removeEventListener("change", sync));
  return readonly(matches);
}

export interface J3Tokens {
  /**
   * The CSS value a token has on the page, or on el; empty on the server and for an unknown name. In a page rendered
   * on the server, read it after mount and not in the template.
   */
  token(name: string, el?: Element): string;
}

/** Reads the kit's tokens by name (`token("color.v5.active")`) from the loaded stylesheet, so no value is copied. */
export function useTokens(): J3Tokens {
  return {
    token(name, el) {
      if (typeof document === "undefined") return "";
      return getComputedStyle(el ?? document.documentElement).getPropertyValue(`--${name.replaceAll(".", "-")}`).trim();
    },
  };
}
