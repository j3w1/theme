import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

// Joined buttons have a separate label box even during SSR, before row measurement.
export const buttonGroupKey = Symbol("j3-button-group");

// v1.38's row look (ui.js useButtonRow, A18 B1): a button that shares a line with other controls quiets its label.
// Each row container has one ResizeObserver and one MutationObserver, shared by its buttons and released with the last.
// A line break inside a row container does not make one of its buttons standalone.
const rowContainers = ".j3-cluster,.j3-button-group,.j3-split-button,[role=toolbar]";
// An app bar is one row, whatever holds the button in it (v1.38 looks for .j3-bar first): a picker's trigger is not alone.
const appBar = ".j3-app-bar-row";
// Wrappers that only carry the button: its row is their parent's. A copy button with a value is a field with its own frame.
const wrappers = ".j3-popover-trigger,.j3-popover,.j3-tooltip,.j3-copy-button:not(.j3-copy-button--field)";
const controls = "button,a[href],[role=button],[role=tab]";
// Controls inside a field or an open overlay are not actions in the surrounding row.
const elsewhere = ".j3-field,.j3-number-field,.j3-inline-edit,.j3-popover-panel,.j3-hovercard";
// A dialog opened from an app bar stays its descendant but is not part of the row; a bar inside a dialog still is one.
const outsideBar = (el: Element, bar: Element) => {
  const dialog = el.closest(".j3-dialog,dialog,[role=dialog]");
  return !!dialog && bar.contains(dialog);
};

interface Row {
  members: Map<HTMLElement, Ref<boolean>>;
  schedule(): void;
  stop(): void;
}

const rows = new WeakMap<Element, Row>();

function observeRow(scope: Element, view: Window & typeof globalThis): Row {
  const members = new Map<HTMLElement, Ref<boolean>>();
  const observed = new Set<Element>();
  let frame = 0;
  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(measure);
  };
  const sizes = new view.ResizeObserver(schedule);
  const changes = new view.MutationObserver(schedule);

  function measure() {
    frame = 0;
    const isBar = scope.matches(appBar);
    const peers = new Set([...scope.querySelectorAll(controls)].filter(el => !el.closest(elsewhere) && !(isBar && outsideBar(el, scope))));
    for (const el of observed) if (!peers.has(el)) { sizes.unobserve(el); observed.delete(el); }
    const visible = new Map<Element, DOMRect>();
    for (const el of peers) {
      if (!observed.has(el)) { sizes.observe(el); observed.add(el); }
      const box = el.getBoundingClientRect();
      if (box.width && box.height && view.getComputedStyle(el).visibility !== "hidden") visible.set(el, box);
    }
    const style = view.getComputedStyle(scope);
    const wrapped = isBar || scope.matches(rowContainers)
      || (style.display.includes("flex") && style.flexDirection.startsWith("row") && style.flexWrap !== "nowrap");
    for (const [button, flag] of members) {
      const box = visible.get(button);
      let inRow = false;
      if (box) for (const [peer, other] of visible) {
        if (button.contains(peer) || peer.contains(button)) continue;
        const overlap = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
        const apart = Math.max(box.left - other.right, other.left - box.right);
        if (wrapped || (overlap >= Math.min(box.height, other.height) / 2 && apart >= -0.5)) { inRow = true; break; }
      }
      flag.value = inRow;
    }
  }

  sizes.observe(scope);
  changes.observe(scope, { childList: true, subtree: true });
  return {
    members,
    schedule,
    stop() {
      if (frame) view.cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
    },
  };
}

/** True once mounted while the button shares a line with another control (v1.38's in-action-row); false on the server. */
export function useButtonRow(target: Readonly<Ref<HTMLElement | null>>) {
  const inRow = ref(false);
  let detach: (() => void) | undefined;
  onMounted(() => {
    const button = target.value;
    const view = button?.ownerDocument.defaultView;
    if (!button || !view?.ResizeObserver || !view.MutationObserver) return;
    let parent = button.parentElement;
    while (parent?.matches(wrappers)) parent = parent.parentElement;
    const bar = button.closest(appBar);
    const scope = (bar && !outsideBar(button, bar) ? bar : button.closest(rowContainers)) ?? parent;
    if (!scope) return;
    let row = rows.get(scope);
    if (!row) rows.set(scope, row = observeRow(scope, view));
    const shared = row;
    shared.members.set(button, inRow);
    shared.schedule();
    detach = () => {
      shared.members.delete(button);
      if (shared.members.size) shared.schedule();
      else { shared.stop(); rows.delete(scope); }
    };
  });
  onBeforeUnmount(() => {
    detach?.();
    detach = undefined;
  });
  return inRow;
}
