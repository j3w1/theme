import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Field, J3FollowUpPicker, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, { timeZone: "Asia/Shanghai" }, () =>
    h("div", { id: "ssr-follow-up-pickers" }, [
      h(J3Field, { label: "Follow-up", hint: "Local China time.", required: true }, () =>
        h(J3FollowUpPicker, {
          "data-ssr": "field-fup",
          modelValue: { date: "2026-01-02", time: "09:00" },
          now: "2026-01-01T10:30",
        }),
      ),
      h(J3FollowUpPicker, {
        "data-ssr": "empty-fup",
        label: "Next check",
        modelValue: null,
        now: "2026-01-01T10:30",
      }),
      h(J3FollowUpPicker, {
        "data-ssr": "live-clock-fup",
        label: "No explicit now",
        modelValue: { date: "2026-01-02", time: "09:00" },
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "follow-up-picker-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
