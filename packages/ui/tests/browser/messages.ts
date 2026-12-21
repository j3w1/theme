import { createApp, h, ref } from "vue";
import UI, { J3Alert, J3Banner, J3Button, J3Provider, J3Toast } from "../../src/index";

const retries = ref<string[]>([]);
const closes = ref<string[]>([]);
const bannerVisible = ref(true);
const state = window as unknown as {
  messageEvents: { retries: string[]; closes: string[] };
  resetBanner: () => void;
};
state.messageEvents = { retries: retries.value, closes: closes.value };
state.resetBanner = () => {
  bannerVisible.value = true;
};

const LONG_TOKEN = "supercalifragilisticexpialidocious_unbroken_shipment_manifest_identifier_2026_12_20_alpha";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "messages";
createApp(() => h(J3Provider, null, () => h("div", { id: "messages-canvas", style: "padding: 16px; display: grid; gap: 12px; max-width: 760px" }, [
  h(J3Alert, { id: "alert-info", state: "info", title: "Info notice", message: "Fonts ship inside the package." }),
  h(J3Alert, { id: "alert-ok", state: "ok", title: "Saved" }),
  h(J3Alert, { id: "alert-warn", state: "warning", title: "Check budget", message: "Draft stays local." }),
  h(J3Alert, {
    id: "alert-danger",
    state: "error",
    title: "Build failed",
    message: "Fix 1 banned native control before merging.",
    details: "src/Form.vue:12 native <select>",
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("alert-danger"),
    onClose: () => closes.value.push("alert-danger"),
  }, {
    actions: () => h(J3Button, { variant: "tertiary", id: "alert-inspect-btn" }, () => "Inspect"),
  }),
  h(J3Banner, { id: "banner-info", state: "info", title: "Read only", message: "Editing is paused." }),
  h(J3Banner, { id: "banner-warn", state: "warning", title: "Check the address" }),
  h(J3Banner, {
    id: "banner-danger",
    state: "danger",
    title: "Save failed",
    message: "Reconnect and try again.",
    details: "503 Service Unavailable",
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("banner-danger"),
    onClose: () => closes.value.push("banner-danger"),
  }),
  bannerVisible.value
    ? h(J3Banner, {
        id: "banner-dismissible",
        state: "warning",
        title: "Maintenance window",
        closable: true,
        onClose: () => {
          bannerVisible.value = false;
          closes.value.push("banner-dismissible");
        },
      })
    : h("span", { id: "banner-dismissed-marker" }, "Banner dismissed"),
  h(J3Toast, { id: "toast-ok", state: "ok", title: "Saved", closable: true, onClose: () => closes.value.push("toast-ok") }),
  h(J3Toast, { id: "toast-busy", state: "busy", title: "Checking", progress: 68, closable: true }),
  h(J3Toast, {
    id: "toast-danger",
    state: "error",
    title: "Save failed",
    details: "ETIMEDOUT",
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("toast-danger"),
    onClose: () => closes.value.push("toast-danger"),
  }),
  h(J3Provider, { motion: "reduce" }, () => h(J3Toast, { id: "toast-reduced-motion", state: "ok", title: "Reduced motion" })),
  // Reflow torture specimens: long unbroken titles, messages, details and actions at 320 px / 200% scale.
  h(J3Alert, {
    id: "alert-long",
    state: "warning",
    title: LONG_TOKEN,
    message: LONG_TOKEN,
    details: LONG_TOKEN,
    retry: true,
    closable: true,
  }, {
    actions: () => h(J3Button, { variant: "tertiary" }, () => "Inspect"),
  }),
  h(J3Banner, {
    id: "banner-long",
    state: "danger",
    title: LONG_TOKEN,
    message: LONG_TOKEN,
    details: LONG_TOKEN,
    retry: true,
    closable: true,
  }),
  h(J3Toast, {
    id: "toast-long",
    state: "busy",
    title: LONG_TOKEN,
    progress: 68,
    closable: true,
  }),
  h(J3Toast, {
    id: "toast-long-copy",
    state: "error",
    title: LONG_TOKEN,
    message: LONG_TOKEN,
    details: LONG_TOKEN,
    retry: true,
    closable: true,
  }, {
    actions: () => h(J3Button, { variant: "tertiary" }, () => "Inspect"),
  }),
]))).use(UI).mount(target);
