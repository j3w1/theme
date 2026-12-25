import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3RemoteFrame, type J3RemoteFrameState } from "../../src/index";

const svg = (width: number, height: number) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#241414"/></svg>`);
const PHONE = svg(270, 585);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("main"));
target.id = "remote-frame-fixture";
target.style.cssText = "padding: 16px; max-width: 100%; box-sizing: border-box";

const state = ref<J3RemoteFrameState>("connected");
const log = ref<string[]>([]);
const note = (entry: string, next?: J3RemoteFrameState) => {
  log.value = [...log.value, entry];
  if (next) state.value = next;
};

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px" }, [
      h(J3RemoteFrame, {
        id: "rf-live",
        device: "phone",
        state: state.value,
        label: "Pixel 8",
        quality: "good",
        latency: 42,
        status: ["16:18", "Fold 7 · MQ 5G 87 % on the warehouse network"],
        onConnect: () => note("connect", "connected"),
        onReconnect: () => note("reconnect", "connected"),
        onPause: () => note("pause", "paused"),
        onKeyboard: () => note("keyboard"),
        onRotate: () => note("rotate"),
        onFullscreen: () => note("fullscreen"),
      }, {
        default: () => h("button", { id: "rf-remote", type: "button", onClick: () => note("remote") }, "Remote app"),
      }),
      h(J3RemoteFrame, { id: "rf-connected", device: "phone", state: "connected", label: "Pixel 8", src: PHONE, quality: "good", latency: 42 }),
      h(J3RemoteFrame, { id: "rf-connecting", device: "phone", state: "connecting", label: "Store tablet", step: "Waiting for the device" }),
      h(J3RemoteFrame, { id: "rf-lost", device: "phone", state: "lost", label: "Cayma phone", src: PHONE, reason: "No frames for 12 s" }),
      h(J3RemoteFrame, { id: "rf-paused", device: "phone", state: "paused", label: "Pixel 8", src: PHONE, quality: "fair", latency: 120 }),
      h(J3RemoteFrame, { id: "rf-disconnected", device: "desktop", state: "disconnected", label: "Office PC", onConnect: () => note("connect") }),
      // A picture taller than the bezel, and a long explanation in a frame with no device.
      h(J3RemoteFrame, { id: "rf-tall", device: "phone", state: "connected", label: "Tall picture", src: svg(200, 900), quality: "poor", latency: 240, resolution: "1080 × 2400" }),
      h("div", { style: "width: 232px; max-width: 100%" }, [
        h(J3RemoteFrame, { id: "rf-long", state: "lost", label: "Warehouse gate tablet number seven", reason: "The device stopped answering after the network changed. Check the cable, then the access point, then the device itself." }),
      ]),
      h(J3Provider, { motion: "reduce" }, () => [
        h(J3RemoteFrame, { id: "rf-still", device: "phone", state: "connecting", label: "Reduced motion" }),
      ]),
      h("output", { id: "rf-log" }, log.value.join(" ")),
    ]),
  ),
)
  .use(UI)
  .mount(target);
