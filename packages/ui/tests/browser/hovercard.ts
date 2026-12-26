import { createApp, createSSRApp, h, nextTick, ref } from "vue";
import UI, { J3Button, J3Dialog, J3HoverCard, J3Provider, J3Stack, J3Stat, J3Text } from "../../src/index";

const copyCount = ref(0);
(window as unknown as { hcCopyCount: typeof copyCount }).hcCopyCount = copyCount;
const dialogOpen = ref(false);
(window as unknown as { hcDialogOpen: typeof dialogOpen }).hcDialogOpen = dialogOpen;

// An initially open card in a paragraph: server HTML through the browser's own parser, then hydrated.
const inline = () => h("p", { id: "hc-inline-p" }, [
  "Uses ",
  h(J3HoverCard, { id: "hc-inline", label: "Token accent", open: true }, {
    default: () => h("a", { href: "#tokens" }, "--accent"),
    card: () => h("p", { id: "hc-inline-text" }, "Accent colour"),
  }),
  " here.",
]);
(window as unknown as { hcHydrate: () => Promise<string[]> }).hcHydrate = async () => {
  const { renderToString } = await import("@vue/server-renderer");
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "hc-ssr";
  host.innerHTML = await renderToString(createSSRApp(inline).use(UI));
  const parsed = [...host.children].map(el => el.id);
  createSSRApp(inline).use(UI).mount(host);
  return parsed;
};

// A new card under reduced motion, opened by its parent through the open prop: the sheet's padding in its first frames.
(window as unknown as { hcOpenByProp: () => Promise<string[]> }).hcOpenByProp = async () => {
  const host = document.body.appendChild(document.createElement("section"));
  const open = ref(false);
  const app = createApp(() => h(J3Provider, { motion: "reduce" }, () =>
    h(J3HoverCard, { label: "Opened by the page", open: open.value }, {
      default: () => h("button", { type: "button" }, "Trigger"),
      card: () => h("p", "Opened through the prop"),
    }))).use(UI);
  app.mount(host);
  await nextTick();
  open.value = true;
  const seen: string[] = [];
  for (let step = 0; step < 60 && seen.length < 6; step += 1) {
    await new Promise(done => requestAnimationFrame(done));
    const sheet = host.querySelector(".j3-hovercard[data-sheet]:popover-open");
    if (sheet) seen.push(getComputedStyle(sheet).paddingLeft);
  }
  app.unmount();
  host.remove();
  return seen;
};

const target = document.body.appendChild(document.createElement("section"));
target.id = "hovercards";
target.style.cssText = "margin: 0; padding: 120px 20px 3000px";
document.body.style.margin = "0";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() => [
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px; align-items: baseline" }, [
    h(J3HoverCard, { id: "hc-accent", label: "Token accent" }, {
      default: () => h("a", { id: "trigger-accent", href: "#tokens" }, "--accent"),
      card: ({ close }: { close: () => void }) => [
        h("strong", "color.accent"),
        h("p", "#f73f35 · primary action and open arrows."),
        h("div", { style: "display: flex; gap: 8px; margin-top: 6px; align-items: center" }, [
          h(J3Button, {
            id: "hc-copy",
            onClick: () => { copyCount.value += 1; },
          }, () => "Copy"),
          h("a", { id: "hc-open-link", href: "#token-accent-detail" }, "Open token"),
          h(J3Button, { id: "hc-slot-close", variant: "tertiary", onClick: close }, () => "Done"),
        ]),
      ],
    }),
    h(J3HoverCard, { id: "hc-second", label: "Token canvas" }, {
      default: () => h("a", { id: "trigger-second", href: "#canvas" }, "--canvas"),
      card: () => h(J3Stack, { gap: 4 }, () => [
        h(J3Text, { kind: "strong", text: "color.canvas" }),
        h(J3Text, { text: "#000000 · true black background" }),
      ]),
    }),
    h(J3HoverCard, { id: "hc-tones", label: "Tones" }, {
      default: () => h("button", { id: "trigger-tones", type: "button" }, "Tones"),
      card: () => [
        h("strong", { id: "tone-title", class: "j3-hovercard-title" }, "Plain title"),
        "Balance ",
        h("strong", { id: "tone-inline-strong" }, "42"),
        " due",
        h(J3Text, { id: "tone-text", kind: "strong", text: "Text tone" }),
        h(J3Stat, { id: "tone-stat", label: "Checks", value: "3", status: "failed" }),
        ...(["p", "code"] as const).flatMap(kind => [
          h(kind, { id: `tone-${kind}-plain` }, "Plain"),
          ...(["normal", "bright", "violet", "ok"] as const).map(tone => h(J3Text, { id: `tone-${kind}-${tone}`, kind, tone, text: tone })),
        ]),
      ],
    }),
    h(J3HoverCard, { id: "hc-long", label: "Long detail" }, {
      default: () => h("button", { id: "trigger-long", type: "button" }, "Long details"),
      card: () => Array.from({ length: 70 }, (_, i) => h("p", { style: "margin: 0" }, `Detail row ${i + 1}`)),
    }),
    h(J3Provider, { motion: "reduce" }, () =>
      h(J3HoverCard, { id: "hc-calm", label: "Reduced motion" }, {
        default: () => h("button", { id: "trigger-calm", type: "button" }, "Calm"),
        card: () => h("p", "No rise or fade here"),
      }),
    ),
    h(J3HoverCard, { id: "hc-disabled", label: "Disabled", disabled: true }, {
      default: () => h("button", { id: "trigger-disabled", type: "button" }, "Disabled trigger"),
      card: () => h("p", "Never opens"),
    }),
  ]),
  h(J3Dialog, {
    id: "hc-dialog", open: dialogOpen.value, title: "Tokens",
    "onUpdate:open": (value: boolean) => { dialogOpen.value = value; },
  }, () => [
    h("button", { id: "hc-dialog-other", type: "button" }, "Other"),
    h(J3HoverCard, { id: "hc-dialog-card", label: "Token accent" }, {
      default: () => h("a", { id: "trigger-dialog", href: "#tokens", style: "margin-left: 40px" }, "--accent"),
      card: () => h("p", "Primary accent token."),
    }),
  ]),
  h("div", { style: "position: fixed; bottom: 8px; left: 20px" }, [
    h(J3HoverCard, { id: "hc-bottom", label: "Bottom edge" }, {
      default: () => h("button", { id: "trigger-bottom", type: "button" }, "Bottom"),
      card: () => h("p", { style: "margin: 0; height: 100px" }, "Opens above trigger"),
    }),
  ]),
  h("div", { style: "position: fixed; top: 80px; right: 4px" }, [
    h(J3HoverCard, { id: "hc-right", label: "Right edge" }, {
      default: () => h("button", { id: "trigger-right", type: "button" }, "Edge"),
      card: () => h("p", { style: "margin: 0; width: 220px" }, "Clamped 8 px inside right edge"),
    }),
  ]),
]).use(UI).mount(target);
