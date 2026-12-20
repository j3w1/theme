import { createApp, h } from "vue";
import UI, { J3Chip, J3Cluster, J3PlatformMark, J3Provider, J3Stack, registerMarks } from "../../src/index";
import { BRAND_REGISTER_NAMES } from "../../src/icons/brands";

const DEMO_MARKS = {
  north: {
    svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>',
    color: "#ffa2a7",
  },
  east: {
    svg: '<svg viewBox="0 0 16 16"><path d="M3 1 15 8 3 15V10L8 8 3 6Z"/></svg>',
    color: "#07c160",
  },
  studio: {
    svg: '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>',
    color: "#d9a6ff",
  },
};

const target = document.body.appendChild(document.createElement("section"));
target.id = "marks";
target.style.cssText = "padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");

const app = createApp(() => h(J3Provider, null, () => h(J3Stack, { gap: 16 }, () => [
  // App-registered marks inside J3Chip (matching v1.38 #j3platformmark) + pre-registered aliwangwang.
  h(J3Cluster, { id: "marks-registered", gap: 8, wrap: true }, () => [
    h(J3Chip, null, () => [h(J3PlatformMark, { id: "mark-north", platform: "north" }), "north"]),
    h(J3Chip, null, () => [h(J3PlatformMark, { id: "mark-east", platform: "east" }), "east"]),
    h(J3Chip, null, () => [h(J3PlatformMark, { id: "mark-studio", platform: "studio" }), "studio"]),
    h(J3Chip, null, () => [h(J3PlatformMark, { id: "mark-aliwangwang", platform: "aliwangwang" }), "aliwangwang"]),
    h(J3Chip, null, () => [h(J3PlatformMark, { id: "mark-aliwangwang-mono", platform: "aliwangwang", brand: false }), "aliwangwang mono"]),
  ]),
  // Brand colour on vs off for built-in marks, plus black-and-white marks (stay white when brand is false).
  h(J3Cluster, { id: "marks-brand-modes", gap: 8, wrap: true }, () => [
    h(J3PlatformMark, { id: "mark-telegram-on", platform: "telegram" }),
    h(J3PlatformMark, { id: "mark-telegram-off", platform: "telegram", brand: false }),
    h(J3PlatformMark, { id: "mark-wechat-on", platform: "wechat" }),
    h(J3PlatformMark, { id: "mark-wechat-off", platform: "wechat", brand: false }),
    h(J3PlatformMark, { id: "mark-tmall-16", platform: "tmall", size: 16 }),
    h(J3PlatformMark, { id: "mark-tmall-24", platform: "tmall", size: 24 }),
    h(J3PlatformMark, { id: "mark-j3w1-on", platform: "j3w1", size: 24 }),
    h(J3PlatformMark, { id: "mark-j3w1-off", platform: "j3w1", size: 24, brand: false }),
    h(J3PlatformMark, { id: "mark-yape-on", platform: "yape", size: 24 }),
    h(J3PlatformMark, { id: "mark-yape-off", platform: "yape", size: 24, brand: false }),
    h(J3PlatformMark, { id: "mark-plin-off", platform: "plin", size: 24, brand: false }),
    h(J3PlatformMark, { id: "mark-visa-on", platform: "visa", size: 24 }),
    h(J3PlatformMark, { id: "mark-visa-off", platform: "visa", size: 24, brand: false }),
  ]),
  // Black-and-white marks stay white even when brand is false.
  h(J3Cluster, { id: "marks-bw", gap: 8, wrap: true }, () =>
    (["tiktok", "apple", "x", "github", "ios", "apple-pay"] as const).map((name) =>
      h(J3PlatformMark, { key: name, id: `mark-bw-${name}`, platform: name, brand: false }),
    ),
  ),
  // Unknown fallback and unnamed decorative mark.
  h(J3Cluster, { id: "marks-fallback", gap: 8, wrap: true }, () => [
    h(J3PlatformMark, { id: "mark-unknown", platform: "not-a-brand" }),
    h(J3PlatformMark, { id: "mark-empty" }),
    h(J3PlatformMark, { id: "mark-by-name", name: "sol", size: 20 }),
  ]),
  // Complete register wall (all 44 marks from docs/brand-sources.md).
  h(J3Cluster, { id: "marks-register-wall", gap: 8, wrap: true }, () =>
    BRAND_REGISTER_NAMES.map((name) =>
      h(J3PlatformMark, { key: name, "data-register-mark": name, platform: name }),
    ),
  ),
]))).use(UI);
registerMarks(DEMO_MARKS, app);
app.mount(target);
