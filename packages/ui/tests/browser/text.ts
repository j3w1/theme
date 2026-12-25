import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3RelativeTime, J3Text } from "../../src/index";

// J3Text and J3RelativeTime in the kit's own context: a provider, inside a block that gives the 13 / 18 px body the
// v1.38 page gives them (its body is 13 px on an 18 px line), so the inherited sizes compare like for like.
// The spec fixes the page clock first; every time here is relative to it.
const now = Date.now();
const kinds = ["span", "h1", "h2", "h3", "h4", "p", "strong", "small", "code", "pre", "em"] as const;
const tones = ["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet", "failed", "waiting"] as const;
const shown = ref(true);
const state = window as unknown as { hideTimes: () => void; textZones?: boolean };
state.hideTimes = () => { shown.value = false; };

const target = document.body.appendChild(document.createElement("section"));
target.id = "text";
createApp(() => h(J3Provider, null, () => h("div", { id: "body", style: "font-size: 13px; line-height: 18px; padding: 24px" }, [
  h("div", { id: "kinds" }, kinds.map(kind => h(J3Text, { id: `kind-${kind}`, kind, text: "Packed 4471" }))),
  h("div", { id: "tones" }, tones.flatMap(tone => [
    h(J3Text, { id: `tone-${tone}`, tone, text: tone }),
    h(J3Text, { id: `tone-h2-${tone}`, kind: "h2", tone, text: tone }),
  ])),
  h("div", { style: "display: grid; width: 120px" }, [
    h(J3Text, { id: "truncate", truncate: true, text: "Carton four of twelve, packed in Lyon and shipped" }),
  ]),
  h("p", { id: "inline" }, ["Total ", h(J3Text, { id: "number", kind: "strong", text: -1280.5 }), " ", h(J3Text, { id: "slot", tone: "violet" }, () => "slot text")]),
  // v1.38's usage example: now − 3 min, − 4 hr and − 40 days.
  h("p", { id: "times", style: "display: flex; flex-wrap: wrap; gap: 8px; padding-top: 48px" }, shown.value ? [
    h(J3RelativeTime, { id: "time-min", time: now - 180000 }),
    h(J3RelativeTime, { id: "time-hr", time: now - 14400000 }),
    h(J3RelativeTime, { id: "time-day", time: new Date(now - 3456000000) }),
    h(J3RelativeTime, { id: "time-refresh", time: now - 59 * 60000 - 50000 }),
    h(J3RelativeTime, { id: "time-unknown", time: "soon" }),
  ] : []),
  // Ruling A22, only when the spec asks for them: a time two days old in the reader's zone and in a provider's zone,
  // and times in a de-DE provider.
  state.textZones ? h("div", { id: "zones", style: "display: flex; flex-wrap: wrap; gap: 8px; padding-top: 48px" }, [
    h(J3RelativeTime, { id: "time-week", time: now - (2 * 1440 - 2) * 60000 }),
    h(J3Provider, { timeZone: "Asia/Shanghai" }, () => h(J3RelativeTime, { id: "time-zoned", time: now - (2 * 1440 - 2) * 60000 })),
    h(J3Provider, { locale: "de-DE", timeZone: "Asia/Shanghai" }, () => [
      h(J3RelativeTime, { id: "time-de-min", time: now - 180000 }),
      h(J3RelativeTime, { id: "time-de-hr", time: now - 14400000 }),
      h(J3RelativeTime, { id: "time-de-week", time: now - (2 * 1440 - 2) * 60000 }),
      h(J3RelativeTime, { id: "time-de-old", time: Date.UTC(2025, 10, 22, 23, 58) }),
    ]),
  ]) : null,
]))).use(UI).mount(target);

// A provider with nothing between it and the text: the provider alone gives the line height (v1.38's 13 / 18 px body).
const bare = document.body.appendChild(document.createElement("section"));
bare.id = "bare";
createApp(() => h(J3Provider, { id: "bare-provider" }, () => h(J3Text, { id: "bare-text", text: "Packed 4471" }))).use(UI).mount(bare);
