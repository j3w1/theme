import { shallowRef } from "vue";

/**
 * For an element that is a tab stop only in some states. While it has the focus it stays one: without its tabindex the
 * browser would drop the focus to the page, out of a dialog or a full-screen viewer.
 */
export function useHeldFocus() {
  const held = shallowRef(false);
  return {
    held,
    hold: (): void => { held.value = true; },
    // A window that loses the focus blurs the element too, but gives it back on return: then it is still active.
    release: (event: FocusEvent): void => {
      const el = event.currentTarget as Element;
      held.value = (el.getRootNode() as Document | ShadowRoot).activeElement === el;
    },
  };
}
