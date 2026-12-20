import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Field, J3Provider, J3TimePicker } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-time-pickers" }, [
      h(J3Field, { label: "Start time", hint: "24-hour clock.", required: true }, () =>
        h(J3TimePicker, { id: "ssr-field-tp", modelValue: "09:30" }),
      ),
      h(J3TimePicker, { id: "ssr-duration-tp", mode: "duration", label: "Break reminder", modelValue: "1 h" }),
      h(J3TimePicker, {
        id: "ssr-range-tp",
        mode: "range",
        label: "Quiet hours",
        start: "22:00",
        end: "07:00",
        days: [1, 2, 3, 4, 5],
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "time-picker-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
