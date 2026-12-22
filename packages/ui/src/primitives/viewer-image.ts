import { nextTick, onMounted, ref, watch, type Ref } from "vue";
import { safeThumbSrc } from "./document-surface";

/** The marks useViewerMotion looks for: the frame that clips, and the picture inside it. */
export const STAGE = { "data-j3-viewer-stage": "" };
export const MEDIA = { "data-j3-viewer-media": "" };

/** The picture's address when it is safe and has not failed to load, or undefined. Shared by the image viewers. */
export function useViewerImage(raw: () => unknown): { src: Readonly<Ref<string | undefined>>; fail: (event: Event) => void } {
  const read = () => safeThumbSrc(raw() as string | undefined);
  const src = ref(read());
  watch(read, (next) => { src.value = next; }, { flush: "sync" });
  // A picture the reader has already left keeps loading; its late failure says nothing about the current one.
  const fail = (event: Event) => {
    if ((event.target as Element).getAttribute("src") === src.value) src.value = undefined;
  };
  return { src, fail };
}

/** A focused control of the viewer that another picture turns off or removes would drop keyboard focus, so the stage takes it. */
export function useStageFocus(stage: Readonly<Ref<HTMLElement | null>>, viewer: Readonly<Ref<HTMLElement | null>>, picture: () => unknown): void {
  watch(picture, () => {
    const held = (stage.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    if (!held || !viewer.value?.contains(held)) return;
    void nextTick(() => {
      const now = (stage.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
      // An app that moved focus itself keeps it.
      if (now && now !== document.body && now !== held) return;
      if (!held.isConnected || held.matches(":disabled")) stage.value?.focus({ preventScroll: true });
    });
  });
}

/** Load neighbouring images ahead of need. Runs in the browser only; refused addresses are skipped. */
export function useImagePreload(sources: () => readonly unknown[]): void {
  onMounted(() => watch(sources, (list) => {
    for (const raw of list) {
      const src = safeThumbSrc(raw as string | undefined);
      if (src) new Image().src = src;
    }
  }, { immediate: true }));
}
