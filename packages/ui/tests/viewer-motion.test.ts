import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useViewerMotion, type J3ViewerMotion } from "../src/primitives/viewer-motion";

// The frame is 400 x 300 at the page origin. The picture is 400 x 200 at fit, its own size is 800 x 400.
const FRAME = { width: 400, height: 300 };
const MEDIA = { width: 400, height: 200 };

let still = false;
let frames: FrameRequestCallback[] = [];
let clock = 0;

function box(left: number, top: number, width: number, height: number) {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top } as DOMRect;
}

function setup(documentMode = false) {
  const steps: number[] = [];
  const pan = ref({ x: 0, y: 0 });
  const zoom = ref(documentMode ? 100 : 1);
  const rotation = ref(0);
  let motion!: J3ViewerMotion;
  const wrapper = mount(defineComponent({
    setup() {
      const root = ref<HTMLElement | null>(null);
      motion = useViewerMotion(root, pan, zoom, rotation, documentMode, (direction) => steps.push(direction));
      const media = documentMode
        ? h("div", { class: "sheet", "data-j3-viewer-media": "" }, [h("p", "Text")])
        : h("img", { "data-j3-viewer-media": "" });
      return () => h("section", { ref: root }, [
        h("div", {
          class: "stage",
          "data-j3-viewer-stage": "",
          onPointerdown: (event: PointerEvent) => motion.down(event),
          onWheel: (event: WheelEvent) => motion.wheel(event),
          onDblclick: (event: MouseEvent) => motion.toggle(event),
        }, [
          documentMode ? h("div", { class: "j3-scroll-area-viewport" }, [media]) : media,
          h("button", "Next"),
        ]),
      ]);
    },
  }), { attachTo: document.body });
  const stage = wrapper.get<HTMLElement>(".stage").element;
  const view = documentMode ? wrapper.get<HTMLElement>(".j3-scroll-area-viewport").element : stage;
  const media = wrapper.get<HTMLElement>("[data-j3-viewer-media]").element;
  Object.defineProperties(view, {
    clientWidth: { value: FRAME.width },
    clientHeight: { value: FRAME.height },
    getBoundingClientRect: { value: () => box(0, 0, FRAME.width, FRAME.height) },
  });
  const natural = { width: 800 };
  Object.defineProperties(media, {
    offsetWidth: { value: MEDIA.width },
    offsetHeight: { value: MEDIA.height },
    naturalWidth: { get: () => natural.width },
    getBoundingClientRect: {
      value: () => {
        const factor = zoom.value / (documentMode ? 100 : 1);
        const width = MEDIA.width * factor;
        const height = MEDIA.height * factor;
        return box(200 + pan.value.x - width / 2, 150 + pan.value.y - height / 2, width, height);
      },
    },
  });
  return { wrapper, stage, media, natural, pan, zoom, rotation, steps, motion };
}

function fire(
  node: HTMLElement,
  type: string,
  x: number,
  y: number,
  { t = clock, id = 1, pointerType = "mouse" }: { t?: number; id?: number; pointerType?: string } = {},
) {
  const event = new PointerEvent(type, {
    pointerId: id, pointerType, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true,
  });
  Object.defineProperty(event, "timeStamp", { value: t });
  clock = t;
  node.dispatchEvent(event);
  return event;
}

/** Runs the settle animation to its end. */
function glide() {
  for (let i = 0; frames.length && i < 100; i += 1) {
    clock += 16;
    for (const callback of frames.splice(0)) callback(clock);
  }
}

beforeEach(() => {
  still = false;
  frames = [];
  clock = 1000;
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.spyOn(performance, "now").mockImplementation(() => clock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("useViewerMotion", () => {
  it("follows the pointer 1:1 and does not travel on after a rest", () => {
    const { stage, pan, zoom, motion } = setup();
    motion.scale(3);
    expect(zoom.value).toBe(3);
    fire(stage, "pointerdown", 200, 150, { t: 1000 });
    fire(stage, "pointermove", 210, 155, { t: 1010 });
    fire(stage, "pointermove", 230, 162, { t: 1020 });
    expect(pan.value).toEqual({ x: 30, y: 12 });
    fire(stage, "pointerup", 230, 162, { t: 1100 });
    glide();
    expect(pan.value.x).toBeCloseTo(30, 6);
    expect(pan.value.y).toBeCloseTo(12, 6);
  });

  it("glides a short, capped way from the last 80 ms of movement", () => {
    const { stage, pan, motion } = setup();
    motion.scale(4);
    fire(stage, "pointerdown", 200, 150, { t: 1000 });
    // Fast at first, then a slow last stretch: only the slow stretch counts.
    fire(stage, "pointermove", 300, 150, { t: 1010 });
    fire(stage, "pointermove", 302, 150, { t: 1120 });
    fire(stage, "pointermove", 306, 150, { t: 1160 });
    fire(stage, "pointerup", 306, 150, { t: 1162 });
    glide();
    expect(pan.value.x).toBeCloseTo(106 + (4 / 40) * 80, 4);

    motion.reset();
    fire(stage, "pointerdown", 100, 150, { t: 3000 });
    fire(stage, "pointermove", 200, 150, { t: 3005 });
    fire(stage, "pointerup", 200, 150, { t: 3006 });
    glide();
    expect(pan.value.x).toBeCloseTo(100 + 0.55 * 80, 4);
  });

  it("pulls softly past the edge and settles back, at once with reduced motion", () => {
    const { stage, pan, motion } = setup();
    motion.scale(2);
    const edge = (800 - 400) / 2 + 12;
    fire(stage, "pointerdown", 0, 150, { t: 1000 });
    fire(stage, "pointermove", 600, 150, { t: 1010 });
    expect(pan.value.x).toBeGreaterThan(edge);
    expect(pan.value.x).toBeLessThan(edge + 38);
    fire(stage, "pointerup", 600, 150, { t: 1100 });
    glide();
    expect(pan.value.x).toBeCloseTo(edge, 6);

    still = true;
    motion.reset();
    fire(stage, "pointerdown", 0, 150, { t: 2000 });
    fire(stage, "pointermove", 600, 150, { t: 2010 });
    expect(pan.value.x).toBe(edge);
    fire(stage, "pointerup", 600, 150, { t: 2012 });
    expect(frames).toEqual([]);
    expect(pan.value.x).toBe(edge);
  });

  it("leaves the picture where it was let go with reduced motion", () => {
    const { stage, pan, motion } = setup();
    motion.scale(2);
    still = true;
    fire(stage, "pointerdown", 200, 150, { t: 1000 });
    for (let step = 1; step <= 3; step += 1) fire(stage, "pointermove", 200 - step * 10, 150, { t: 1000 + step * 10 });
    fire(stage, "pointerup", 170, 150, { t: 1031 });
    expect(frames).toEqual([]);
    expect(pan.value).toEqual({ x: -30, y: 0 });
  });

  it("keeps what is under the pointer in place while it zooms, and stays between 25 % and 800 %", () => {
    const { pan, zoom, motion } = setup();
    motion.scale(2, { clientX: 300, clientY: 150 });
    // The point 100 px right of the middle was 100 px from the picture's middle; at 2x it is 200 px from it.
    expect(pan.value).toEqual({ x: -100, y: 0 });
    motion.scale(99);
    expect(zoom.value).toBe(8);
    motion.scale(-1);
    expect(zoom.value).toBe(0.25);
    motion.scale(Number.NaN);
    expect(zoom.value).toBe(0.25);
    motion.scale(1);
    expect(pan.value).toEqual({ x: 0, y: 0 });
  });

  it("measures a turned picture by its turned sides", () => {
    const { stage, pan, rotation, motion } = setup();
    rotation.value = 90;
    motion.scale(2);
    fire(stage, "pointerdown", 0, 0, { t: 1000 });
    fire(stage, "pointermove", 0, 900, { t: 1010 });
    fire(stage, "pointerup", 0, 900, { t: 1100 });
    glide();
    expect(pan.value.y).toBeCloseTo((800 - 300) / 2 + 12, 6);
  });

  it("toggles fit and own size on double-click, and 200 % when they are the same", () => {
    const { stage, natural, zoom, motion } = setup();
    expect(motion.actual()).toBe(2);
    const dblclick = (node: Element) => node.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 200, clientY: 150 }));
    dblclick(stage);
    expect(zoom.value).toBe(2);
    dblclick(stage);
    expect(zoom.value).toBe(1);
    dblclick(stage.querySelector("button")!);
    expect(zoom.value).toBe(1);
    natural.width = 400;
    dblclick(stage);
    expect(zoom.value).toBe(2);
  });

  it("zooms by wheel only when the reader zooms, and leaves other wheels to the page", () => {
    const { stage, zoom } = setup();
    const wheel = (deltaY: number, init: WheelEventInit = {}) => {
      const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true, clientX: 200, clientY: 150, ...init });
      stage.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(wheel(100)).toBe(false);
    expect(zoom.value).toBe(1);
    expect(wheel(-100)).toBe(true);
    expect(zoom.value).toBe(1.25);
    expect(wheel(0, { deltaX: 40 })).toBe(false);
    expect(zoom.value).toBe(1.25);
    expect(wheel(100)).toBe(true);
    expect(zoom.value).toBe(1);
  });

  it("zooms by double tap and pinch, without a second toggle from the browser's dblclick", () => {
    const { stage, zoom, pan } = setup();
    const touch = { pointerType: "touch" };
    const tap = (t: number) => {
      fire(stage, "pointerdown", 200, 150, { ...touch, t });
      fire(stage, "pointerup", 201, 150, { ...touch, t: t + 40 });
    };
    tap(1000);
    expect(zoom.value).toBe(1);
    tap(1200);
    expect(zoom.value).toBe(2);
    const echo = new MouseEvent("dblclick", { bubbles: true });
    Object.defineProperty(echo, "timeStamp", { value: 1250 });
    stage.dispatchEvent(echo);
    expect(zoom.value).toBe(2);
    tap(3000);
    tap(3200);
    expect(zoom.value).toBe(1);

    fire(stage, "pointerdown", 150, 150, { ...touch, id: 1, t: 5000 });
    fire(stage, "pointerdown", 250, 150, { ...touch, id: 2, t: 5010 });
    fire(stage, "pointermove", 350, 150, { ...touch, id: 2, t: 5020 });
    expect(zoom.value).toBe(2);
    fire(stage, "pointerup", 350, 150, { ...touch, id: 2, t: 5030 });
    const held = { ...pan.value };
    fire(stage, "pointermove", 100, 150, { ...touch, id: 1, t: 5040 });
    expect(pan.value).toEqual(held);
    fire(stage, "pointerup", 100, 150, { ...touch, id: 1, t: 5050 });
    expect(zoom.value).toBe(2);
  });

  it("steps by swipe at fit only, and ignores presses on controls", () => {
    const { stage, steps, zoom, motion } = setup();
    const swipe = (from: number, to: number, y = 150) => {
      fire(stage, "pointerdown", from, 150, { pointerType: "touch" });
      fire(stage, "pointermove", to, y, { pointerType: "touch" });
      fire(stage, "pointerup", to, y, { pointerType: "touch" });
    };
    swipe(300, 200);
    swipe(200, 300);
    swipe(200, 230);
    swipe(200, 260, 300);
    expect(steps).toEqual([1, -1]);
    motion.scale(2);
    swipe(300, 200);
    expect(steps).toEqual([1, -1]);
    expect(zoom.value).toBe(2);
    motion.reset();
    motion.scale(1);
    fire(stage.querySelector("button")!, "pointerdown", 300, 150);
    fire(stage, "pointerup", 100, 150);
    expect(steps).toEqual([1, -1]);
  });

  it("gives Escape and pointercancel the view back, and drops a gesture that reset interrupts", async () => {
    const { stage, pan, zoom, steps, motion } = setup();
    motion.scale(3);
    fire(stage, "pointerdown", 200, 150);
    fire(stage, "pointermove", 260, 150);
    expect(pan.value.x).toBe(60);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(pan.value).toEqual({ x: 0, y: 0 });
    expect(zoom.value).toBe(3);

    fire(stage, "pointerdown", 200, 150);
    motion.reset();
    zoom.value = 1;
    fire(stage, "pointermove", 90, 150);
    fire(stage, "pointerup", 90, 150);
    await nextTick();
    expect(pan.value).toEqual({ x: 0, y: 0 });
    expect(steps).toEqual([]);
  });

  it("measures the picture that stays while another one fades out", () => {
    const { media, motion } = setup();
    media.className = "fade-leave-active";
    expect(motion.actual()).toBe(1);
    media.className = "fade-enter-active";
    expect(motion.actual()).toBe(2);
  });

  it("works in percent for a document, on the scroll area's viewport", () => {
    const { stage, zoom, pan, steps, motion } = setup(true);
    expect(motion.actual()).toBe(130);
    motion.toggle();
    expect(zoom.value).toBe(130);
    motion.toggle();
    expect(zoom.value).toBe(100);
    const wheel = (init: WheelEventInit) => {
      const event = new WheelEvent("wheel", { deltaY: -100, bubbles: true, cancelable: true });
      for (const [key, value] of Object.entries(init)) Object.defineProperty(event, key, { value });
      stage.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(wheel({})).toBe(false);
    expect(wheel({ ctrlKey: true, clientX: 200, clientY: 150 })).toBe(true);
    expect(zoom.value).toBe(125);
    motion.scale(100);

    // A mouse press on the text selects it; on the sheet's edge, or by touch, it steps.
    const text = stage.querySelector("p")!;
    fire(text, "pointerdown", 300, 150);
    fire(stage, "pointerup", 100, 150);
    expect(steps).toEqual([]);
    fire(text, "pointerdown", 300, 150, { pointerType: "touch" });
    fire(stage, "pointerup", 100, 150, { pointerType: "touch" });
    expect(steps).toEqual([1]);
    motion.scale(300);
    fire(text, "pointerdown", 200, 150);
    fire(stage, "pointermove", 220, 150);
    expect(pan.value.x).toBe(20);
    fire(stage, "pointerup", 220, 150, { t: clock + 200 });
  });

  it("settles a pull past the edge that a second finger interrupts", () => {
    const { stage, pan, motion } = setup();
    const touch = { pointerType: "touch" };
    motion.scale(2);
    fire(stage, "pointerdown", 0, 150, { ...touch, id: 1, t: 1000 });
    fire(stage, "pointermove", 600, 150, { ...touch, id: 1, t: 1010 });
    expect(pan.value.x).toBeGreaterThan(212);
    fire(stage, "pointerdown", 300, 150, { ...touch, id: 2, t: 1020 });
    fire(stage, "pointerup", 300, 150, { ...touch, id: 2, t: 1030 });
    fire(stage, "pointerup", 600, 150, { ...touch, id: 1, t: 1040 });
    glide();
    expect(pan.value.x).toBeCloseTo(212, 6);
  });

  it("does nothing without its parts and leaves no frame running after unmount", () => {
    const { wrapper, stage, media, pan, zoom, motion } = setup();
    motion.scale(3);
    fire(stage, "pointerdown", 0, 150);
    fire(stage, "pointermove", 2000, 150);
    wrapper.unmount();
    expect(frames).toEqual([]);
    media.remove();
    expect(motion.actual()).toBe(1);
    motion.scale(2);
    expect(zoom.value).toBe(2);
    expect(pan.value).toEqual({ x: 0, y: 0 });
  });
});
