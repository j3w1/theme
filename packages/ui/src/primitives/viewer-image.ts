import { onMounted, ref, watch, type Ref } from "vue";
import { safeThumbSrc } from "./document-surface";

/** The marks useViewerMotion looks for: the frame that clips, and the picture inside it. */
export const STAGE = { "data-j3-viewer-stage": "" };
export const MEDIA = { "data-j3-viewer-media": "" };

/** The picture's address when it is safe and has not failed to load, or undefined. Shared by the image viewers. */
export function useViewerImage(raw: () => unknown): { src: Readonly<Ref<string | undefined>>; fail: () => void } {
  const read = () => safeThumbSrc(raw() as string | undefined);
  const src = ref(read());
  watch(read, (next) => { src.value = next; }, { flush: "sync" });
  return { src, fail: () => { src.value = undefined; } };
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
